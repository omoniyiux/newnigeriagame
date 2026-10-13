import { formatClock, formatDuration, formatNaira } from "../shared/format";
import type { ResolvedParameter, Result } from "../shared/params";
import {
  LIFE_ENGINE_VERSION,
  LIFE_STATE_VERSION,
  lifeActionSchema,
  lifeScenarioSchema,
  lifeStateSchema,
  type DayLog,
  type LifeScenario,
  type LifeState,
  type OutageResponse,
  type Outing,
  type Workplace,
} from "./model";
import { cutMinutes, dayLuck, defaultWorld, isValidWorld, legAvailable, legTiming, legsFrom, param, resolveParams, type Direction, type World } from "./routing";

export type EffectCause = "player_choice" | "service" | "external_event";
export type EffectSystem = "employment" | "transport" | "electricity" | "training" | "household" | "weather" | "community";

export type LifeEffect = {
  day: number;
  variable: "moneyKobo" | "energy" | "minutes" | `skills.${string}`;
  delta: number;
  cause: EffectCause;
  system: EffectSystem;
  label: string;
  explanation: string;
  parameterIds: string[];
  variesBySystem: boolean;
};

export type LifeEvent =
  | { type: "departed"; day: number; at: number; direction: Direction }
  | { type: "leg"; day: number; legId: string; from: string; to: string; startAt: number; arriveAt: number }
  | { type: "arrived_work"; day: number; at: number; late: boolean }
  | { type: "power_cut"; day: number; where: "work" | "home"; at: number; minutes: number }
  | { type: "arrived_home"; day: number; at: number }
  | { type: "visited"; day: number; outingId: string; startAt: number; endAt: number }
  | { type: "slept"; day: number; at: number }
  | { type: "week_over" };

export type LifeResult = Result<{ nextState: LifeState; effects: LifeEffect[]; events: LifeEvent[] }>;

const fail = (code: string, message: string): LifeResult => ({ ok: false, error: { code, message } });

export function parseLifeScenario(input: unknown): Result<LifeScenario> {
  const r = lifeScenarioSchema.safeParse(input);
  if (!r.success) return { ok: false, error: { code: "INVALID_SCENARIO", message: `Invalid scenario: ${r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; ")}` } };
  return { ok: true, value: r.data };
}

export function findWorkplace(s: LifeScenario, id: string): Workplace | undefined {
  return s.workplaces.find((w) => w.id === id);
}

export function findOuting(s: LifeScenario, id: string): Outing | undefined {
  return s.outings.find((o) => o.id === id);
}

export function occupationOf(s: LifeScenario, state: { occupationId: string }) {
  return s.occupations.find((o) => o.id === state.occupationId);
}

/** The canonical start of a week. The seed fixes the weather and power cuts. */
export function startWeek(s: LifeScenario, world: World, occupationId: string, seed: number): Result<LifeState> {
  if (!isValidWorld(s, world)) return { ok: false, error: { code: "UNKNOWN_WORLD", message: "That combination of systems does not exist." } };
  if (!s.occupations.some((o) => o.id === occupationId)) return { ok: false, error: { code: "UNKNOWN_OCCUPATION", message: "Unknown career." } };
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) return { ok: false, error: { code: "INVALID_STATE", message: "Bad seed." } };
  const params = resolveParams(s, world);
  return {
    ok: true,
    value: {
      schemaVersion: LIFE_STATE_VERSION,
      engineVersion: LIFE_ENGINE_VERSION,
      scenario: { id: s.id, version: s.version },
      world: { ...world },
      occupationId,
      seed,
      day: 0,
      phase: "before_work",
      clock: param(params, "earliestDeparture").value,
      location: s.home,
      moneyKobo: param(params, "startingMoney").value,
      energy: param(params, "startingEnergy").value,
      lastBedtime: param(params, "usualBedtime").value,
      hotNight: false,
      skills: Object.fromEntries(Object.entries(s.character.skills).map(([k, v]) => [k, v.startingLevel])),
      course: { enrolled: false, sessions: 0 },
      pendingOutage: null,
      trip: null,
      days: [],
    },
  };
}

