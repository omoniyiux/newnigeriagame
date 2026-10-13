import { z } from "zod";
import { evidenceSchema, idSchema as id, nonNegativeInt, parameterOverrideSchema, parameterSchema, provenanceSchema, systemSchema } from "../shared/params";

/**
 * One week of a young person's life in Ikorodu, Lagos: where they work each day, how they get
 * there across the real city, power cuts at work and at home, evenings and sleep. Pure schemas.
 */

export const LIFE_STATE_VERSION = 1 as const;
export const LIFE_ENGINE_VERSION = "1.0.0" as const;

const lngLat = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const clock = z.number().int().min(0).max(2880);

export const modeSchema = z.enum(["walk", "keke", "okada", "danfo", "brt", "ferry", "bus"]);

export const nodeSchema = z
  .object({ id, name: z.string().min(1), lngLat, kind: z.enum(["home", "local", "work", "terminal", "jetty", "junction", "leisure"]) })
  .strict();

export const departuresSchema = z.object({ toWork: z.array(clock), toHome: z.array(clock) }).strict();

export const legSchema = z
  .object({
    id,
    from: id,
    to: id,
    mode: modeSchema,
    label: z.string().min(1),
    via: z.string().min(1),
    freeMinutes: id,
    sensitivity: id,
    fare: id,
    baseWait: id.optional(),
    departures: departuresSchema.optional(),
    road: z.boolean(),
    geometry: z.union([z.object({ route: id }).strict(), z.object({ path: z.array(lngLat).min(2) }).strict()]),
    requires: z.object({ lever: id, option: id }).strict().optional(),
    hypothetical: z.boolean().default(false),
    note: z.string().min(1),
  })
  .strict();

export const leverOptionSchema = z
  .object({
    id,
    label: z.string().min(1),
    description: z.string().min(1),
    overrides: z.record(id, parameterOverrideSchema).default({}),
    departures: z.record(id, departuresSchema).default({}),
  })
  .strict();

export const leverSchema = z.object({ id, label: z.string().min(1), system: systemSchema, options: z.array(leverOptionSchema).min(2).max(4) }).strict();

export const workKindSchema = z.enum(["stall", "kiosk", "class", "tailor", "market", "office", "outing"]);

export const workplaceSchema = z
  .object({
    id,
    node: id,
    label: z.string().min(1),
    description: z.string().min(1),
    /** "leisure" is a day out (the beach): open to everyone, no pay, rests you. */
    kind: z.enum(["work", "study", "leisure"]),
    employment: z.enum(["self_employed", "employee"]),
    /** Day rate. Employees get it in full (minus lateness deductions); the self-employed earn for the hours they are there. */
    pay: id.optional(),
    enrolmentFee: id.optional(),
    /** Charged every visit (a beach gate fee). */
    entryFee: id.optional(),
    /** Energy restored per hour spent there (leisure). */
    restPerHour: id.optional(),
    skill: z.object({ skill: id, sessionsRequired: id, amount: id }).strict().optional(),
    shiftStart: id,
    shiftEnd: id,
    power: z.enum(["grid", "independent", "none"]),
    powerNote: z.string().min(1),
    workKind: workKindSchema,
    /** On your street, reached on foot; otherwise across Lagos on the map. */
    local: z.boolean(),
  })
  .strict();

export const occupationSchema = z
  .object({
    id,
    label: z.string().min(1),
    employment: z.enum(["self_employed", "employee"]),
    formality: z.enum(["informal", "formal"]),
    description: z.string().min(1),
    realityNote: z.string().min(1),
    evidenceRefIds: z.array(id).default([]),
    workplaces: z.array(id).min(1),
  })
  .strict();

