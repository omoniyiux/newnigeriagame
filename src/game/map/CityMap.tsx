"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { Map as MLMap, Marker, NavigationControl, setWorkerUrl, type GeoJSONSource } from "maplibre-gl";
import { memo, useEffect, useRef } from "react";
import type { Leg as CommuteLeg, LifeScenario as CommuteScenario } from "@/domain/life";
import { legCoords, legsGeoJSON, lengthKm, MODE_STYLE, OSM_ATTRIBUTION, pointAlong, type LegFeatureState } from "./geo";

// The worker is copied to /public by scripts/copy-map-worker.mjs (predev, prebuild).
setWorkerUrl("/vendor/maplibre-gl-worker.mjs");

/** Real Lagos from OpenStreetMap via OpenFreeMap: free, no key, attribution shown on the map. */
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";

export type Travel = { leg: CommuteLeg; from: string; id: number };

type Props = {
  scenario: CommuteScenario;
  /** Display state of each leg (options to pick, travelled today, hidden when not in this world). */
  legState: (leg: CommuteLeg) => LegFeatureState;
  /** Where your token stands when not moving. */
  at: string;
  /** Set to animate a journey along a leg; `onTravelled` fires at the end. */
  travel: Travel | null;
  onTravelled: (id: number) => void;
  onPickLeg: (legId: string) => void;
  focus: [number, number] | null;
  reducedMotion: boolean;
};

/** Recolour the light "liberty" style into a Lagos-at-night look: dark land, glowing roads, lit buildings. */
function nightTheme(map: MLMap) {
  for (const layer of map.getStyle().layers ?? []) {
    const id = layer.id;
    try {
      if (layer.type === "background") map.setPaintProperty(id, "background-color", "#0d1220");
      else if (layer.type === "fill" && /water/.test(id)) map.setPaintProperty(id, "fill-color", "#0b2a45");
      else if (layer.type === "fill" && /park|wood|grass|landcover/.test(id)) map.setPaintProperty(id, "fill-color", "#13241c");
      else if (layer.type === "fill" && /landuse|residential|building/.test(id)) map.setPaintProperty(id, "fill-color", "#161c2c");
      else if (layer.type === "fill") map.setPaintProperty(id, "fill-color", "#121829");
      else if (layer.type === "fill-extrusion") {
        map.setPaintProperty(id, "fill-extrusion-color", ["interpolate", ["linear"], ["coalesce", ["get", "render_height"], 0], 0, "#2a3048", 30, "#3b4566", 80, "#56628f"]);
        map.setPaintProperty(id, "fill-extrusion-opacity", 0.92);
      } else if (layer.type === "line" && /waterway/.test(id)) map.setPaintProperty(id, "line-color", "#0f3556");
      else if (layer.type === "line" && /motorway|trunk|primary/.test(id)) map.setPaintProperty(id, "line-color", "#e6a04a");
      else if (layer.type === "line" && /secondary|tertiary/.test(id)) map.setPaintProperty(id, "line-color", "#9a7a4c");
      else if (layer.type === "line" && /road|street|minor|service|path|track/.test(id)) map.setPaintProperty(id, "line-color", "#3a3f52");
      else if (layer.type === "line" && /boundary/.test(id)) map.setPaintProperty(id, "line-color", "#3d4460");
      else if (layer.type === "symbol") {
        map.setPaintProperty(id, "text-color", /water/.test(id) ? "#6fb6e8" : "#c9cfe2");
        map.setPaintProperty(id, "text-halo-color", "#0d1220");
      }
    } catch {
      // Some layers lack a property (for example icon-only symbols); leave those as they are.
    }
  }
}

/** Keep the map's subject clear of the panel: left panel on wide screens, bottom sheet on phones. */
function panelPadding() {
  if (typeof window === "undefined") return { top: 120, bottom: 40, left: 40, right: 40 };
  return window.innerWidth < 760 ? { top: 150, bottom: Math.round(window.innerHeight * 0.52), left: 20, right: 20 } : { top: 120, bottom: 40, left: 470, right: 40 };
}

function nodeIcon(kind: string) {
  return kind === "home" ? "🏠" : kind === "work" ? "🏢" : kind === "leisure" ? "🏖️" : kind === "jetty" ? "⛴️" : kind === "terminal" ? "🚏" : "📍";
}

