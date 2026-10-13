import { mulberry32 } from "../shared/random";
import type { ResolvedParameter } from "../shared/params";
import type { Leg, LifeScenario } from "./model";

export type World = Record<string, string>;
export type Direction = "toWork" | "toHome";

export function defaultWorld(s: LifeScenario): World {
  return Object.fromEntries(s.levers.map((l) => [l.id, l.options[0].id]));
}

export function isValidWorld(s: LifeScenario, world: World): boolean {
  return Object.keys(world).length === s.levers.length && s.levers.every((l) => l.options.some((o) => o.id === world[l.id]));
}

/** Base parameters with lever overrides applied. Only lever-changed values "vary by system". */
export function resolveParams(s: LifeScenario, world: World): Map<string, ResolvedParameter> {
  const base = new Map(s.parameters.map((p) => [p.id, p]));
  const varies = new Set<string>();
  for (const l of s.levers) for (const o of l.options) for (const [k, v] of Object.entries(o.overrides)) if (v.value !== base.get(k)?.value) varies.add(k);
  const out = new Map<string, ResolvedParameter>();
  for (const p of s.parameters) out.set(p.id, { ...p, variesBySystem: varies.has(p.id) });
  for (const l of s.levers) {
    const o = l.options.find((x) => x.id === world[l.id]);
    for (const [k, v] of Object.entries(o?.overrides ?? {})) {
      const p = out.get(k);
      if (p) out.set(k, { ...p, ...v });
    }
  }
  return out;
}

export function param(params: Map<string, ResolvedParameter>, id: string): ResolvedParameter {
  const p = params.get(id);
  if (!p) throw new Error(`Parameter "${id}" missing after validation.`);
  return p;
}

/** City-wide road traffic multiplier (percent) at a clock time; 100 is free flow. */
export function congestionAt(s: LifeScenario, clock: number): number {
  const t = ((clock % 1440) + 1440) % 1440;
  const pts = s.congestion.points;
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [a, va] = pts[i - 1];
      const [b, vb] = pts[i];
      return Math.round(va + ((vb - va) * (t - a)) / (b - a));
    }
  }
  return pts[pts.length - 1][1];
}

/** Seeded daily luck. The same seed gives the same weather and power cuts in every world. */
export function dayLuck(seed: number, day: number) {
  const next = mulberry32((seed ^ Math.imul(day + 101, 0x85ebca6b)) >>> 0);
  return { rain: Math.floor(next() * 100), workCut: Math.floor(next() * 100), workCutLength: next(), homeCut: Math.floor(next() * 100), homeCutLength: next() };
}

/** Power cut length in whole hours between min and max. */
export function cutMinutes(length: number, min: number, max: number): number {
  const steps = Math.floor((max - min) / 60);
  return min + Math.min(steps, Math.floor(length * (steps + 1))) * 60;
}

export function legAvailable(world: World, leg: Leg): boolean {
  return !leg.requires || world[leg.requires.lever] === leg.requires.option;
}

export function departuresFor(s: LifeScenario, world: World, leg: Leg, direction: Direction): number[] | null {
  for (const l of s.levers) {
    const custom = l.options.find((x) => x.id === world[l.id])?.departures[leg.id];
    if (custom) return custom[direction];
  }
  return leg.departures ? leg.departures[direction] : null;
}

export type LegTiming = { waitMinutes: number; travelMinutes: number; startTravelAt: number; arriveAt: number; congestion: number; blocked: string | null };

/** How long a leg takes if you start it at `clock`. Deterministic. */
export function legTiming(s: LifeScenario, world: World, leg: Leg, clock: number, direction: Direction, rainy: boolean): LegTiming {
  const params = resolveParams(s, world);
  const v = (id: string | undefined) => (id === undefined ? 0 : param(params, id).value);
  let wait = 0;
  const timetable = departuresFor(s, world, leg, direction);
  if (timetable) {
    const next = timetable.filter((t) => t >= clock).sort((a, b) => a - b)[0];
    if (next === undefined) return { waitMinutes: 0, travelMinutes: 0, startTravelAt: clock, arriveAt: clock, congestion: 100, blocked: `No more ${leg.label.toLowerCase()} services ${direction === "toWork" ? "this morning" : "this evening"}.` };
    wait = next - clock;
  } else if (leg.baseWait) {
    wait = Math.round((v(leg.baseWait) * congestionAt(s, clock)) / 100);
  }
  const start = clock + wait;
  const congestion = congestionAt(s, start);
  const factor = 1 + (v(leg.sensitivity) / 100) * (congestion / 100 - 1);
  const rain = leg.road && rainy ? 1 + v("rainSlowdown") / 100 : 1;
  const travel = Math.max(1, Math.round(v(leg.freeMinutes) * factor * rain));
  return { waitMinutes: wait, travelMinutes: travel, startTravelAt: start, arriveAt: start + travel, congestion, blocked: null };
}

/** Legs touching a node (legs work in both directions). */
export function legsFrom(s: LifeScenario, world: World, node: string): { leg: Leg; to: string }[] {
  return s.legs.filter((l) => legAvailable(world, l) && (l.from === node || l.to === node)).map((l) => ({ leg: l, to: l.from === node ? l.to : l.from }));
}

/**
 * Earliest arrival between two places when leaving at `departAt`: time-dependent shortest path.
 * Used for departure-time estimates and the "what if" chart.
 */
export function fastestTrip(s: LifeScenario, world: World, origin: string, target: string, departAt: number, direction: Direction, rainy = false, exclude: (leg: Leg) => boolean = () => false) {
  const best = new Map<string, number>([[origin, departAt]]);
  const prev = new Map<string, { node: string; legId: string }>();
  const open = new Set([origin]);
  const done = new Set<string>();
  while (open.size) {
    let u = "";
    for (const n of open) if (!u || (best.get(n) ?? Infinity) < (best.get(u) ?? Infinity)) u = n;
    open.delete(u);
    if (done.has(u)) continue;
    done.add(u);
    if (u === target) break;
    for (const { leg, to } of legsFrom(s, world, u)) {
      if (exclude(leg) || done.has(to)) continue;
      const t = legTiming(s, world, leg, best.get(u) as number, direction, rainy);
      if (t.blocked) continue;
      if (t.arriveAt < (best.get(to) ?? Infinity)) {
        best.set(to, t.arriveAt);
        prev.set(to, { node: u, legId: leg.id });
        open.add(to);
      }
    }
  }
  const arrive = best.get(target);
  if (arrive === undefined) return null;
  const legs: string[] = [];
  for (let n = target; n !== origin; ) {
    const step = prev.get(n);
    if (!step) break;
    legs.unshift(step.legId);
    n = step.node;
  }
  return { arriveAt: arrive, minutes: arrive - departAt, legs };
}