/** Somewhere on your street you can go in your free time: church, mosque, buka. */
export const outingSchema = z
  .object({
    id,
    label: z.string().min(1),
    action: z.string().min(1),
    description: z.string().min(1),
    minutes: id,
    cost: id.optional(),
    energy: id,
    opens: id,
    closes: id,
    /** Fixed start times (prayer times, a service); empty means any time while open. */
    sessions: z.array(id).default([]),
    /** People there share what they have heard about tomorrow. */
    news: z.boolean(),
  })
  .strict();

export const REQUIRED_PARAMETERS = {
  startingMoney: "kobo",
  goalMoney: "kobo",
  earliestDeparture: "clock_minutes",
  prepMinutes: "minutes",
  usualBedtime: "clock_minutes",
  latestBedtime: "clock_minutes",
  restDayWake: "clock_minutes",
  lateGraceMinutes: "minutes",
  latePenalty: "kobo",
  startingEnergy: "energy",
  maxEnergy: "energy",
  exhaustionThreshold: "energy",
  sleepRecoveryPerHour: "energy_per_hour",
  eveningRecoveryPerHour: "energy_per_hour",
  travelEnergyPerHour: "energy_per_hour",
  workEnergyPerHour: "energy_per_hour",
  studyEnergyPerHour: "energy_per_hour",
  waitingRecoveryPerHour: "energy_per_hour",
  rainChance: "percent",
  rainSlowdown: "percent",
  daysInWeek: "days",
  workOutageChance: "percent",
  eveningOutageChance: "percent",
  outageMinMinutes: "minutes",
  outageMaxMinutes: "minutes",
  generatorFuelPerHour: "kobo_per_hour",
  eveningGeneratorFuel: "kobo",
  weeklyTariff: "kobo",
} as const;

