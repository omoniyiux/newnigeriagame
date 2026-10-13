import { describe, expect, it } from "vitest";
import { latestScenario } from "@/scenarios/registry";
import routes from "@/scenarios/ikorodu-life/routes.json";
import { applyAction, congestionAt, dayLuck, fastestTrip, legTiming, neighbourNews, outageChoices, rideOptions, startWeek, visitPreview, type LifeState, type World } from "..";

const s = latestScenario("ikorodu-life")!;
const H = (h: number, m = 0) => h * 60 + m;
const TODAY: World = { fourthMainland: "notBuilt", ferry: "today", electricity: "unreliable" };
const BRIDGE: World = { ...TODAY, fourthMainland: "open" };
const FERRIES: World = { ...TODAY, ferry: "frequent" };
const POWER: World = { ...TODAY, electricity: "reliable" };
const leg0 = (id: string) => s.legs.find((l) => l.id === id)!;

/** First seed whose day-0 luck satisfies a condition, so tests can force or avoid power cuts. */
const seedWhere = (f: (l: ReturnType<typeof dayLuck>) => boolean) => {
  for (let seed = 1; seed < 500; seed++) if (f(dayLuck(seed, 0))) return seed;
  throw new Error("no seed");
};
const CALM = seedWhere((l) => l.workCut >= 60 && l.homeCut >= 70 && l.rain >= 30);
const WORK_CUT = seedWhere((l) => l.workCut < 40 && l.homeCut >= 70 && l.rain >= 30);
const HOME_CUT = seedWhere((l) => l.workCut >= 60 && l.homeCut < 40 && l.rain >= 30);