/**
 * The engine's single entry point. Pure and deterministic; state and action are validated, and
 * an invalid action never produces a next state.
 */
export function applyAction(s: LifeScenario, rawState: unknown, rawAction: unknown): LifeResult {
  const st = lifeStateSchema.safeParse(rawState);
  if (!st.success) return fail("INVALID_STATE", "The saved game is not valid for this version.");
  const ac = lifeActionSchema.safeParse(rawAction);
  if (!ac.success) return fail("INVALID_ACTION", "That action is not recognised.");
  const state = st.data;
  if (state.scenario.id !== s.id || state.scenario.version !== s.version) return fail("SCENARIO_MISMATCH", "This game belongs to another scenario version.");
  if (!isValidWorld(s, state.world)) return fail("UNKNOWN_WORLD", "This game's systems do not exist.");
  const occupation = occupationOf(s, state);
  if (!occupation) return fail("UNKNOWN_OCCUPATION", "This game's career does not exist.");

  const params = resolveParams(s, state.world);
  const p = (id: string) => param(params, id);
  const d: LifeState = {
    ...state,
    skills: { ...state.skills },
    course: { ...state.course },
    days: state.days.map((x) => ({ ...x, legs: [...x.legs] })),
    trip: state.trip ? { ...state.trip, legs: [...state.trip.legs] } : null,
  };
  const effects: LifeEffect[] = [];
  const events: LifeEvent[] = [];
  const maxE = p("maxEnergy").value;
  const today = (): DayLog => d.days[d.days.length - 1];

  const add = (e: Omit<LifeEffect, "day" | "variesBySystem" | "parameterIds"> & { used: ResolvedParameter[] }) => {
    let delta = e.delta;
    if (e.variable === "moneyKobo") {
      const before = d.moneyKobo;
      d.moneyKobo = Math.max(0, d.moneyKobo + delta);
      delta = d.moneyKobo - before;
    } else if (e.variable === "energy") {
      const before = d.energy;
      d.energy = Math.min(maxE, Math.max(0, d.energy + delta));
      delta = d.energy - before;
    } else if (e.variable.startsWith("skills.")) {
      const k = e.variable.slice(7);
      const before = d.skills[k] ?? 0;
      d.skills[k] = Math.min(10, Math.max(0, before + delta));
      delta = d.skills[k] - before;
    }
    if (delta === 0) return;
    const { used, ...rest } = e;
    effects.push({ ...rest, delta, day: d.day, parameterIds: used.map((u) => u.id), variesBySystem: used.some((u) => u.variesBySystem) });
  };

  const wakeUp = (wake: number) => {
    const sleep = Math.max(0, wake + 1440 - d.lastBedtime);
    const rate = p("sleepRecoveryPerHour");
    const amount = Math.round((sleep / 60) * rate.value * (d.hotNight ? 0.5 : 1));
    add({ variable: "energy", delta: amount, cause: d.hotNight ? "service" : "player_choice", system: d.hotNight ? "electricity" : "household", label: d.hotNight ? "Hot night's sleep" : "Sleep", explanation: `You slept ${formatDuration(sleep)}${d.hotNight ? " in the heat without a fan, so it only did half the good" : ""} and woke at ${formatClock(wake)}.`, used: d.hotNight ? [rate, p("eveningOutageChance")] : [rate, p("prepMinutes")] });
    d.hotNight = false;
    if (d.day === 0) {
      const tariff = p("weeklyTariff");
      add({ variable: "moneyKobo", delta: -tariff.value, cause: "service", system: "electricity", label: "Electricity tariff", explanation: `This week's electricity tariff: ${formatNaira(tariff.value)}.`, used: [tariff] });
    }
    return sleep;
  };

  /** Arriving home starts the evening; the feeder may fail later tonight. */
  const startEvening = (at: number) => {
    d.phase = "evening";
    d.clock = at;
    d.location = s.home;
    d.trip = null;
    const luck = dayLuck(d.seed, d.day);
    const cutAt = Math.max(at + 30, 19 * 60);
    if (luck.homeCut < p("eveningOutageChance").value && cutAt < p("latestBedtime").value - 60) {
      const minutes = cutMinutes(luck.homeCutLength, p("outageMinMinutes").value, p("outageMaxMinutes").value);
      d.pendingOutage = { where: "home", minutes, at: cutAt };
      events.push({ type: "power_cut", day: d.day, where: "home", at: cutAt, minutes });
    }
  };

  const a = ac.data;

  // ---------------------------------------------------------------- leave home (or leave work)
  if (a.type === "depart") {
    if (d.phase === "before_work") {
      const wp = a.payload.workplaceId ? findWorkplace(s, a.payload.workplaceId) : undefined;
      const leisure = wp?.kind === "leisure";
      if (!wp || (!leisure && !occupation.workplaces.includes(wp.id))) return fail("NOT_YOUR_WORK", "Choose one of your own workplaces.");
      const start = p(wp.shiftStart).value;
      if (a.payload.at < p("earliestDeparture").value || a.payload.at > start + 180) return fail("WRONG_TIME", `Leave between ${formatClock(p("earliestDeparture").value)} and ${formatClock(start + 180)}.`);
      if (!leisure && d.energy < p("exhaustionThreshold").value) return fail("EXHAUSTED", `You are exhausted (energy ${d.energy}). Rest at home today.`);
      const wake = a.payload.at - p("prepMinutes").value;
      const luck = dayLuck(d.seed, d.day);
      d.days.push({ day: d.day, workplaceId: wp.id, rainy: luck.rain < p("rainChance").value, wakeAt: wake, sleepMinutes: 0, departAt: a.payload.at, arriveWorkAt: null, leaveWorkAt: null, arriveHomeAt: null, bedtime: null, roadMinutes: 0, fareKobo: 0, earnedKobo: 0, late: false, legs: [], outings: [], workOutage: null, homeOutage: null });
      today().sleepMinutes = wakeUp(wake);
      d.phase = "to_work";
      d.clock = a.payload.at;
      d.location = s.home;
      d.trip = { departedAt: a.payload.at, legs: [] };
      events.push({ type: "departed", day: d.day, at: a.payload.at, direction: "toWork" });
    } else if (d.phase === "at_work") {
      if (d.pendingOutage) return fail("POWER_CUT", "Deal with the power cut first.");
      const t = today();
      const wp = findWorkplace(s, t.workplaceId ?? "") as Workplace;
      const start = p(wp.shiftStart).value;
      const end = p(wp.shiftEnd).value;
      if (wp.kind === "leisure") {
        if (a.payload.at < d.clock || a.payload.at > 23 * 60) return fail("WRONG_TIME", `Leave between ${formatClock(d.clock)} and 23:00.`);
        const rest = p(wp.restPerHour as string);
        const stayed = Math.max(0, Math.min(a.payload.at, end) - Math.max(t.arriveWorkAt ?? start, start));
        add({ variable: "energy", delta: Math.round((stayed / 60) * rest.value), cause: "player_choice", system: "household", label: `Day at ${wp.label}`, explanation: `${formatDuration(stayed)} at ${wp.label}: sea breeze, music and suya.`, used: [rest] });
        t.leaveWorkAt = a.payload.at;
        d.phase = "to_home";
        d.clock = a.payload.at;
        d.trip = { departedAt: a.payload.at, legs: [] };
        events.push({ type: "departed", day: d.day, at: a.payload.at, direction: "toHome" });
        const checked = lifeStateSchema.safeParse(d);
        if (!checked.success) return fail("INVALID_STATE", "The result fell outside the valid range.");
        return { ok: true, value: { nextState: checked.data, effects, events } };
      }
      if (a.payload.at < Math.max(end, d.clock) || a.payload.at > 23 * 60) return fail("WRONG_TIME", `You finish at ${formatClock(end)}; leave between then and 23:00.`);
      const arrived = Math.max(t.arriveWorkAt ?? start, start);
      const present = Math.max(0, end - arrived);
      const shift = end - start;
      if (wp.pay) {
        const pay = p(wp.pay);
        const earned = wp.employment === "employee" ? pay.value : Math.round((pay.value * present) / shift);
        add({ variable: "moneyKobo", delta: earned, cause: "player_choice", system: "employment", label: "Day's earnings", explanation: wp.employment === "employee" ? `A day's pay of ${formatNaira(pay.value)}.` : present < shift ? `You were there ${formatDuration(present)} of ${formatDuration(shift)}: ${formatNaira(earned)} of a possible ${formatNaira(pay.value)}. Customers you missed went elsewhere.` : `A full day's takings of ${formatNaira(pay.value)}.`, used: [pay] });
        t.earnedKobo += earned;
      }
      const rate = p(wp.kind === "study" ? "studyEnergyPerHour" : "workEnergyPerHour");
      add({ variable: "energy", delta: -Math.round((present / 60) * rate.value), cause: "player_choice", system: wp.kind === "study" ? "training" : "employment", label: wp.kind === "study" ? "Class" : "Work", explanation: `${formatDuration(present)} ${wp.kind === "study" ? "in class" : "at work"}.`, used: [rate] });
      if (wp.skill) {
        const required = p(wp.skill.sessionsRequired);
        d.course.sessions += 1;
        if (d.course.sessions === required.value) {
          const amount = p(wp.skill.amount);
          add({ variable: `skills.${wp.skill.skill}`, delta: amount.value, cause: "player_choice", system: "training", label: "New skill level", explanation: `${d.course.sessions} sessions done: ${s.character.skills[wp.skill.skill]?.label} goes up a level.`, used: [amount, required] });
        }
      }
      t.leaveWorkAt = a.payload.at;
      d.phase = "to_home";
      d.clock = a.payload.at;
      d.trip = { departedAt: a.payload.at, legs: [] };
      events.push({ type: "departed", day: d.day, at: a.payload.at, direction: "toHome" });
    } else {
      return fail("WRONG_PHASE", d.phase === "week_over" ? "The week is over." : "You can't leave from here right now.");
    }
  }

  // ---------------------------------------------------------------- a ride or walk
  else if (a.type === "take_leg") {
    if (d.phase !== "to_work" && d.phase !== "to_home") return fail("WRONG_PHASE", "You are not travelling right now.");
    const leg = s.legs.find((l) => l.id === a.payload.legId);
    if (!leg || !legAvailable(d.world, leg)) return fail("NO_SUCH_ROUTE", "That route does not exist in this Lagos.");
    if (leg.from !== d.location && leg.to !== d.location) return fail("NOT_HERE", "That route does not start where you are.");
    const to = leg.from === d.location ? leg.to : leg.from;
    const direction: Direction = d.phase === "to_work" ? "toWork" : "toHome";
    const t = today();
    const timing = legTiming(s, d.world, leg, d.clock, direction, t.rainy);
    if (timing.blocked) return fail("NO_SERVICE", timing.blocked);
    const fare = p(leg.fare);
    if (fare.value > d.moneyKobo) return fail("INSUFFICIENT_FUNDS", `${leg.label} costs ${formatNaira(fare.value)}; you have ${formatNaira(d.moneyKobo)}.`);
    const name = (n: string) => s.nodes.find((x) => x.id === n)?.name ?? n;
    const used = [p(leg.freeMinutes), p(leg.sensitivity)];
    add({ variable: "moneyKobo", delta: -fare.value, cause: "service", system: "transport", label: `${leg.label} fare`, explanation: `${leg.label} from ${name(d.location)} to ${name(to)}: ${formatNaira(fare.value)}.`, used: [fare] });
    if (timing.waitMinutes > 0) add({ variable: "minutes", delta: timing.waitMinutes, cause: "service", system: "transport", label: "Waiting", explanation: leg.departures ? `Waiting ${formatDuration(timing.waitMinutes)} for the ${formatClock(timing.startTravelAt)} boat.` : `Queueing ${formatDuration(timing.waitMinutes)} (queues grow with traffic).`, used: leg.baseWait ? [p(leg.baseWait)] : used });
    add({ variable: "minutes", delta: timing.travelMinutes, cause: "service", system: "transport", label: `${leg.label} ride`, explanation: `${leg.label} via ${leg.via} at ${formatClock(timing.startTravelAt)}: ${formatDuration(timing.travelMinutes)} (traffic ×${(timing.congestion / 100).toFixed(1)}${t.rainy && leg.road ? ", rain" : ""}).`, used: t.rainy && leg.road ? [...used, p("rainSlowdown")] : used });
    const tr = p("travelEnergyPerHour");
    add({ variable: "energy", delta: -Math.round(((timing.waitMinutes + timing.travelMinutes) / 60) * tr.value), cause: "service", system: "transport", label: "Tiring journey", explanation: `${formatDuration(timing.waitMinutes + timing.travelMinutes)} on the road.`, used: [tr] });
    d.trip?.legs.push({ legId: leg.id, from: d.location, to, startAt: d.clock, waitMinutes: timing.waitMinutes, travelMinutes: timing.travelMinutes, arriveAt: timing.arriveAt });
    t.legs.push(leg.id);
    t.roadMinutes += timing.waitMinutes + timing.travelMinutes;
    t.fareKobo += fare.value;
    events.push({ type: "leg", day: d.day, legId: leg.id, from: d.location, to, startAt: d.clock, arriveAt: timing.arriveAt });
    d.location = to;
    d.clock = timing.arriveAt;

    const wp = findWorkplace(s, t.workplaceId ?? "");
    if (d.phase === "to_work" && wp && to === wp.node && wp.kind === "leisure") {
      const start = p(wp.shiftStart).value;
      t.arriveWorkAt = d.clock;
      if (wp.entryFee) {
        const fee = p(wp.entryFee);
        if (fee.value > d.moneyKobo) return fail("INSUFFICIENT_FUNDS", `The gate fee is ${formatNaira(fee.value)}; you have ${formatNaira(d.moneyKobo)}.`);
        add({ variable: "moneyKobo", delta: -fee.value, cause: "player_choice", system: "household", label: "Gate fee", explanation: `${wp.label} gate fee: ${formatNaira(fee.value)}.`, used: [fee] });
      }
      d.phase = "at_work";
      d.clock = Math.max(d.clock, start);
      d.trip = null;
      events.push({ type: "arrived_work", day: d.day, at: t.arriveWorkAt, late: false });
    } else if (d.phase === "to_work" && wp && to === wp.node) {
      const start = p(wp.shiftStart).value;
      const late = d.clock > start + p("lateGraceMinutes").value;
      t.arriveWorkAt = d.clock;
      t.late = late;
      if (late && wp.employment === "employee") {
        const pen = p("latePenalty");
        add({ variable: "moneyKobo", delta: -pen.value, cause: "external_event", system: "employment", label: "Late deduction", explanation: `You arrived at ${formatClock(d.clock)}, ${formatDuration(d.clock - start)} late. ${formatNaira(pen.value)} is deducted.`, used: [pen] });
      }
      if (wp.enrolmentFee && !d.course.enrolled) {
        const fee = p(wp.enrolmentFee);
        if (fee.value > d.moneyKobo) return fail("INSUFFICIENT_FUNDS", `The course fee is ${formatNaira(fee.value)}; you have ${formatNaira(d.moneyKobo)}.`);
        add({ variable: "moneyKobo", delta: -fee.value, cause: "player_choice", system: "training", label: "Course fee", explanation: `One-off course fee of ${formatNaira(fee.value)}.`, used: [fee] });
        d.course.enrolled = true;
      }
      d.phase = "at_work";
      d.clock = Math.max(d.clock, start);
      d.trip = null;
      events.push({ type: "arrived_work", day: d.day, at: t.arriveWorkAt, late });
      if (wp.power === "grid") {
        const luck = dayLuck(d.seed, d.day);
        if (luck.workCut < p("workOutageChance").value) {
          const minutes = Math.min(p(wp.shiftEnd).value - start - 60, cutMinutes(luck.workCutLength, p("outageMinMinutes").value, p("outageMaxMinutes").value));
          const at = Math.max(d.clock, start) + 60;
          d.pendingOutage = { where: "work", minutes, at };
          events.push({ type: "power_cut", day: d.day, where: "work", at, minutes });
        }
      }
    } else if (d.phase === "to_home" && to === s.home) {
      t.arriveHomeAt = d.clock;
      events.push({ type: "arrived_home", day: d.day, at: d.clock });
      startEvening(d.clock);
    }
  }

  // ---------------------------------------------------------------- NEPA has taken light
  else if (a.type === "respond_to_outage") {
    const cut = d.pendingOutage;
    if (!cut) return fail("WRONG_PHASE", "There is no power cut right now.");
    const t = today();
    const response: OutageResponse = a.payload.response;
    const chance = p(cut.where === "work" ? "workOutageChance" : "eveningOutageChance");
    if (cut.where === "work") {
      const wp = findWorkplace(s, t.workplaceId ?? "") as Workplace;
      if (response === "generator") {
        const rate = p("generatorFuelPerHour");
        const fuel = Math.round((rate.value * cut.minutes) / 60);
        if (fuel > d.moneyKobo) return fail("INSUFFICIENT_FUNDS", `Fuel costs ${formatNaira(fuel)}; you have ${formatNaira(d.moneyKobo)}. Wait it out instead.`);
        add({ variable: "moneyKobo", delta: -fuel, cause: "service", system: "electricity", label: "Generator fuel", explanation: `NEPA took light for ${formatDuration(cut.minutes)}: you kept working on ${formatNaira(fuel)} of fuel.`, used: [rate, chance] });
      } else if (wp.pay) {
        const pay = p(wp.pay);
        const shift = p(wp.shiftEnd).value - p(wp.shiftStart).value;
        const lost = Math.round((pay.value * cut.minutes) / shift);
        add({ variable: "moneyKobo", delta: -lost, cause: "service", system: "electricity", label: "Pay lost to the power cut", explanation: `NEPA took light for ${formatDuration(cut.minutes)}: no power, no work, ${formatNaira(lost)} lost.`, used: [pay, chance] });
        const rest = p("waitingRecoveryPerHour");
        add({ variable: "energy", delta: Math.round((cut.minutes / 60) * rest.value), cause: "service", system: "electricity", label: "Rest while waiting", explanation: "You rest a little while you wait.", used: [rest] });
        t.earnedKobo -= lost;
      }
      t.workOutage = { minutes: cut.minutes, at: cut.at, response };
    } else {
      if (response === "generator") {
        const fuel = p("eveningGeneratorFuel");
        if (fuel.value > d.moneyKobo) return fail("INSUFFICIENT_FUNDS", `Fuel costs ${formatNaira(fuel.value)}; you have ${formatNaira(d.moneyKobo)}.`);
        add({ variable: "moneyKobo", delta: -fuel.value, cause: "service", system: "electricity", label: "Generator fuel (night)", explanation: `Light went off at home: ${formatNaira(fuel.value)} of fuel keeps the fan going tonight.`, used: [fuel, chance] });
      } else {
        d.hotNight = true;
      }
      t.homeOutage = { minutes: cut.minutes, at: cut.at, response };
    }
    d.pendingOutage = null;
  }

  // ---------------------------------------------------------------- stay home
  else if (a.type === "rest_day") {
    if (d.phase !== "before_work") return fail("WRONG_PHASE", "You can only decide to stay home in the morning.");
    const wake = p("restDayWake").value;
    const luck = dayLuck(d.seed, d.day);
    d.days.push({ day: d.day, workplaceId: null, rainy: luck.rain < p("rainChance").value, wakeAt: wake, sleepMinutes: 0, departAt: null, arriveWorkAt: null, leaveWorkAt: null, arriveHomeAt: null, bedtime: null, roadMinutes: 0, fareKobo: 0, earnedKobo: 0, late: false, legs: [], outings: [], workOutage: null, homeOutage: null });
    today().sleepMinutes = wakeUp(wake);
    startEvening(wake);
  }

  // ---------------------------------------------------------------- out on your street
  else if (a.type === "visit") {
    if (d.phase !== "evening") return fail("WRONG_PHASE", "You can go out once you are home for the day.");
    const o = findOuting(s, a.payload.outingId);
    if (!o) return fail("NO_SUCH_PLACE", "That place does not exist.");
    const plan = outingStart(o, (id) => p(id).value, Math.max(a.payload.at, d.clock));
    if (!plan.ok) return fail("CLOSED", plan.message);
    const minutes = p(o.minutes);
    const end = plan.startAt + minutes.value;
    if (end > p("latestBedtime").value) return fail("WRONG_TIME", "That would keep you out too late.");
    if (o.cost) {
      const cost = p(o.cost);
      if (cost.value > d.moneyKobo) return fail("INSUFFICIENT_FUNDS", `It costs ${formatNaira(cost.value)}; you have ${formatNaira(d.moneyKobo)}.`);
      add({ variable: "moneyKobo", delta: -cost.value, cause: "player_choice", system: "community", label: o.label, explanation: `${o.action} at ${o.label}: ${formatNaira(cost.value)}.`, used: [cost] });
    }
    const energy = p(o.energy);
    add({ variable: "energy", delta: energy.value, cause: "player_choice", system: "community", label: o.label, explanation: `${o.action} (${formatClock(plan.startAt)} to ${formatClock(end)}).`, used: [energy, minutes] });
    today().outings.push(o.id);
    events.push({ type: "visited", day: d.day, outingId: o.id, startAt: plan.startAt, endAt: end });
    d.clock = end;
  }

  // ---------------------------------------------------------------- bedtime
  else if (a.type === "sleep") {
    if (d.phase !== "evening") return fail("WRONG_PHASE", "You can only go to bed in the evening.");
    if (d.pendingOutage) return fail("POWER_CUT", "The light has gone. Start the generator or manage without first.");
    if (a.payload.at < d.clock || a.payload.at > p("latestBedtime").value) return fail("WRONG_TIME", "That bedtime is not possible.");
    const t = today();
    const from = t.arriveHomeAt ?? t.wakeAt;
    const rate = p("eveningRecoveryPerHour");
    const free = Math.max(0, a.payload.at - from);
    add({ variable: "energy", delta: Math.round((free / 60) * rate.value), cause: "player_choice", system: "household", label: t.workplaceId ? "Evening at home" : "A day at home", explanation: `${formatDuration(free)} at home with family before bed.`, used: [rate] });
    t.bedtime = a.payload.at;
    d.lastBedtime = a.payload.at;
    events.push({ type: "slept", day: d.day, at: a.payload.at });
    d.day += 1;
    d.trip = null;
    d.location = s.home;
    if (d.day >= p("daysInWeek").value) {
      d.phase = "week_over";
      events.push({ type: "week_over" });
    } else {
      d.phase = "before_work";
      d.clock = p("earliestDeparture").value;
    }
  }

  const checked = lifeStateSchema.safeParse(d);
  if (!checked.success) return fail("INVALID_STATE", "The result fell outside the valid range.");
  return { ok: true, value: { nextState: checked.data, effects, events } };
}