export const lifeScenarioSchema = z
  .object({
    id,
    version: z.number().int().positive(),
    title: z.string().min(1),
    setting: z.string().min(1),
    settingProvenance: provenanceSchema,
    character: z
      .object({
        description: z.string().min(1),
        skills: z.record(id, z.object({ label: z.string().min(1), startingLevel: z.number().int().min(0).max(10) }).strict()),
      })
      .strict(),
    goal: z.string().min(1),
    evidence: z.array(evidenceSchema).default([]),
    parameters: z.array(parameterSchema).min(1),
    congestion: z
      .object({
        points: z.array(z.tuple([clock, z.number().int().min(100).max(600)])).min(2),
        provenance: provenanceSchema,
        note: z.string().min(1),
        evidenceRefIds: z.array(id).default([]),
      })
      .strict(),
    nodes: z.array(nodeSchema).min(2),
    legs: z.array(legSchema).min(1),
    levers: z.array(leverSchema).min(1),
    home: id,
    workplaces: z.array(workplaceSchema).min(1),
    occupations: z.array(occupationSchema).min(1),
    outings: z.array(outingSchema).default([]),
    caveats: z.array(z.string().min(1)).min(1),
    debriefQuestions: z.array(z.string().min(1)).min(1),
  })
  .strict()
  .superRefine((s, ctx) => {
    const params = new Map(s.parameters.map((p) => [p.id, p]));
    const nodes = new Set(s.nodes.map((n) => n.id));
    const evidence = new Set(s.evidence.map((e) => e.id));
    const issue = (message: string, path: (string | number)[]) => ctx.addIssue({ code: "custom", message, path });
    const unit = (pid: string | undefined, u: string, path: (string | number)[]) => {
      if (pid === undefined) return;
      const p = params.get(pid);
      if (!p) issue(`unknown parameter "${pid}"`, path);
      else if (p.unit !== u) issue(`parameter "${pid}" must be in ${u}`, path);
    };
    const refs = (r: string[], path: (string | number)[]) => r.forEach((x) => !evidence.has(x) && issue(`unknown evidence record "${x}"`, path));

    if (params.size !== s.parameters.length) issue("parameter ids must be unique", ["parameters"]);
    for (const [pid, u] of Object.entries(REQUIRED_PARAMETERS)) unit(pid, u, ["parameters"]);
    s.parameters.forEach((p, i) => refs(p.evidenceRefIds, ["parameters", i]));
    refs(s.congestion.evidenceRefIds, ["congestion"]);
    const pts = s.congestion.points;
    pts.slice(1).forEach((p, i) => p[0] <= pts[i][0] && issue("congestion points must be in time order", ["congestion"]));

    s.legs.forEach((l, i) => {
      const at = ["legs", i];
      if (!nodes.has(l.from)) issue(`unknown node "${l.from}"`, at);
      if (!nodes.has(l.to)) issue(`unknown node "${l.to}"`, at);
      unit(l.freeMinutes, "minutes", at);
      unit(l.sensitivity, "percent", at);
      unit(l.fare, "kobo_per_trip", at);
      unit(l.baseWait, "minutes", at);
      if (l.requires && !s.levers.find((x) => x.id === l.requires?.lever)?.options.some((o) => o.id === l.requires?.option)) issue("leg requires unknown lever option", at);
    });
    if (new Set(s.legs.map((l) => l.id)).size !== s.legs.length) issue("leg ids must be unique", ["legs"]);

    s.levers.forEach((l, li) =>
      l.options.forEach((o, oi) => {
        for (const [pid, v] of Object.entries(o.overrides)) {
          if (!params.has(pid)) issue(`lever overrides unknown parameter "${pid}"`, ["levers", li, "options", oi]);
          refs(v.evidenceRefIds, ["levers", li, "options", oi, pid]);
        }
        for (const legId of Object.keys(o.departures)) if (!s.legs.some((x) => x.id === legId)) issue(`timetable for unknown leg "${legId}"`, ["levers", li, "options", oi]);
      }),
    );

    if (!nodes.has(s.home)) issue("unknown home node", ["home"]);
    const wpIds = new Set(s.workplaces.map((w) => w.id));
    s.workplaces.forEach((w, i) => {
      const at = ["workplaces", i];
      if (!nodes.has(w.node)) issue(`unknown workplace node "${w.node}"`, at);
      unit(w.pay, "kobo_per_day", at);
      unit(w.enrolmentFee, "kobo", at);
      unit(w.shiftStart, "clock_minutes", at);
      unit(w.shiftEnd, "clock_minutes", at);
      if (w.skill) {
        unit(w.skill.sessionsRequired, "sessions", at);
        unit(w.skill.amount, "skill_levels", at);
        if (!(w.skill.skill in s.character.skills)) issue(`unknown skill "${w.skill.skill}"`, at);
      }
      unit(w.entryFee, "kobo", at);
      unit(w.restPerHour, "energy_per_hour", at);
      if (w.kind === "work" && !w.pay) issue("work needs pay", at);
      if (w.kind === "leisure" && (w.pay || !w.restPerHour)) issue("a day out has no pay and needs restPerHour", at);
    });
    s.outings.forEach((o, i) => {
      const at = ["outings", i];
      unit(o.minutes, "minutes", at);
      unit(o.cost, "kobo", at);
      unit(o.energy, "energy", at);
      unit(o.opens, "clock_minutes", at);
      unit(o.closes, "clock_minutes", at);
      o.sessions.forEach((x) => unit(x, "clock_minutes", at));
    });
    if (new Set(s.outings.map((o) => o.id)).size !== s.outings.length) issue("outing ids must be unique", ["outings"]);
    s.occupations.forEach((o, i) => {
      refs(o.evidenceRefIds, ["occupations", i]);
      o.workplaces.forEach((w) => !wpIds.has(w) && issue(`occupation uses unknown workplace "${w}"`, ["occupations", i]));
    });
  });

const outageResponse = z.enum(["generator", "manage"]);

export const tripLegSchema = z
  .object({ legId: id, from: id, to: id, startAt: z.number().int(), waitMinutes: nonNegativeInt, travelMinutes: nonNegativeInt, arriveAt: z.number().int() })
  .strict();

