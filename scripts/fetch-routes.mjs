// One-off: fetch road geometry for the Lagos commute legs from the public OSRM demo server
// (OpenStreetMap data, ODbL). Output is committed; re-run only when legs change.
// Usage: node scripts/fetch-routes.mjs
import { writeFileSync } from "node:fs";

// Waypoints are [lng, lat]. Keep them few and on major roads: OSRM snaps each to the nearest
// road, and a side street forces a detour. `bearings` pins the direction on dual carriageways.
const ROAD_LEGS = {
  "home-garage": { points: [[3.5101, 6.6203], [3.5069, 6.6176]] },
  "home-jetty": { points: [[3.5101, 6.6203], [3.4890, 6.6025]] },
  "garage-mile12": { points: [[3.5069, 6.6176], [3.4000, 6.6059]] },
  // Ikorodu Road > Third Axial Road > Third Mainland Bridge > Lagos Island
  "mile12-cms-3mb": { points: [[3.4000, 6.6059], [3.4022, 6.5015], [3.3895, 6.4525]], bearings: ";190,45;" },
  // The BRT corridor: Ikorodu Road > Western Avenue > Eko Bridge > Lagos Island
  "garage-cms-brt": { points: [[3.5069, 6.6176], [3.3895, 6.4525]] },
  "cms-vi": { points: [[3.3895, 6.4525], [3.4200, 6.4300]] },
  "falomo-vi": { points: [[3.4300, 6.4445], [3.4200, 6.4300]] },
  "garage-itamaga": { points: [[3.5069, 6.6176], [3.5430, 6.6400]] },
  // From the bridge's southern landfall at Ajah, along the Lekki-Epe Expressway to Victoria Island
  "ajah-vi": { points: [[3.5560, 6.4700], [3.4200, 6.4300]] },
  // Lekki Phase 1 (Admiralty Way) as the second workplace
  "ajah-lekki": { points: [[3.5560, 6.4700], [3.4700, 6.4440]] },
  "cms-lekki": { points: [[3.3895, 6.4525], [3.4700, 6.4440]] },
  "falomo-lekki": { points: [[3.4300, 6.4445], [3.4700, 6.4440]] },
  // Computer Village, Ikeja (phone repair hub), via Ikorodu Road from Mile 12
  "mile12-ikeja": { points: [[3.4000, 6.6059], [3.3421, 6.5979]] },
};

async function route({ points, bearings }) {
  const coords = points.map(([lng, lat]) => `${lng},${lat}`).join(";");
  const b = bearings ? `&bearings=${encodeURIComponent(bearings)}` : "";
  const url = `https://router.project-osrm.org/route/v1/driving/${coords}?overview=full&geometries=geojson${b}`;
  const res = await fetch(url, { headers: { "User-Agent": "a-new-nigeria-prototype/0.1 (one-off geometry fetch)" } });
  if (!res.ok) throw new Error(`${res.status} for ${url}`);
  const json = await res.json();
  const r = json.routes?.[0];
  if (!r) throw new Error(`no route for ${url}`);
  return {
    coordinates: r.geometry.coordinates.map(([x, y]) => [Math.round(x * 1e5) / 1e5, Math.round(y * 1e5) / 1e5]),
    distanceKm: Math.round(r.distance / 100) / 10,
    osrmMinutes: Math.round(r.duration / 60),
  };
}

const out = {
  source: "OSRM demo server (router.project-osrm.org), routing over OpenStreetMap data",
  licence: "Route geometry derived from OpenStreetMap data, (c) OpenStreetMap contributors, ODbL 1.0",
  fetched: new Date().toISOString().slice(0, 10),
  legs: {},
};
for (const [id, leg] of Object.entries(ROAD_LEGS)) {
  out.legs[id] = await route(leg);
  console.log(id, out.legs[id].distanceKm, "km", out.legs[id].coordinates.length, "points");
  await new Promise((r) => setTimeout(r, 1100)); // respect the demo server's 1 request/second
}
writeFileSync(new URL("../src/scenarios/ikorodu-life/routes.json", import.meta.url), JSON.stringify(out));
console.log("written");
