"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  applyAction,
  dayLuck,
  defaultWorld,
  fastestTrip,
  findOuting,
  findWorkplace,
  formatClock,
  formatDuration,
  formatNaira,
  formatSignedNaira,
  legAvailable,
  neighbourNews,
  outageChoices,
  param,
  resolveParams,
  rideOptions,
  startWeek,
  type Leg,
  type LifeEffect,
  type LifeScenario,
  type LifeState,
  type Workplace,
  visitPreview,
  type World,
} from "@/domain/life";
import { WORLD, type Vec2 } from "@/scenarios/ikorodu-life/street";
import { CommuteChart } from "./map/CommuteChart";
import { MODE_STYLE, type LegFeatureState } from "./map/geo";
import type { Travel } from "./map/CityMap";
import { createRuntime, type Interaction, type Runtime } from "./runtime";
import type { SpotId, StopReason } from "./three/World";
import { WorkGame, tasksFor, type Task, type WorkKind } from "./ui/WorkGame";
import {
  ChatBox,
  DAY_NAMES,
  HelpPanel,
  HomeCutBanner,
  IntroPanel,
  MathsPanel,
  OutageDecision,
  OutingOffer,
  OutingResult,
  RidePanel,
  TimePanel,
  TitleScreen,
  TodayPanel,
  WeekSummary,
  WorkplaceOffer,
  type RideOption,
  type TimeOption,
} from "./ui/panels";

const World3D = dynamic(() => import("./three/World").then((m) => m.World), {
  ssr: false,
  loading: () => <div className="loading">Building Ireti Close, Ikorodu</div>,
});
const CityMap = dynamic(() => import("./map/CityMap").then((m) => m.CityMap), {
  ssr: false,
  loading: () => <div className="loading">Loading the map of Lagos</div>,
});

/** The first week's luck. "Play another week" picks a new one. */
const FIRST_SEED = 12;
const MORNING = 6 * 60 + 30;
const DUSK = 18 * 60 + 30;
/** You head to bed by yourself at this time if you have not already. */
const AUTO_BED = 23 * 60 + 30;
const EARLIEST_BED = 20 * 60;

type Phase = "title" | "intro" | "morning" | "offer" | "chat" | "departure" | "travel" | "work" | "decision" | "homeTime" | "beach" | "evening" | "visit" | "visited" | "sleeping" | "weekEnd";

type Live = { weekStart: LifeState; state: LifeState; effects: LifeEffect[] };

/** Today's shift as a game: one task per hour; hours lost to a power cut you waited out are skipped. */
type Work = { kind: WorkKind; tasks: Task[]; done: number; lost: number; startAt: number };

/** A ride in progress on the map: the engine has accepted it; it lands when the animation ends. */
type Ride = { travel: Travel; next: LifeState; effects: LifeEffect[] };

type Game = {
  phase: Phase;
  world: World;
  occupationId: string;
  seed: number;
  live: Live | null;
  work: Work | null;
  ride: Ride | null;
  /** The workplace (or rest, when null) being offered. */
  offer: { workplaceId: string | null; npcId: string | null } | null;
  chat: { npcId: string; line: string } | null;
  /** A place on your street you walked up to (church, mosque, buka), and when. */
  visit: { outingId: string; at: number } | null;
  /** What happened while you were there. */
  visited: { outingId: string; startAt: number; endAt: number; lines: string[] } | null;
  homeCut: boolean;
  help: boolean;
  maths: boolean;
  error: string | null;
  toast: string | null;
  dayCard: string | null;
};

function useMediaQuery(query: string) {
  const [match, setMatch] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const update = () => setMatch(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [query]);
  return match;
}

class WebGLBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) return <div className="loading">Your browser could not start 3D graphics. Try a recent Chrome, Safari, Edge or Firefox.</div>;
    return this.props.children;
  }
}

/** Where you stand on your street for each local workplace. */
const LOCAL_SPOT: Record<string, Vec2> = { stall: WORLD.places.stall.workSpot, shop: WORLD.places.shop.workSpot, centre: WORLD.places.centre.door };
const BUS_STAND: Vec2 = [WORLD.places.market.boardSpot[0] + 1.5, WORLD.places.market.boardSpot[1] + 1.2];
const BED_STAND: Vec2 = [-21.6, -15.6];
const SOFA_STAND: Vec2 = [-17.4, -14.2];
const GEN_STAND: Vec2 = [WORLD.places.home.generator[0] - 1.2, WORLD.places.home.generator[1] + 0.9];
/** Where you stand outside each place you can visit, and its button. */
const OUTING_SPOT: Record<string, { stand: Vec2; icon: string }> = { church: { stand: [-35, -19.8], icon: "⛪" }, mosque: { stand: [34, -19.8], icon: "🕌" }, buka: { stand: [-7, 27.2], icon: "🍲" } };

const workplaceIcon = (w: Workplace) => (w.kind === "leisure" ? "🏖️" : w.kind === "study" ? "📘" : w.workKind === "tailor" ? "✂️" : w.workKind === "market" ? "🛍️" : w.workKind === "office" ? "🏢" : "🔧");

const INITIAL = (scenario: LifeScenario): Game => ({ phase: "title", world: defaultWorld(scenario), occupationId: scenario.occupations[0].id, seed: FIRST_SEED, live: null, work: null, ride: null, offer: null, chat: null, visit: null, visited: null, homeCut: false, help: false, maths: false, error: null, toast: null, dayCard: null });