export const dayLogSchema = z
  .object({
    day: z.number().int().min(0),
    workplaceId: id.nullable(),
    rainy: z.boolean(),
    wakeAt: z.number().int(),
    sleepMinutes: nonNegativeInt,
    departAt: z.number().int().nullable(),
    arriveWorkAt: z.number().int().nullable(),
    leaveWorkAt: z.number().int().nullable(),
    arriveHomeAt: z.number().int().nullable(),
    bedtime: z.number().int().nullable(),
    roadMinutes: nonNegativeInt,
    fareKobo: nonNegativeInt,
    earnedKobo: z.number().int(),
    late: z.boolean(),
    legs: z.array(id),
    outings: z.array(id),
    workOutage: z.object({ minutes: z.number().int(), at: z.number().int(), response: outageResponse }).strict().nullable(),
    homeOutage: z.object({ minutes: z.number().int(), at: z.number().int(), response: outageResponse }).strict().nullable(),
  })
  .strict();

export const lifeStateSchema = z
  .object({
    schemaVersion: z.literal(LIFE_STATE_VERSION),
    engineVersion: z.literal(LIFE_ENGINE_VERSION),
    scenario: z.object({ id, version: z.number().int().positive() }).strict(),
    world: z.record(id, id),
    occupationId: id,
    seed: z.number().int().min(0).max(0xffffffff),
    day: z.number().int().min(0).max(14),
    phase: z.enum(["before_work", "to_work", "at_work", "to_home", "evening", "week_over"]),
    clock: z.number().int().min(0).max(2880),
    location: id,
    moneyKobo: nonNegativeInt,
    energy: z.number().int().min(0).max(1000),
    lastBedtime: z.number().int().min(0).max(2880),
    hotNight: z.boolean(),
    skills: z.record(id, z.number().int().min(0).max(10)),
    course: z.object({ enrolled: z.boolean(), sessions: z.number().int().min(0).max(50) }).strict(),
    pendingOutage: z.object({ where: z.enum(["work", "home"]), minutes: z.number().int().min(1).max(1440), at: z.number().int() }).strict().nullable(),
    trip: z.object({ departedAt: z.number().int(), legs: z.array(tripLegSchema).max(20) }).strict().nullable(),
    days: z.array(dayLogSchema).max(14),
  })
  .strict();

export const lifeActionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("depart"), payload: z.object({ at: clock, workplaceId: id.optional() }).strict() }).strict(),
  z.object({ type: z.literal("take_leg"), payload: z.object({ legId: id }).strict() }).strict(),
  z.object({ type: z.literal("respond_to_outage"), payload: z.object({ response: outageResponse }).strict() }).strict(),
  z.object({ type: z.literal("rest_day"), payload: z.object({}).strict() }).strict(),
  z.object({ type: z.literal("visit"), payload: z.object({ outingId: id, at: clock }).strict() }).strict(),
  z.object({ type: z.literal("sleep"), payload: z.object({ at: clock }).strict() }).strict(),
]);

export type LifeScenario = z.infer<typeof lifeScenarioSchema>;
export type LifeScenarioInput = z.input<typeof lifeScenarioSchema>;
export type LifeState = z.infer<typeof lifeStateSchema>;
export type LifeAction = z.infer<typeof lifeActionSchema>;
export type Leg = z.infer<typeof legSchema>;
export type MapNode = z.infer<typeof nodeSchema>;
export type Mode = z.infer<typeof modeSchema>;
export type Workplace = z.infer<typeof workplaceSchema>;
export type Occupation = z.infer<typeof occupationSchema>;
export type WorkKind = z.infer<typeof workKindSchema>;
export type DayLog = z.infer<typeof dayLogSchema>;
export type Outing = z.infer<typeof outingSchema>;
export type OutageResponse = z.infer<typeof outageResponse>;