/** Every ride you could take from where you are, with the engine's own estimate. */
export function rideOptions(s: LifeScenario, state: LifeState) {
  const direction: Direction = state.phase === "to_home" ? "toHome" : "toWork";
  const rainy = state.days[state.days.length - 1]?.rainy ?? false;
  const params = resolveParams(s, state.world);
  return legsFrom(s, state.world, state.location).map(({ leg, to }) => ({ leg, to, ...legTiming(s, state.world, leg, state.clock, direction, rainy), fareKobo: param(params, leg.fare).value }));
}

/** What each answer to the current power cut would cost, by dry-running the engine. */
export function outageChoices(s: LifeScenario, state: LifeState) {
  if (!state.pendingOutage) return null;
  return (["generator", "manage"] as const).map((response) => {
    const r = applyAction(s, state, { type: "respond_to_outage", payload: { response } });
    if (!r.ok) return { response, moneyKobo: 0, energy: 0, blocked: r.error.message };
    const sum = (v: LifeEffect["variable"]) => r.value.effects.filter((e) => e.variable === v).reduce((a, e) => a + e.delta, 0);
    return { response, moneyKobo: sum("moneyKobo"), energy: sum("energy"), blocked: null };
  });
}

/** When a visit can start: now if the place is open, or the next session (prayer, service). */
export function outingStart(o: Outing, value: (id: string) => number, at: number): { ok: true; startAt: number } | { ok: false; message: string } {
  const opens = value(o.opens);
  const closes = value(o.closes);
  const start = o.sessions.length ? o.sessions.map(value).sort((x, y) => x - y).find((t) => t >= at) : Math.max(at, opens);
  if (start === undefined || start >= closes) return { ok: false, message: `${o.label} is closed now. It is open ${formatClock(opens)} to ${formatClock(closes)}.` };
  return { ok: true, startAt: start };
}

