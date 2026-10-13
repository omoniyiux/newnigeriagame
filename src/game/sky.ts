// Light by hour of day: a bright, warm daytime and a soft blue night.

type Rgb = [number, number, number];
const hex = (h: string): Rgb => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const toHex = (c: Rgb) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("")}`;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const KEYS: { h: number; sun: string; sunI: number; amb: string; ambI: number; night: number }[] = [
  { h: 0, sun: "#7d8cc9", sunI: 0.25, amb: "#5a6aa8", ambI: 0.55, night: 1 },
  { h: 5.5, sun: "#8a86b8", sunI: 0.3, amb: "#6a72a8", ambI: 0.6, night: 1 },
  { h: 6.6, sun: "#ffb27a", sunI: 1.6, amb: "#ffd9b8", ambI: 0.9, night: 0.35 },
  { h: 8.5, sun: "#fff4dc", sunI: 2.6, amb: "#f2f6ff", ambI: 1.15, night: 0 },
  { h: 15.5, sun: "#fff6e2", sunI: 2.7, amb: "#f2f6ff", ambI: 1.15, night: 0 },
  { h: 17.6, sun: "#ffbf7a", sunI: 2.1, amb: "#ffe1c4", ambI: 1.0, night: 0.05 },
  { h: 18.8, sun: "#ff8f5c", sunI: 1.1, amb: "#e8a6a0", ambI: 0.75, night: 0.55 },
  { h: 19.8, sun: "#9a8ad6", sunI: 0.45, amb: "#6f6aa8", ambI: 0.6, night: 1 },
  { h: 24, sun: "#7d8cc9", sunI: 0.25, amb: "#5a6aa8", ambI: 0.55, night: 1 },
];

export function skyAt(hour: number) {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = (h - a.h) / (b.h - a.h);
  const mix = (x: string, y: string) => toHex(hex(x).map((v, k) => lerp(v, hex(y)[k], t)) as Rgb);
  // Sun arcs from east (+x) at 06:00 to west at 18:00, dipping below the horizon at night.
  const angle = ((h - 6) / 12) * Math.PI;
  return {
    sun: mix(a.sun, b.sun),
    sunIntensity: lerp(a.sunI, b.sunI, t),
    ambient: mix(a.amb, b.amb),
    ambientIntensity: lerp(a.ambI, b.ambI, t),
    night: lerp(a.night, b.night, t),
    /** Direction for the sky shader (may point below the horizon at night). */
    skyDirection: [Math.cos(angle), Math.sin(angle), 0.35] as [number, number, number],
    /** Position for the shadow-casting light: always above the ground. */
    lightOffset: [Math.cos(angle) * 40, Math.max(10, Math.sin(angle) * 45), 22] as [number, number, number],
  };
}