export function GameRoot({ scenario }: { scenario: LifeScenario }) {
  const [g, setG] = useState<Game>(() => INITIAL(scenario));
  const runtimeRef = useRef<Runtime>(createRuntime(WORLD.player.start));
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const finePointer = useMediaQuery("(pointer: fine) and (min-width: 900px)");
  const [speed, setSpeed] = useState(1);
  const [paused, setPaused] = useState(false);
  const [streetClock, setStreetClock] = useState(DUSK);
  const [popups, setPopups] = useState<{ id: number; text: string; tone: "up" | "down" }[]>([]);
  const travelId = useRef(0);

  const live = g.live;
  const state = live?.state ?? null;
  const world = state?.world ?? g.world;
  const params = useMemo(() => resolveParams(scenario, world), [scenario, world]);
  const p = (id: string) => param(params, id).value;
  const goal = p("goalMoney");
  const occupation = scenario.occupations.find((o) => o.id === (state?.occupationId ?? g.occupationId)) ?? scenario.occupations[0];
  const today = state && state.days.length > state.day - (state.phase === "before_work" || state.phase === "week_over" ? 1 : 0) ? state.days[state.days.length - 1] : null;
  const workplace = today?.workplaceId ? findWorkplace(scenario, today.workplaceId) ?? null : null;
  const nodeName = useCallback((id: string) => scenario.nodes.find((n) => n.id === id)?.name ?? id, [scenario]);

  // Short-lived messages.
  useEffect(() => {
    if (!g.error && !g.toast) return;
    const id = window.setTimeout(() => setG((s) => ({ ...s, error: null, toast: null })), 5000);
    return () => window.clearTimeout(id);
  }, [g.error, g.toast]);
  useEffect(() => {
    if (!g.dayCard) return;
    const id = window.setTimeout(() => setG((s) => ({ ...s, dayCard: null })), 1500);
    return () => window.clearTimeout(id);
  }, [g.dayCard]);

  const fail = (message: string) => setG((s) => ({ ...s, error: message }));

  const showPopups = (effects: LifeEffect[]) => {
    const items = effects
      .filter((e) => e.variable === "moneyKobo" || e.variable === "energy")
      .map((e, i) => ({
        id: Date.now() + i,
        text: e.variable === "moneyKobo" ? `${formatSignedNaira(e.delta)} ${e.label}` : `${e.delta > 0 ? "+" : ""}${e.delta} energy: ${e.label}`,
        tone: (e.delta > 0 ? "up" : "down") as "up" | "down",
      }));
    if (!items.length) return;
    setPopups((x) => [...x, ...items].slice(-5));
    window.setTimeout(() => setPopups((x) => x.filter((it) => !items.some((n) => n.id === it.id))), 2800);
  };

  /** Run an action through the engine. Returns the result, or null (with a message) when refused. */
  const act = (base: LifeState, action: unknown) => {
    const r = applyAction(scenario, base, action);
    if (!r.ok) {
      fail(r.error.message);
      return null;
    }
    return r.value;
  };

  const placePlayer = useCallback((at: Vec2, activity: "idle" | "sit" | "sleep" = "idle", heading = 0) => {
    const r = runtimeRef.current;
    Object.assign(r, { target: null, pending: null, stopped: null, paused: false });
    Object.assign(r.player, { x: at[0], z: at[1], visible: true, activity, heading });
  }, []);
  const walkTo = (at: Vec2, pending: Interaction | null) => {
    runtimeRef.current.target = { x: at[0], z: at[1] };
    runtimeRef.current.pending = pending;
  };

  // ------------------------------------------------------------------ the week

  const startMonday = () => {
    const r = startWeek(scenario, g.world, g.occupationId, g.seed);
    if (!r.ok) return fail(r.error.message);
    placePlayer(WORLD.places.home.door);
    setG((s) => ({ ...s, phase: "morning", dayCard: "Monday", live: { weekStart: r.value, state: r.value, effects: [] } }));
  };

  const commit = (next: LifeState, effects: LifeEffect[], patch: Partial<Game> = {}) => {
    showPopups(effects);
    setG((s) => (s.live ? { ...s, ...patch, live: { ...s.live, state: next, effects: [...s.live.effects, ...effects] } } : s));
  };

  /** Arrived at work: set up the mini-game, one task per hour you are there. */
  const startWork = (next: LifeState, effects: LifeEffect[]) => {
    const t = next.days[next.days.length - 1];
    const wp = findWorkplace(scenario, t.workplaceId ?? "") as Workplace;
    if (wp.workKind === "outing") {
      commit(next, effects, { phase: "beach", work: null, ride: null, toast: `You made it to ${wp.label} at ${formatClock(t.arriveWorkAt ?? next.clock)}. Enjoy it, then choose when to head home.` });
      return;
    }
    const start = p(wp.shiftStart);
    const end = p(wp.shiftEnd);
    const from = Math.max(t.arriveWorkAt ?? start, start);
    const hours = Math.max(1, Math.round((end - from) / 60));
    const work: Work = { kind: wp.workKind, tasks: tasksFor(wp.workKind, hours, next.day), done: 0, lost: 0, startAt: from };
    if (wp.local) placePlayer(LOCAL_SPOT[wp.node] ?? WORLD.places.home.door, "idle", Math.PI);
    runtimeRef.current.clock = from;
    const late = t.late ? `You arrived at ${formatClock(t.arriveWorkAt ?? from)}, late.` : `You arrived at ${formatClock(t.arriveWorkAt ?? from)}.`;
    commit(next, effects, { phase: "work", work, ride: null, toast: `${late} ${wp.label}: let's work.` });
  };

  /** Arrived home: the evening on your street. */
  const startEvening = (next: LifeState, effects: LifeEffect[], toast: string) => {
    placePlayer(WORLD.places.home.door);
    runtimeRef.current.clock = next.clock;
    runtimeRef.current.homeCutAnnounced = false;
    runtimeRef.current.speed = 1;
    setSpeed(1);
    setPaused(false);
    setStreetClock(next.clock);
    commit(next, effects, { phase: "evening", work: null, ride: null, homeCut: false, toast });
  };

  /** Accept today's work (or a rest day) from the offer. */
  const acceptOffer = () => {
    if (!state || !g.offer) return;
    const wp = g.offer.workplaceId ? findWorkplace(scenario, g.offer.workplaceId) : null;
    if (!wp) {
      const r = act(state, { type: "rest_day", payload: {} });
      if (r) startEvening(r.nextState, r.effects, "A day at home. Walk around, chat, watch TV, and go to bed when you are ready.");
      return;
    }
    if (!wp.local) {
      setG((s) => ({ ...s, phase: "departure" }));
      return;
    }
    // On your street: leave just in time and walk over.
    const walk = scenario.legs.find((l) => legAvailable(state.world, l) && ((l.from === scenario.home && l.to === wp.node) || (l.to === scenario.home && l.from === wp.node)));
    if (!walk) return fail("There is no way to walk there.");
    const leave = p(wp.shiftStart) - 10;
    const d = act(state, { type: "depart", payload: { at: leave, workplaceId: wp.id } });
    if (!d) return;
    const w = act(d.nextState, { type: "take_leg", payload: { legId: walk.id } });
    if (!w) return;
    startWork(w.nextState, [...d.effects, ...w.effects]);
  };

  /** Leave home for work across Lagos at the chosen time. */
  const departAt = (at: number) => {
    if (!state) return;
    if (state.phase === "before_work") {
      const wpId = g.offer?.workplaceId ?? occupation.workplaces.find((id) => !findWorkplace(scenario, id)?.local);
      const r = act(state, { type: "depart", payload: { at, workplaceId: wpId } });
      if (r) commit(r.nextState, r.effects, { phase: "travel", offer: null });
    } else if (state.phase === "at_work") {
      const r = act(state, { type: "depart", payload: { at } });
      if (r) commit(r.nextState, r.effects, { phase: "travel" });
    }
  };

  /** Pick a ride on the map. The engine decides how long it takes; the map then plays it. */
  const pickLeg = (legId: string) => {
    if (!state || g.ride || g.phase !== "travel") return;
    const leg = scenario.legs.find((l) => l.id === legId);
    if (!leg) return;
    const r = act(state, { type: "take_leg", payload: { legId } });
    if (!r) return;
    travelId.current += 1;
    setG((s) => ({ ...s, ride: { travel: { leg, from: state.location, id: travelId.current }, next: r.nextState, effects: r.effects } }));
  };

  const rideRef = useRef(g.ride);
  useEffect(() => {
    rideRef.current = g.ride;
  }, [g.ride]);

  const landRef = useRef<(id: number) => void>(() => {});
  useEffect(() => {
    landRef.current = (id: number) => {
      const ride = rideRef.current;
      if (!ride || ride.travel.id !== id) return;
      const next = ride.next;
      if (next.phase === "at_work") startWork(next, ride.effects);
      else if (next.phase === "evening") startEvening(next, ride.effects, `Home at ${formatClock(next.clock)}. The evening is yours: chat, watch TV, then go to bed.`);
      else commit(next, ride.effects, { ride: null });
    };
  });
  const onTravelled = useCallback((id: number) => landRef.current(id), []);

  /** One task done: an hour of the shift passes. A power cut can interrupt. */
  const solveTask = () => {
    if (!g.work || !state) return;
    const work = { ...g.work, done: g.work.done + 1 };
    const clock = work.startAt + (work.done + work.lost) * 60;
    runtimeRef.current.clock = clock;
    const cut = state.pendingOutage;
    if (cut && cut.where === "work" && clock >= cut.at) {
      setG((s) => ({ ...s, work, phase: "decision" }));
      return;
    }
    setG((s) => ({ ...s, work }));
    if (work.done + work.lost >= work.tasks.length) finishShift(state);
  };

  const respondAtWork = (response: "generator" | "manage") => {
    if (!state || !g.work || !state.pendingOutage) return;
    const lostHours = response === "manage" ? Math.round(state.pendingOutage.minutes / 60) : 0;
    const r = act(state, { type: "respond_to_outage", payload: { response } });
    if (!r) return;
    const work = { ...g.work, lost: Math.min(g.work.tasks.length - g.work.done, g.work.lost + lostHours) };
    runtimeRef.current.clock = work.startAt + (work.done + work.lost) * 60;
    commit(r.nextState, r.effects, { work, phase: "work", toast: response === "manage" ? `You waited about ${formatDuration(lostHours * 60)} for the light. No power, no work.` : "The generator is running. Back to work." });
    if (work.done + work.lost >= work.tasks.length) finishShift(r.nextState);
  };

  /** The shift is over: walk home on your street, or choose when to head home across Lagos. */
  const finishShift = (base: LifeState) => {
    const t = base.days[base.days.length - 1];
    const wp = findWorkplace(scenario, t.workplaceId ?? "") as Workplace;
    const end = p(wp.shiftEnd);
    runtimeRef.current.clock = end;
    if (!wp.local) {
      setG((s) => ({ ...s, phase: "homeTime", work: null }));
      return;
    }
    const d = act(base, { type: "depart", payload: { at: end } });
    if (!d) return;
    const walk = rideOptions(scenario, d.nextState).find((o) => o.to === scenario.home);
    if (!walk) return fail("There is no way to walk home.");
    const w = act(d.nextState, { type: "take_leg", payload: { legId: walk.leg.id } });
    if (!w) return;
    startEvening(w.nextState, [...d.effects, ...w.effects], `Done for the day at ${formatClock(end)}. The evening is yours: chat, watch TV, then go to bed.`);
  };

  const respondAtHome = (response: "generator" | "manage") => {
    if (!state?.pendingOutage || state.pendingOutage.where !== "home") return;
    const r = act(state, { type: "respond_to_outage", payload: { response } });
    if (r) commit(r.nextState, r.effects, { homeCut: false, toast: response === "generator" ? "The generator is running. Lights and fan back on." : "You open the windows and manage. It will be a hot night." });
  };

  /** Bedtime: the cut tonight must be answered first; then sleep and on to the next morning. */
  const sleep = (auto = false) => {
    if (!state || state.phase !== "evening") return;
    const rt = runtimeRef.current;
    if (!auto && rt.clock < EARLIEST_BED) {
      setG((s) => ({ ...s, toast: `It is only ${formatClock(rt.clock)}. Bed is from ${formatClock(EARLIEST_BED)}: watch TV, chat with neighbours, or speed time up with 4x.` }));
      return;
    }
    let base = state;
    let effects: LifeEffect[] = [];
    if (base.pendingOutage) {
      if (!auto) {
        // The light goes just as you get ready for bed.
        rt.homeCutAnnounced = true;
        rt.paused = false;
        setG((s) => ({ ...s, homeCut: true }));
        return;
      }
      const m = act(base, { type: "respond_to_outage", payload: { response: "manage" } });
      if (!m) return;
      base = m.nextState;
      effects = m.effects;
    }
    const at = Math.min(p("latestBedtime"), Math.max(base.clock, Math.round(rt.clock)));
    const r = act(base, { type: "sleep", payload: { at } });
    if (!r) return;
    rt.stopped = "bedtime";
    placePlayer(WORLD.places.home.bed, "sleep", Math.PI / 2);
    rt.stopped = "bedtime";
    commit(r.nextState, [...effects, ...r.effects], { phase: "sleeping", homeCut: false, chat: null });
    window.setTimeout(() => {
      placePlayer(WORLD.places.home.door);
      setG((s) => {
        if (!s.live) return s;
        if (s.live.state.phase === "week_over") return { ...s, phase: "weekEnd" };
        return { ...s, phase: "morning", dayCard: DAY_NAMES[s.live.state.day] };
      });
    }, 1600);
  };

  // Latest game state for callbacks fired from the 3D render loop.
  const gRef = useRef(g);
  const sleepRef = useRef(sleep);
  const respondAtHomeRef = useRef(respondAtHome);
  useEffect(() => {
    gRef.current = g;
    sleepRef.current = sleep;
    respondAtHomeRef.current = respondAtHome;
  });

  const onStop = useCallback((reason: StopReason) => {
    const s = gRef.current;
    if (reason === "home_cut") {
      if (s.live?.state.pendingOutage?.where === "home") setG((x) => ({ ...x, homeCut: true }));
    } else {
      setG((x) => ({ ...x, toast: "It is late. Time for bed." }));
      sleepRef.current(true);
    }
  }, []);

  const onArrive = useCallback(
    (what: Interaction) => {
      const s = gRef.current;
      const st = s.live?.state;
      if (!st) return;
      const occ = scenario.occupations.find((o) => o.id === st.occupationId);
      if (s.phase === "morning") {
        if (what.kind === "npc") {
          const npc = WORLD.npcs.find((n) => n.id === what.id);
          if (npc && occ?.workplaces.includes(npc.workplaceId)) setG((x) => ({ ...x, phase: "offer", offer: { workplaceId: npc.workplaceId, npcId: npc.id } }));
          else if (npc) setG((x) => ({ ...x, phase: "chat", chat: { npcId: npc.id, line: npc.chat[st.day % npc.chat.length] } }));
        } else if (what.id === "bed" || what.id === "sofa") setG((x) => ({ ...x, phase: "offer", offer: { workplaceId: null, npcId: null } }));
        else if (what.id === "shop" && occ?.workplaces.includes("tailorShop")) setG((x) => ({ ...x, phase: "offer", offer: { workplaceId: "tailorShop", npcId: null } }));
        else if (what.id === "busStop") {
          const away = occ?.workplaces.find((id) => scenario.workplaces.find((w) => w.id === id && !w.local));
          if (away) setG((x) => ({ ...x, phase: "offer", offer: { workplaceId: away, npcId: null } }));
        }
        return;
      }
      if (s.phase === "evening") {
        if (what.kind === "npc") {
          const npc = WORLD.npcs.find((n) => n.id === what.id);
          if (npc) setG((x) => ({ ...x, phase: "chat", chat: { npcId: npc.id, line: npc.chat[st.day % npc.chat.length] } }));
        } else if (what.id === "church" || what.id === "mosque" || what.id === "buka") setG((x) => ({ ...x, phase: "visit", visit: { outingId: what.id, at: Math.round(runtimeRef.current.clock) } }));
        else if (what.id === "bed") sleepRef.current();
        else if (what.id === "sofa") Object.assign(runtimeRef.current.player, { activity: "sit", heading: Math.PI });
        else if (what.id === "generator" && st.pendingOutage?.where === "home") respondAtHomeRef.current("generator");
      }
    },
    [scenario],
  );

  /** Go into the church, mosque or buka. The engine decides when it starts and ends. */
  const goInside = () => {
    if (!state || !g.visit) return;
    const rt = runtimeRef.current;
    const r = act(state, { type: "visit", payload: { outingId: g.visit.outingId, at: Math.max(state.clock, Math.round(rt.clock)) } });
    if (!r) return;
    const ev = r.events.find((e) => e.type === "visited");
    const outing = findOuting(scenario, g.visit.outingId);
    if (!ev || ev.type !== "visited" || !outing) return;
    rt.clock = r.nextState.clock;
    setStreetClock(r.nextState.clock);
    const lines = outing.news ? ["After, the neighbours share what they have heard:", ...neighbourNews(scenario, r.nextState)] : [`${outing.action}. You feel better for it.`];
    commit(r.nextState, r.effects, { phase: "visited", visit: null, visited: { outingId: outing.id, startAt: ev.startAt, endAt: ev.endAt, lines } });
  };

  const playAgain = () => {
    placePlayer(WORLD.places.home.door);
    setG((s) => ({ ...s, phase: "intro", live: null, work: null, ride: null, maths: false, seed: Math.floor(Math.random() * 0xffffffff) >>> 0, world: s.live?.state.world ?? s.world }));
  };

  // ------------------------------------------------------------------ what is on screen

  const onMap = g.phase === "departure" || g.phase === "travel" || g.phase === "homeTime" || g.phase === "beach" || ((g.phase === "work" || g.phase === "decision") && !!workplace && !workplace.local);
  const atHome = g.phase === "evening" || g.phase === "chat" || g.phase === "visit" || g.phase === "visited";
  const streetMode: "frozen" | "roam" | "work" = atHome ? (state?.phase === "evening" ? "roam" : "frozen") : (g.phase === "work" || g.phase === "decision") && workplace?.local ? "work" : "frozen";
  const frozenClock = g.phase === "title" || g.phase === "intro" ? DUSK : g.phase === "sleeping" ? AUTO_BED : MORNING;

  // The HUD samples the street clock while your evening runs.
  useEffect(() => {
    if (streetMode !== "roam") return;
    const id = window.setInterval(() => setStreetClock(runtimeRef.current.clock), 200);
    return () => window.clearInterval(id);
  }, [streetMode]);

  const clock = streetMode === "roam" ? streetClock : g.phase === "homeTime" && workplace ? p(workplace.shiftEnd) : g.work ? g.work.startAt + (g.work.done + g.work.lost) * 60 : g.ride ? g.ride.next.clock : state && state.phase !== "before_work" ? state.clock : null;

  // Power on your street right now.
  const homeCutAt = state?.pendingOutage?.where === "home" ? state.pendingOutage.at : null;
  const homeOut = today?.homeOutage;
  const workOut = today?.workOutage;
  const streetGrid = !(g.homeCut || (homeOut && clock !== null && clock >= homeOut.at && clock < homeOut.at + homeOut.minutes) || g.phase === "decision" || (workOut && workplace?.local && clock !== null && clock >= workOut.at && clock < workOut.at + workOut.minutes));
  const genAt: "home" | "stall" | null = homeOut?.response === "generator" && clock !== null && clock >= homeOut.at ? "home" : workOut?.response === "generator" && workplace?.local && g.phase === "work" ? "stall" : null;
  const spots = useMemo<SpotId[]>(() => {
    if (g.phase === "morning") {
      const s: SpotId[] = ["bed", "sofa"];
      if (occupation.workplaces.includes("tailorShop")) s.push("shop");
      if (occupation.workplaces.some((id) => !findWorkplace(scenario, id)?.local)) s.push("busStop");
      return s;
    }
    if (g.phase === "evening") return g.homeCut ? ["bed", "sofa", "generator", "church", "mosque", "buka"] : ["bed", "sofa", "church", "mosque", "buka"];
    return [];
  }, [g.phase, g.homeCut, occupation, scenario]);

  // Map display: which roads you can take now, and which you took today.
  const travelling = g.phase === "travel" && !g.ride && !!state;
  const legState = useCallback(
    (leg: Leg): LegFeatureState => {
      if (!legAvailable(world, leg)) return leg.hypothetical ? "proposed" : "hidden";
      const local = (id: string) => scenario.nodes.find((n) => n.id === id)?.kind === "local";
      if (local(leg.from) || local(leg.to)) return "hidden";
      if (travelling && state && (leg.from === state.location || leg.to === state.location)) return "option";
      if (today?.legs.includes(leg.id)) return "travelled";
      return "idle";
    },
    [world, travelling, state, today, scenario],
  );
  const mapAt = g.ride ? g.ride.travel.from : state?.location ?? scenario.home;
  // Scenario coordinates are stable arrays, so the map only re-centres when the place changes.
  const focus: [number, number] | null = (g.phase === "work" || g.phase === "decision" || g.phase === "homeTime" || g.phase === "beach") && workplace ? scenario.nodes.find((n) => n.id === workplace.node)?.lngLat ?? null : null;

  // Morning: when to leave for work across Lagos.
  const awayId = g.offer?.workplaceId ?? occupation.workplaces.find((id) => !findWorkplace(scenario, id)?.local) ?? null;
  const away = awayId ? findWorkplace(scenario, awayId) ?? null : null;
  const rainyToday = state ? dayLuck(state.seed, state.day).rain < p("rainChance") : false;
  const departOptions = useMemo<TimeOption[]>(() => {
    if (g.phase !== "departure" || !state || !away) return [];
    const start = p(away.shiftStart);
    if (away.kind === "leisure") {
      // A day out: no boss waiting, so leave whenever you like in the morning.
      return Array.from({ length: 7 }, (_, i) => 7 * 60 + i * 60).map((at) => {
        const trip = fastestTrip(scenario, world, scenario.home, away.node, at, "toWork", rainyToday);
        const wake = at - p("prepMinutes");
        return { at, label: formatClock(at), sub: `Wake ${formatClock(wake)}, ${formatDuration(wake + 1440 - state.lastBedtime)} sleep. About ${trip ? formatDuration(trip.minutes) : "?"} on the road.`, end: trip ? `Arrive ${formatClock(trip.arriveAt)}` : "No way there", tone: "" };
      });
    }
    const times = Array.from({ length: 8 }, (_, i) => p("earliestDeparture") + i * 30).filter((t) => t <= start);
    return times.map((at) => {
      const trip = fastestTrip(scenario, world, scenario.home, away.node, at, "toWork", rainyToday);
      const wake = at - p("prepMinutes");
      const sleptMin = wake + 1440 - state.lastBedtime;
      const late = trip ? trip.arriveAt > start + p("lateGraceMinutes") : true;
      return {
        at,
        label: formatClock(at),
        sub: `Wake ${formatClock(wake)}, ${formatDuration(sleptMin)} sleep. About ${trip ? formatDuration(trip.minutes) : "?"} on the road.`,
        end: trip ? `${late ? "Late" : "On time"}, ${formatClock(trip.arriveAt)}` : "No way there",
        tone: late ? "neg" : "pos",
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.phase, state, away, world, scenario, rainyToday]);

  // Evening: when to head home from work across Lagos.
  const homeOptions = useMemo<TimeOption[]>(() => {
    if (g.phase !== "homeTime" || !state || !workplace) return [];
    const end = p(workplace.shiftEnd);
    return Array.from({ length: 7 }, (_, i) => end + i * 30).map((at) => {
      const trip = fastestTrip(scenario, world, workplace.node, scenario.home, at, "toHome", today?.rainy ?? false);
      return {
        at,
        label: formatClock(at),
        sub: `${at > end ? `Stay ${formatDuration(at - end)} longer.` : "Leave straight away."} About ${trip ? formatDuration(trip.minutes) : "?"} on the road.`,
        end: trip ? `Home ${formatClock(trip.arriveAt)}` : "No way home",
        tone: "",
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.phase, state, workplace, world, scenario, today]);

  // At the beach: when to head home. Rest counts until it closes; the trip home is the price.
  const beachOptions = useMemo<TimeOption[]>(() => {
    if (g.phase !== "beach" || !state || !workplace?.restPerHour) return [];
    const close = p(workplace.shiftEnd);
    const rate = p(workplace.restPerHour);
    const from = state.clock;
    return Array.from({ length: 9 }, (_, i) => from + (i + 1) * 60)
      .filter((at) => at <= close + 60)
      .map((at) => {
        const trip = fastestTrip(scenario, world, workplace.node, scenario.home, at, "toHome", today?.rainy ?? false);
        const gain = Math.round(((Math.min(at, close) - from) / 60) * rate);
        return { at, label: formatClock(at), sub: `Stay ${formatDuration(at - from)}, +${gain} energy. About ${trip ? formatDuration(trip.minutes) : "?"} on the road.`, end: trip ? `Home ${formatClock(trip.arriveAt)}` : "No way home", tone: "" };
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.phase, state, workplace, world, scenario, today]);

  // On the road: every ride from where you are, with the fastest marked.
  const workNode = workplace?.node ?? null;
  const rides = useMemo<RideOption[]>(() => {
    if (!travelling || !state || !workNode) return [];
    const target = state.phase === "to_work" ? workNode : scenario.home;
    const direction = state.phase === "to_work" ? "toWork" : "toHome";
    const best = fastestTrip(scenario, world, state.location, target, state.clock, direction, today?.rainy ?? false)?.legs[0];
    const isLocal = (id: string) => scenario.nodes.find((n) => n.id === id)?.kind === "local";
    return rideOptions(scenario, state)
      .filter((o) => !isLocal(o.to) || o.to === target)
      .sort((a, b) => (a.leg.id === best ? -1 : b.leg.id === best ? 1 : a.arriveAt - b.arriveAt))
      .map((o) => ({
        id: o.leg.id,
        icon: MODE_STYLE[o.leg.mode].icon,
        color: MODE_STYLE[o.leg.mode].color,
        title: `${o.leg.label} to ${nodeName(o.to)}${o.leg.id === best ? " ⭐ fastest" : ""}${o.leg.hypothetical ? " (new)" : ""}`,
        via: o.leg.via,
        detail: `${o.waitMinutes ? `Wait ${formatDuration(o.waitMinutes)}, ` : ""}${o.leg.mode === "walk" ? "walk" : "ride"} ${formatDuration(o.travelMinutes)}, arrive ${formatClock(o.arriveAt)}`,
        fare: o.fareKobo ? formatNaira(o.fareKobo) : "Free",
        blocked: o.blocked,
      }));
  }, [travelling, state, workNode, scenario, world, today, nodeName]);

  const decision = g.phase === "decision" && state ? outageChoices(scenario, state) : null;
  const visitInfo = g.phase === "visit" && g.visit && state ? visitPreview(scenario, state, g.visit.outingId, g.visit.at) : null;
  const npcOf = (id: string | null | undefined) => WORLD.npcs.find((n) => n.id === id) ?? null;
  const energyTone = (state?.energy ?? 100) < p("exhaustionThreshold") ? "low" : (state?.energy ?? 100) < 40 ? "mid" : "high";
  const money = g.ride ? g.ride.next.moneyKobo : state?.moneyKobo ?? p("startingMoney");
  const energy = g.ride ? g.ride.next.energy : state?.energy ?? p("startingEnergy");
  const dayIndex = state ? Math.min(state.day, p("daysInWeek") - 1) : 0;
  const dayLabel = g.phase === "title" || g.phase === "intro" ? "Sunday" : DAY_NAMES[g.phase === "sleeping" || g.phase === "weekEnd" ? Math.max(0, (state?.day ?? 1) - 1) : dayIndex];
  const caption =
    g.phase === "morning" || g.phase === "offer" ? "Ireti Close, Ikorodu. Your move."
    : g.phase === "departure" ? "Choose when to leave"
    : g.phase === "travel" ? (g.ride ? `${g.ride.travel.leg.label} via ${g.ride.travel.leg.via}` : `At ${nodeName(state?.location ?? scenario.home)}`)
    : g.phase === "work" || g.phase === "decision" ? workplace?.label ?? ""
    : g.phase === "homeTime" ? "Work is done"
    : g.phase === "beach" ? `${workplace?.label ?? "The beach"}, Lekki`
    : atHome ? (streetGrid ? (clock !== null && clock < 17 * 60 ? "Free time at home" : "Evening at home") : genAt === "home" ? "Generator running at home" : "NEPA has taken light")
    : g.phase === "intro" ? "The night before" : "";

  const setPlaybackSpeed = (s: number) => {
    setSpeed(s);
    runtimeRef.current.speed = s;
    runtimeRef.current.paused = false;
    setPaused(false);
  };

  // Morning actions: every place you can work today, plus resting.
  // Evening: places on your street you can walk to.
  const outingActions = scenario.outings
    .filter((o) => o.id in OUTING_SPOT)
    .map((o) => ({
      label: `${OUTING_SPOT[o.id].icon} ${o.label}`,
      sub: o.action,
      onClick: () => {
        walkTo(OUTING_SPOT[o.id].stand, { kind: "spot", id: o.id as "church" | "mosque" | "buka" });
      },
    }));

  const dayOuts = scenario.workplaces.filter((w) => w.kind === "leisure").map((w) => w.id);
  const morningActions = occupation.workplaces.concat(dayOuts).map((id) => {
    const wp = findWorkplace(scenario, id) as Workplace;
    const npc = WORLD.npcs.find((n) => n.workplaceId === id);
    const go = () => {
      if (!wp.local) {
        // Across Lagos: plan the trip now; you head for the bus stop meanwhile.
        walkTo(npc?.talkSpot ?? BUS_STAND, null);
        setG((s) => ({ ...s, phase: "offer", offer: { workplaceId: id, npcId: npc?.id ?? null } }));
      } else if (npc) walkTo(npc.talkSpot, { kind: "npc", id: npc.id });
      else if (id === "tailorShop") walkTo(WORLD.places.shop.workSpot, { kind: "spot", id: "shop" });
      else setG((s) => ({ ...s, phase: "offer", offer: { workplaceId: id, npcId: null } }));
    };
    return { label: `${workplaceIcon(wp)} ${wp.kind === "leisure" ? `Day out at ${wp.label}` : wp.label}`, sub: wp.kind === "leisure" ? "Across Lagos, no work today" : wp.local ? `On your street${npc ? `, talk to ${npc.name}` : ""}` : `Across Lagos, ${npc ? `talk to ${npc.name}` : "from the bus stop"}`, onClick: go };
  });

  return (
    <div className="game">
      <div className="view-street" hidden={onMap}>
        <WebGLBoundary>
          <World3D
            runtimeRef={runtimeRef}
            active={!onMap}
            mode={streetMode}
            frozenClock={frozenClock}
            workSpot={workplace?.local ? LOCAL_SPOT[workplace.node] ?? null : null}
            grid={streetGrid}
            genAt={genAt}
            homeCutAt={homeCutAt}
            roamFrom={state?.phase === "evening" ? state.clock : 0}
            bedtimeAt={Math.min(p("latestBedtime"), Math.max(AUTO_BED, (state?.clock ?? 0) + 60))}
            hasBusLane={false}
            talkable={g.phase === "morning" || g.phase === "evening"}
            spots={spots}
            reducedMotion={reducedMotion}
            softShadows={finePointer}
            onArrive={onArrive}
            onStop={onStop}
          />
        </WebGLBoundary>
      </div>
      {onMap && (
        <div className="city">
          <CityMap scenario={scenario} legState={legState} at={mapAt} travel={g.ride?.travel ?? null} onTravelled={onTravelled} onPickLeg={pickLeg} focus={focus} reducedMotion={reducedMotion} />
        </div>
      )}

      {g.phase !== "title" && (
        <header className="hud">
          <div className="hud-clock">
            <span className="hud-time">
              {dayLabel} {clock !== null && g.phase !== "intro" ? formatClock(clock) : g.phase === "morning" || g.phase === "offer" || g.phase === "departure" ? "morning" : ""}
            </span>
            <span className="hud-caption">{caption}</span>
          </div>
          <div className="hud-right">
            <div className="hud-stat">
              <span className="hud-label">Money</span>
              <span className="hud-value">{formatNaira(money)}</span>
              <div className="bar" role="progressbar" aria-label={`Savings toward the ${formatNaira(goal)} goal`} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={money}>
                <div className="bar-fill gold" style={{ width: `${Math.min(100, (money / goal) * 100)}%` }} />
              </div>
              <span className="hud-sub">Goal {formatNaira(goal)}</span>
            </div>
            <div className="hud-stat">
              <span className="hud-label">Energy</span>
              <span className="hud-value">{energy}</span>
              <div className="bar" role="progressbar" aria-label="Energy" aria-valuemin={0} aria-valuemax={100} aria-valuenow={energy}>
                <div className={`bar-fill energy-${energyTone}`} style={{ width: `${energy}%` }} />
              </div>
              <span className="hud-sub">{energyTone === "low" ? "Too tired to work" : "Sleep restores it"}</span>
            </div>
          </div>
          <div className="popups" aria-live="polite">
            {popups.map((x) => (
              <span key={x.id} className={`popup ${x.tone}`}>{x.text}</span>
            ))}
          </div>
        </header>
      )}

      {g.phase !== "title" && g.phase !== "intro" && (
        <div className="world-badge">
          <span>{scenario.levers.map((l) => l.options.find((o) => o.id === world[l.id])?.label).join(" · ")}</span>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setG((s) => ({ ...s, help: true }))}>
            How to play
          </button>
        </div>
      )}

      {g.phase === "morning" && !g.dayCard && state && (
        <TodayPanel
          title={`${DAY_NAMES[state.day]} morning · ${occupation.label}`}
          hint={state.energy < p("exhaustionThreshold") ? "You are exhausted. Rest at home today." : `Where will you work today?${rainyToday ? " 🌧️ Rain is forecast: roads will be slower." : ""} Walk there with WASD or the arrow keys, or click.`}
          actions={[...morningActions, { label: "🛏️ Rest at home today", sub: "Sleep in and get your energy back", onClick: () => walkTo(BED_STAND, { kind: "spot", id: "bed" }) }]}
        />
      )}
      {(g.phase === "evening" || g.phase === "chat") && !g.homeCut && (
        <TodayPanel
          title={clock !== null && clock < 17 * 60 ? "Your free time" : "Your evening"}
          hint="Walk around, chat with neighbours, watch TV. The later you sleep, the less rest you get."
          actions={[
            { label: "📺 Watch TV with family", onClick: () => walkTo(SOFA_STAND, { kind: "spot", id: "sofa" }) },
            ...outingActions,
            { label: "🛏️ Go to bed", onClick: () => walkTo(BED_STAND, { kind: "spot", id: "bed" }), primary: true },
          ]}
        />
      )}
      {g.homeCut && (g.phase === "evening" || g.phase === "chat") && <HomeCutBanner fuelKobo={p("eveningGeneratorFuel")} onGenerator={() => walkTo(GEN_STAND, { kind: "spot", id: "generator" })} onManage={() => respondAtHome("manage")} />}

      {streetMode === "roam" && !onMap && (
        <div className="playback" role="group" aria-label="Time controls">
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            aria-pressed={paused}
            onClick={() => {
              const next = !runtimeRef.current.paused;
              runtimeRef.current.paused = next;
              setPaused(next);
            }}
          >
            {paused ? "▶ Play" : "⏸ Pause"}
          </button>
          {[1, 2, 4].map((s) => (
            <button key={s} type="button" className={`btn btn-ghost btn-sm${speed === s && !paused ? " active" : ""}`} aria-pressed={speed === s && !paused} onClick={() => setPlaybackSpeed(s)}>
              {s}x
            </button>
          ))}
        </div>
      )}

      {g.dayCard && (
        <div className="day-card" aria-live="polite">
          {g.dayCard}
        </div>
      )}
      {g.phase === "sleeping" && (
        <div className="sleep-fade" aria-live="polite">
          💤
        </div>
      )}
      {g.toast && !g.error && (
        <p className="toast" role="status">
          {g.toast}
        </p>
      )}

      {g.phase === "title" && <TitleScreen onPlay={() => setG((s) => ({ ...s, phase: "intro" }))} />}
      {g.phase === "intro" && (
        <IntroPanel
          scenario={scenario}
          occupationId={g.occupationId}
          world={g.world}
          onCareer={(occupationId) => setG((s) => ({ ...s, occupationId }))}
          onLever={(lever, option) => setG((s) => ({ ...s, world: { ...s.world, [lever]: option } }))}
          onStart={startMonday}
        />
      )}
      {g.phase === "offer" && g.offer && (
        <WorkplaceOffer
          scenario={scenario}
          world={world}
          workplace={g.offer.workplaceId ? findWorkplace(scenario, g.offer.workplaceId) ?? null : null}
          npc={npcOf(g.offer.npcId)}
          onAccept={acceptOffer}
          onClose={() => setG((s) => ({ ...s, phase: "morning", offer: null }))}
        />
      )}
      {g.phase === "chat" && g.chat && npcOf(g.chat.npcId) && <ChatBox npc={npcOf(g.chat.npcId)!} line={g.chat.line} onClose={() => setG((s) => ({ ...s, phase: s.live?.state.phase === "evening" ? "evening" : "morning", chat: null }))} />}

      {g.phase === "departure" && away && (
        <TimePanel
          title={`When do you leave for ${away.label}?`}
          hint={`Work starts at ${formatClock(p(away.shiftStart))}. Leaving earlier beats the traffic but costs you sleep.${rainyToday ? " 🌧️ Rain today: roads are slower." : ""} Estimates use the fastest route; you choose every ride.`}
          options={departOptions}
          onPick={departAt}
          onBack={() => setG((s) => ({ ...s, phase: "morning", offer: null }))}
        />
      )}
      {g.phase === "travel" && !g.ride && state && (
        <RidePanel
          title={state.phase === "to_work" ? `${formatClock(state.clock)} at ${nodeName(state.location)}` : `${formatClock(state.clock)}, heading home`}
          hint={state.phase === "to_work" ? `Going to ${workplace?.label}. Pick your next ride, here or on the glowing lines on the map.` : "Going home to Ireti Close. Pick your next ride, here or on the map."}
          options={rides}
          onPick={pickLeg}
        />
      )}
      {g.phase === "beach" && workplace && (
        <TimePanel title={`🏖️ ${workplace.label}`} hint={`${workplace.description} When do you head home?`} options={beachOptions} onPick={departAt} />
      )}
      {g.phase === "visit" && g.visit && visitInfo && (
        <OutingOffer outing={visitInfo.outing} startAt={visitInfo.startAt} endAt={visitInfo.endAt} moneyKobo={visitInfo.moneyKobo} energy={visitInfo.energy} blocked={visitInfo.blocked} now={g.visit.at} onGo={goInside} onClose={() => setG((s) => ({ ...s, phase: "evening", visit: null }))} />
      )}
      {g.phase === "visited" && g.visited && findOuting(scenario, g.visited.outingId) && (
        <OutingResult outing={findOuting(scenario, g.visited.outingId)!} startAt={g.visited.startAt} endAt={g.visited.endAt} lines={g.visited.lines} onClose={() => setG((s) => ({ ...s, phase: "evening", visited: null }))} />
      )}
      {g.phase === "homeTime" && workplace && <TimePanel title="Work is done. When do you head home?" hint="Leave now, or stay a while and see if the traffic changes. Every minute on the road comes out of your evening at home." options={homeOptions} onPick={departAt} />}

      {(g.phase === "work" || g.phase === "decision") && g.work && <WorkGame kind={g.work.kind} tasks={g.work.tasks} done={g.work.done} lost={g.work.lost} powerOut={g.phase === "decision"} onSolve={solveTask} />}
      {decision && state?.pendingOutage && <OutageDecision minutes={state.pendingOutage.minutes} place={workplace?.label ?? "work"} choices={decision} onChoose={respondAtWork} />}

      {g.phase === "weekEnd" && live && (
        <WeekSummary
          scenario={scenario}
          start={live.weekStart}
          end={live.state}
          effects={live.effects}
          chart={<WhatIfChart scenario={scenario} world={world} workplaceIds={occupation.workplaces} />}
          onPlayAgain={playAgain}
          onMaths={() => setG((s) => ({ ...s, maths: true }))}
        />
      )}
      {g.help && <HelpPanel onClose={() => setG((s) => ({ ...s, help: false }))} />}
      {g.maths && live && <MathsPanel scenario={scenario} end={live.state} effects={live.effects} onClose={() => setG((s) => ({ ...s, maths: false }))} />}
      {g.error && (
        <p role="alert" className="game-error">
          {g.error}
        </p>
      )}
    </div>
  );
}

/** Friday's "what if": the same trip to work under today's Lagos, with the bridge, and with frequent ferries. */
function WhatIfChart({ scenario, world, workplaceIds }: { scenario: LifeScenario; world: World; workplaceIds: string[] }) {
  const away = workplaceIds.map((id) => scenario.workplaces.find((w) => w.id === id)).find((w) => w && !w.local);
  const worlds = useMemo(() => {
    const base = { ...world, fourthMainland: "notBuilt", ferry: "today" };
    return [
      { label: "Lagos today", world: base },
      { label: "Fourth Mainland Bridge", world: { ...base, fourthMainland: "open" } },
      { label: "Frequent ferries", world: { ...base, ferry: "frequent" } },
    ];
  }, [world]);
  if (!away) return <p className="sheet-note">Your work was on your street, so the commute never touched you. Try an office or market career to see what a bridge or better ferries would change.</p>;
  return (
    <>
      <h3 className="sheet-sub">What if Lagos were different? Your trip to {away.label}</h3>
      <CommuteChart scenario={scenario} workplace={away.node} worlds={worlds} />
    </>
  );
}