/** What a visit would cost and give, by dry-running the engine. */
export function visitPreview(s: LifeScenario, state: LifeState, outingId: string, at: number) {
  const o = findOuting(s, outingId);
  if (!o) return null;
  const params = resolveParams(s, state.world);
  const plan = outingStart(o, (id) => param(params, id).value, Math.max(at, state.clock));
  const r = applyAction(s, state, { type: "visit", payload: { outingId, at } });
  const sum = (v: LifeEffect["variable"]) => (r.ok ? r.value.effects.filter((e) => e.variable === v).reduce((x, e) => x + e.delta, 0) : 0);
  return {
    outing: o,
    startAt: plan.ok ? plan.startAt : null,
    endAt: r.ok ? r.value.nextState.clock : null,
    moneyKobo: o.cost ? -param(params, o.cost).value : 0,
    energy: r.ok ? sum("energy") : param(params, o.energy).value,
    blocked: r.ok ? null : r.error.message,
  };
}

/**
 * What neighbours at church or the mosque have heard about tomorrow. It comes from the same
 * seeded luck the engine uses, so it is always true.
 */
export function neighbourNews(s: LifeScenario, state: LifeState): string[] {
  const params = resolveParams(s, state.world);
  const v = (id: string) => param(params, id).value;
  const tomorrow = state.day + 1;
  if (tomorrow >= v("daysInWeek")) return ["Tomorrow is Saturday. Everyone is talking about the weekend."];
  const luck = dayLuck(state.seed, tomorrow);
  const news: string[] = [];
  news.push(luck.rain < v("rainChance") ? "Rain is coming tomorrow. The roads will be slow; leave early." : "The weather will be dry tomorrow.");
  news.push(luck.workCut < v("workOutageChance") ? "Someone who works with NEPA says the street will lose light during the day tomorrow." : "No one has heard of a power cut on the street tomorrow daytime.");
  if (luck.homeCut < v("eveningOutageChance")) news.push("And they expect light to go again tomorrow night.");
  return news;
}

export { defaultWorld };