export const CityMap = memo(function CityMap({ scenario, legState, at, travel, onTravelled, onPickLeg, focus, reducedMotion }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const readyRef = useRef(false);
  const tokenRef = useRef<Marker | null>(null);
  const legStateRef = useRef(legState);
  const pickRef = useRef(onPickLeg);
  const doneRef = useRef(onTravelled);

  useEffect(() => {
    legStateRef.current = legState;
    pickRef.current = onPickLeg;
    doneRef.current = onTravelled;
  });

  // Create the map once.
  useEffect(() => {
    if (!box.current) return;
    const map = new MLMap({
      container: box.current,
      style: STYLE_URL,
      center: [3.462, 6.535],
      zoom: 10.4,
      pitch: 52,
      bearing: -18,
      maxBounds: [
        [3.2, 6.35],
        [3.75, 6.75],
      ],
      attributionControl: { compact: true, customAttribution: OSM_ATTRIBUTION },
    });
    mapRef.current = map;
    map.addControl(new NavigationControl({ visualizePitch: true }), "bottom-right");

    map.on("load", () => {
      nightTheme(map);
      map.addSource("legs", { type: "geojson", data: legsGeoJSON(scenario, legStateRef.current) });
      // Proposed (hypothetical) links: dashed, dim, under everything else.
      map.addLayer({ id: "legs-proposed", type: "line", source: "legs", filter: ["==", ["get", "state"], "proposed"], paint: { "line-color": "#f2c230", "line-width": 3, "line-opacity": 0.55, "line-dasharray": [2, 2] } });
      map.addLayer({ id: "legs-idle", type: "line", source: "legs", filter: ["==", ["get", "state"], "idle"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": 3, "line-opacity": 0.6 } });
      map.addLayer({ id: "legs-travelled", type: "line", source: "legs", filter: ["==", ["get", "state"], "travelled"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": "#ffffff", "line-width": 4, "line-opacity": 0.85 } });
      map.addLayer({ id: "legs-option-glow", type: "line", source: "legs", filter: ["==", ["get", "state"], "option"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": 14, "line-opacity": 0.25, "line-blur": 6 } });
      map.addLayer({ id: "legs-option", type: "line", source: "legs", filter: ["==", ["get", "state"], "option"], layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": ["get", "color"], "line-width": 5, "line-opacity": 1 } });
      map.on("click", "legs-option-glow", (e: { features?: { properties?: Record<string, unknown> }[] }) => {
        const id = e.features?.[0]?.properties?.id;
        if (typeof id === "string") pickRef.current(id);
      });
      map.on("mouseenter", "legs-option-glow", () => (map.getCanvas().style.cursor = "pointer"));
      map.on("mouseleave", "legs-option-glow", () => (map.getCanvas().style.cursor = ""));

      // Places on your own street are played in 3D, not on the city map.
      for (const n of scenario.nodes.filter((x) => x.kind !== "local")) {
        const el = document.createElement("div");
        el.className = `map-node kind-${n.kind}`;
        el.innerHTML = `<span class="map-node-icon">${nodeIcon(n.kind)}</span><span class="map-node-name">${n.name}</span>`;
        new Marker({ element: el, anchor: "bottom" }).setLngLat(n.lngLat).addTo(map);
      }
      const tok = document.createElement("div");
      tok.className = "map-token";
      tok.textContent = "🧍🏾";
      tokenRef.current = new Marker({ element: tok, anchor: "center" }).setLngLat(scenario.nodes.find((n) => n.id === at)?.lngLat ?? [3.5, 6.6]).addTo(map);
      // Frame the whole commute: Ikorodu down to the Island and Lekki.
      const lons = scenario.nodes.map((n) => n.lngLat[0]);
      const lats = scenario.nodes.map((n) => n.lngLat[1]);
      map.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]], { padding: panelPadding(), pitch: 45, bearing: -15, duration: 0 });
      readyRef.current = true;
    });
    return () => {
      readyRef.current = false;
      map.remove();
      mapRef.current = null;
    };
    // The map is created once; later prop changes are applied by the effects below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-style legs whenever the state function changes.
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !readyRef.current) return;
    (map.getSource("legs") as GeoJSONSource | undefined)?.setData(legsGeoJSON(scenario, legState));
  }, [legState, scenario]);

  // Park the token where you are when not travelling.
  useEffect(() => {
    if (travel) return;
    const ll = scenario.nodes.find((n) => n.id === at)?.lngLat;
    if (ll && tokenRef.current) tokenRef.current.setLngLat(ll);
  }, [at, travel, scenario]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !focus) return;
    // Close in on the stop so the 3D buildings around it show.
    map.easeTo({ center: focus, zoom: 14.2, pitch: 60, padding: panelPadding(), duration: reducedMotion ? 0 : 1100 });
  }, [focus, reducedMotion]);

  // Animate a journey: a quick ride along the real road (about a second per 10 km, capped).
  useEffect(() => {
    if (!travel) return;
    const coords = legCoords(travel.leg, travel.from);
    const ms = reducedMotion ? 0 : Math.min(2600, 500 + lengthKm(coords) * 90);
    const tok = tokenRef.current;
    if (tok) tok.getElement().textContent = MODE_STYLE[travel.leg.mode].icon;
    const map = mapRef.current;
    if (map && !reducedMotion) map.easeTo({ zoom: 12.6, pitch: 55, padding: panelPadding(), duration: 500 });
    const startT = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = ms === 0 ? 1 : Math.min(1, (now - startT) / ms);
      const p = pointAlong(coords, t);
      tok?.setLngLat(p);
      if (map && t < 1 && !reducedMotion && !map.isZooming()) map.setCenter([map.getCenter().lng + (p[0] - map.getCenter().lng) * 0.15, map.getCenter().lat + (p[1] - map.getCenter().lat) * 0.15]);
      if (t < 1) raf = requestAnimationFrame(tick);
      else {
        if (tok) tok.getElement().textContent = "🧍🏾";
        doneRef.current(travel.id);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [travel, reducedMotion]);

  return <div ref={box} className="city-map" role="application" aria-label="Map of Lagos with your commute routes" />;
});
