import type { Leg as CommuteLeg, LifeScenario as CommuteScenario, Mode } from "@/domain/life";
import routes from "@/scenarios/ikorodu-life/routes.json";

type LngLat = [number, number];

/** Map colours per mode, chosen to read on the dark night map. */
export const MODE_STYLE: Record<Mode, { color: string; icon: string; name: string }> = {
  walk: { color: "#c7c9d1", icon: "🚶", name: "Walk" },
  keke: { color: "#7ed957", icon: "🛺", name: "Keke" },
  okada: { color: "#ff9f43", icon: "🏍️", name: "Okada" },
  danfo: { color: "#f2c230", icon: "🚐", name: "Danfo" },
  brt: { color: "#4f8ff7", icon: "🚌", name: "BRT" },
  ferry: { color: "#2dd4e8", icon: "⛴️", name: "Ferry" },
  bus: { color: "#e8e3d6", icon: "🚌", name: "Bus" },
};

/** Coordinates of a leg, oriented from `from` towards the other end. */
export function legCoords(leg: CommuteLeg, from: string): LngLat[] {
  const fetched = routes.legs as unknown as Record<string, { coordinates: LngLat[] }>;
  const raw: LngLat[] = "route" in leg.geometry ? (fetched[leg.geometry.route]?.coordinates ?? []) : (leg.geometry.path as LngLat[]);
  return from === leg.from ? raw : [...raw].reverse();
}

/** Total length in kilometres (haversine), for animation pacing. */
export function lengthKm(coords: LngLat[]): number {
  let km = 0;
  for (let i = 1; i < coords.length; i++) {
    const [lon1, lat1] = coords[i - 1];
    const [lon2, lat2] = coords[i];
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
    km += 12742 * Math.asin(Math.sqrt(a));
  }
  return km;
}

/** The point a fraction `t` (0..1) of the way along a polyline. */
export function pointAlong(coords: LngLat[], t: number): LngLat {
  if (coords.length < 2) return coords[0] ?? [0, 0];
  const seg: number[] = [];
  let total = 0;
  for (let i = 1; i < coords.length; i++) {
    const d = Math.hypot(coords[i][0] - coords[i - 1][0], coords[i][1] - coords[i - 1][1]);
    seg.push(d);
    total += d;
  }
  let target = Math.min(1, Math.max(0, t)) * total;
  for (let i = 0; i < seg.length; i++) {
    if (target <= seg[i] || i === seg.length - 1) {
      const f = seg[i] === 0 ? 0 : Math.min(1, target / seg[i]);
      return [coords[i][0] + (coords[i + 1][0] - coords[i][0]) * f, coords[i][1] + (coords[i + 1][1] - coords[i][1]) * f];
    }
    target -= seg[i];
  }
  return coords[coords.length - 1];
}

export type LegFeatureState = "idle" | "option" | "travelled" | "hidden" | "proposed";

/** GeoJSON of every leg with a display state, for the route layer. */
export function legsGeoJSON(s: CommuteScenario, state: (leg: CommuteLeg) => LegFeatureState) {
  return {
    type: "FeatureCollection" as const,
    features: s.legs
      .map((leg) => ({ leg, st: state(leg) }))
      .filter(({ st }) => st !== "hidden")
      .map(({ leg, st }) => ({
        type: "Feature" as const,
        id: leg.id,
        properties: { id: leg.id, mode: leg.mode, color: MODE_STYLE[leg.mode].color, state: st, hypothetical: leg.hypothetical },
        geometry: { type: "LineString" as const, coordinates: legCoords(leg, leg.from) },
      })),
  };
}

export const OSM_ATTRIBUTION = "Routes © OpenStreetMap contributors (ODbL) via OSRM";