function start(occupation = "office-vi", world = TODAY, seed = CALM): LifeState {
  const r = startWeek(s, world, occupation, seed);
  if (!r.ok) throw new Error(r.error.message);
  return r.value;
}
function act(state: LifeState, action: unknown) {
  const r = applyAction(s, state, action);
  if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`);
  return r.value;
}
const depart = (at: number, workplaceId?: string) => ({ type: "depart", payload: workplaceId ? { at, workplaceId } : { at } });
const ride = (legId: string) => ({ type: "take_leg", payload: { legId } });
const respond = (response: "generator" | "manage") => ({ type: "respond_to_outage", payload: { response } });
const sleep = (at: number) => ({ type: "sleep", payload: { at } });
const travel = (state: LifeState, legs: string[]) => legs.reduce((st, l) => act(st, ride(l)).nextState, state);

describe("scenario data", () => {
  it("every fetched road route exists", () => {
    for (const l of s.legs) if ("route" in l.geometry) expect(routes.legs).toHaveProperty(l.geometry.route);
  });
  it("labels every value; evidence-based values cite real records; the bridge is hypothetical", () => {
    const ids = new Set(s.evidence.map((e) => e.id));
    for (const p of s.parameters) {
      expect(p.note.length).toBeGreaterThan(0);
      if (p.provenance === "evidence_based") expect(p.evidenceRefIds.length).toBeGreaterThan(0);
      p.evidenceRefIds.forEach((r) => expect(ids.has(r)).toBe(true));
    }
    expect(s.parameters.find((p) => p.id === "ferryFare")).toMatchObject({ value: 220_000, provenance: "evidence_based" });
    expect(s.legs.filter((l) => l.requires?.lever === "fourthMainland").every((l) => l.hypothetical)).toBe(true);
  });
  it("home is in Ikorodu and every career has local and Lagos-wide options or a fixed office", () => {
    expect(s.nodes.find((n) => n.id === s.home)?.name).toMatch(/Ikorodu/);
    expect(s.occupations.map((o) => o.id)).toEqual(["phone-repair", "tailor", "office-vi", "office-lekki"]);
  });
});

describe("traffic and routes", () => {
  it("calibration: a 7:00 danfo trip to VI takes 2.5 to 4 hours; leaving at 5:00 is much quicker", () => {
    const danfoOnly = (l: { mode: string }) => ["brt", "ferry", "okada", "keke"].includes(l.mode);
    const peak = fastestTrip(s, TODAY, "home", "vi", H(7), "toWork", false, danfoOnly)!;
    expect(peak.legs).toEqual(["walkGarage", "danfoMile12", "danfoCms", "busCmsVi"]);
    expect(peak.minutes).toBeGreaterThanOrEqual(150);
    expect(peak.minutes).toBeLessThanOrEqual(240);
    expect(fastestTrip(s, TODAY, "home", "vi", H(5), "toWork", false, danfoOnly)!.minutes).toBeLessThan(peak.minutes - 45);
    expect(congestionAt(s, H(7))).toBe(270);
  });
  it("the ferry follows LAGFERRY's timetable", () => {
    expect(legTiming(s, TODAY, leg0("ferry"), H(6, 15), "toWork", false)).toMatchObject({ waitMinutes: 15, arriveAt: H(7, 20) });
    expect(legTiming(s, TODAY, leg0("ferry"), H(8, 20), "toWork", false).blocked).toMatch(/No more/);
    expect(legTiming(s, FERRIES, leg0("ferry"), H(7), "toWork", false).waitMinutes).toBeLessThanOrEqual(20);
  });
  it("the bridge helps Lekki more than VI, and exists only when built", () => {
    const roadOnly = (l: { mode: string }) => ["ferry", "keke", "okada"].includes(l.mode);
    const t = (w: World, to: string) => fastestTrip(s, w, "home", to, H(7), "toWork", false, roadOnly)!.minutes;
    expect(t(TODAY, "lekki") - t(BRIDGE, "lekki")).toBeGreaterThanOrEqual(30);
    expect(t(TODAY, "lekki") - t(BRIDGE, "lekki")).toBeGreaterThan(t(TODAY, "vi") - t(BRIDGE, "vi"));
    expect(rideOptions(s, act(start("office-lekki"), depart(H(6), "officeLekki")).nextState).map((o) => o.leg.id)).not.toContain("busItamaga");
  });
  it("Computer Village is reachable via Mile 12", () => {
    expect(fastestTrip(s, TODAY, "home", "ikeja", H(5, 30), "toWork")!.legs).toEqual(["walkGarage", "danfoMile12", "danfoIkeja"]);
  });
});

describe("a day at an office on the Island", () => {
  it("leave early, arrive on time, get paid, get home, sleep", () => {
    let st = act(start(), depart(H(5), "officeVI")).nextState;
    expect(st.days[0].wakeAt).toBe(H(4, 30));
    st = travel(st, ["walkGarage", "danfoMile12", "danfoCms", "busCmsVi"]);
    expect(st).toMatchObject({ phase: "at_work", location: "vi" });
    expect(st.days[0].late).toBe(false);
    st = act(st, depart(H(17))).nextState;
    st = travel(st, ["busCmsVi", "danfoCms", "danfoMile12", "walkGarage"]);
    expect(st.phase).toBe("evening");
    const r = act(st, sleep(H(22, 30)));
    expect(r.nextState).toMatchObject({ phase: "before_work", day: 1, lastBedtime: H(22, 30) });
    expect(r.nextState.days[0].earnedKobo).toBe(454_500);
  });
  it("leaving at 7:00 by road makes an employee late and docks pay", () => {
    let st = act(start(), depart(H(7), "officeVI")).nextState;
    let docked = false;
    for (const l of ["walkGarage", "danfoMile12", "danfoCms", "busCmsVi"]) {
      const r = act(st, ride(l));
      docked ||= r.effects.some((e) => e.label === "Late deduction");
      st = r.nextState;
    }
    expect(docked).toBe(true);
  });
  it("the 6:30 ferry gets you to VI on time", () => {
    const st = travel(act(start(), depart(H(6), "officeVI")).nextState, ["kekeJetty", "ferry", "busFalomoVi"]);
    expect(st.days[0].late).toBe(false);
  });
});

describe("working on your street", () => {
  it("a short walk to Bayo's stall, a full day's pay when you are there all day", () => {
    let st = act(start("phone-repair"), depart(H(7, 50), "stall")).nextState;
    st = travel(st, ["walkStall"]);
    expect(st).toMatchObject({ phase: "at_work", location: "stall", pendingOutage: null });
    st = act(st, depart(H(17))).nextState;
    expect(st.days[0].earnedKobo).toBe(600_000);
  });
  it("self-employed and late: you earn only for the hours you were there", () => {
    let st = act(start("phone-repair"), depart(H(9, 57), "stall")).nextState;
    st = travel(st, ["walkStall"]);
    st = act(st, depart(H(17))).nextState;
    expect(st.days[0].earnedKobo).toBe(Math.round((600_000 * (H(17) - H(10))) / (H(17) - H(8))));
  });
  it("a power cut at the stall must be answered before you leave", () => {
    let st = act(start("phone-repair", TODAY, WORK_CUT), depart(H(7, 50), "stall")).nextState;
    st = travel(st, ["walkStall"]);
    expect(st.pendingOutage).toMatchObject({ where: "work", at: H(9) });
    expect(applyAction(s, st, depart(H(17)))).toMatchObject({ ok: false, error: { code: "POWER_CUT" } });
    const choices = outageChoices(s, st)!;
    const minutes = st.pendingOutage!.minutes;
    expect(choices.find((c) => c.response === "generator")!.moneyKobo).toBe(-Math.round((60_000 * minutes) / 60));
    expect(choices.find((c) => c.response === "manage")!.moneyKobo).toBe(-Math.round((600_000 * minutes) / 540));
    st = act(st, respond("manage")).nextState;
    st = act(st, depart(H(17))).nextState;
    expect(st.days[0].earnedKobo).toBe(600_000 - Math.round((600_000 * minutes) / 540));
  });
  it("reliable power removes the cut from the same luck", () => {
    const st = travel(act(start("phone-repair", POWER, WORK_CUT), depart(H(7, 50), "stall")).nextState, ["walkStall"]);
    expect(st.pendingOutage).toBeNull();
  });
});

describe("evenings, rest and sleep", () => {
  it("a power cut at home: manage without and the next night's sleep does half the good", () => {
    let st = act(start("phone-repair", TODAY, HOME_CUT), { type: "rest_day", payload: {} }).nextState;
    expect(st.pendingOutage).toMatchObject({ where: "home" });
    expect(applyAction(s, st, sleep(H(22)))).toMatchObject({ ok: false, error: { code: "POWER_CUT" } });
    st = act(st, respond("manage")).nextState;
    expect(st.hotNight).toBe(true);
    st = act(st, sleep(H(22))).nextState;
    const tiredMorning = { ...st, energy: 20 };
    const hot = act(tiredMorning, depart(H(7, 50), "stall")).effects.find((e) => e.label === "Hot night's sleep")!;
    const cool = act({ ...tiredMorning, hotNight: false }, depart(H(7, 50), "stall")).effects.find((e) => e.label === "Sleep")!;
    expect(hot.system).toBe("electricity");
    expect(Math.abs(hot.delta - cool.delta / 2)).toBeLessThanOrEqual(1);
  });
  it("the generator keeps the fan on for a price", () => {
    let st = act(start("phone-repair", TODAY, HOME_CUT), { type: "rest_day", payload: {} }).nextState;
    const before = st.moneyKobo;
    st = act(st, respond("generator")).nextState;
    expect(before - st.moneyKobo).toBe(120_000);
    expect(st.hotNight).toBe(false);
  });
  it("too tired to work means a day at home", () => {
    const tired = { ...start("phone-repair"), energy: 5 };
    expect(applyAction(s, tired, depart(H(7, 50), "stall"))).toMatchObject({ ok: false, error: { code: "EXHAUSTED" } });
    expect(applyAction(s, tired, { type: "rest_day", payload: {} }).ok).toBe(true);
  });
  it("the week ends after Friday's sleep", () => {
    let st = start("phone-repair");
    for (let d = 0; d < 5; d++) {
      st = act(st, { type: "rest_day", payload: {} }).nextState;
      if (st.pendingOutage) st = act(st, respond("manage")).nextState;
      st = act(st, sleep(H(22))).nextState;
    }
    expect(st.phase).toBe("week_over");
  });
});

describe("places you can go", () => {
  const restDay = (seed = CALM) => act(start("tailor", TODAY, seed), { type: "rest_day", payload: {} }).nextState;
  const visit = (outingId: string, at: number) => ({ type: "visit", payload: { outingId, at } });

  it("a meal at the buka costs money, restores energy and takes time", () => {
    const home = { ...restDay(), energy: 40 };
    const r = act(home, visit("buka", H(13)));
    expect(r.nextState.moneyKobo).toBe(home.moneyKobo - 200_000);
    expect(r.nextState.energy).toBeGreaterThan(home.energy);
    expect(r.nextState.clock).toBe(H(13, 30));
    expect(r.nextState.days[0].outings).toEqual(["buka"]);
  });

  it("the mosque waits for the next prayer; the church only holds its evening service", () => {
    const home = restDay();
    expect(act(home, visit("mosque", H(17))).nextState.clock).toBe(H(18, 45) + 30);
    expect(act(home, visit("church", H(9))).nextState.clock).toBe(H(18) + 90);
    expect(applyAction(s, home, visit("church", H(19))).ok).toBe(false);
    expect(applyAction(s, home, visit("buka", H(21, 30))).ok).toBe(false);
    expect(visitPreview(s, home, "mosque", H(17))).toMatchObject({ startAt: H(18, 45), endAt: H(19, 15), moneyKobo: 0, blocked: null });
  });

  it("you can only go out once you are home for the day", () => {
    expect(applyAction(s, start("tailor"), visit("buka", H(8))).ok).toBe(false);
  });

  it("neighbours' news about tomorrow is true to the week's luck", () => {
    const seed = seedWhere(() => true);
    const tomorrow = dayLuck(seed, 1);
    const news = neighbourNews(s, restDay(seed)).join(" ");
    expect(news.includes("Rain is coming")).toBe(tomorrow.rain < 30);
    expect(news.includes("lose light during the day")).toBe(tomorrow.workCut < s.parameters.find((p) => p.id === "workOutageChance")!.value);
  });

  it("anyone can spend a day at Elegushi Beach: gate fee, no pay, rested, and the trip home", () => {
    let st = act(start("tailor"), depart(H(9), "beach")).nextState;
    st = travel(st, ["walkGarage", "brtCms", "busCmsLekki", "kekeBeach"]);
    expect(st.phase).toBe("at_work");
    st = { ...st, energy: 40 };
    const before = st.energy;
    const left = act(st, depart(H(16)));
    expect(left.nextState.energy).toBeGreaterThan(before + 20);
    expect(left.effects.some((e) => e.label === "Day's earnings")).toBe(false);
    const fees = left.nextState.days[0];
    expect(fees.earnedKobo).toBe(0);
    st = travel(left.nextState, ["kekeBeach", "busCmsLekki", "brtCms", "walkGarage"]);
    expect(st.phase).toBe("evening");
  });
});

describe("validation", () => {
  it("rejects work that is not yours, nonsense actions and bad states, without mutating", () => {
    const st = start("office-vi");
    const snap = structuredClone(st);
    expect(applyAction(s, st, depart(H(6), "stall"))).toMatchObject({ ok: false, error: { code: "NOT_YOUR_WORK" } });
    expect(applyAction(s, st, depart(H(2), "officeVI"))).toMatchObject({ ok: false, error: { code: "WRONG_TIME" } });
    expect(applyAction(s, st, ride("danfoCms"))).toMatchObject({ ok: false, error: { code: "WRONG_PHASE" } });
    expect(applyAction(s, st, { type: "fly", payload: {} })).toMatchObject({ ok: false, error: { code: "INVALID_ACTION" } });
    expect(applyAction(s, { ...st, moneyKobo: Number.NaN }, depart(H(6), "officeVI"))).toMatchObject({ ok: false, error: { code: "INVALID_STATE" } });
    const moving = act(st, depart(H(6), "officeVI")).nextState;
    expect(applyAction(s, moving, ride("busCmsVi"))).toMatchObject({ ok: false, error: { code: "NOT_HERE" } });
    expect(applyAction(s, moving, ride("bridgeBrt"))).toMatchObject({ ok: false, error: { code: "NO_SUCH_ROUTE" } });
    expect(st).toEqual(snap);
    expect(startWeek(s, TODAY, "astronaut", 1)).toMatchObject({ ok: false, error: { code: "UNKNOWN_OCCUPATION" } });
  });
  it("is deterministic", () => {
    const st = act(start(), depart(H(6), "officeVI")).nextState;
    expect(applyAction(s, st, ride("walkGarage"))).toEqual(applyAction(s, st, ride("walkGarage")));
  });
});
