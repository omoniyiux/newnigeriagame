"use client";

import { useMemo, useState } from "react";
import { fastestTrip, type LifeScenario as CommuteScenario, type World as CommuteWorld } from "@/domain/life";

/**
 * Door-to-door time against departure time, one line per world. Palette validated with the
 * dataviz validator on the game's dark surface (#14161b): all checks pass.
 */
const SERIES_COLORS = ["#3987e5", "#d95926", "#199e70"];

const fmt = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
const dur = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`);

export function CommuteChart({ scenario, workplace, worlds }: { scenario: CommuteScenario; workplace: string; worlds: { label: string; world: CommuteWorld }[] }) {
  const departs = useMemo(() => Array.from({ length: 13 }, (_, i) => 270 + i * 15), []); // 4:30 to 7:30
  const series = useMemo(
    () => worlds.map((w) => ({ ...w, points: departs.map((d) => ({ d, trip: fastestTrip(scenario, w.world, scenario.home, workplace, d, "toWork") })) })),
    [worlds, departs, scenario, workplace],
  );
  const [hover, setHover] = useState<number | null>(null);
  const W = 560;
  const Hh = 240;
  const pad = { l: 46, r: 16, t: 14, b: 30 };
  const max = Math.max(60, ...series.flatMap((s) => s.points.map((p) => p.trip?.minutes ?? 0)));
  const yMax = Math.ceil(max / 60) * 60;
  const x = (d: number) => pad.l + ((d - departs[0]) / (departs[departs.length - 1] - departs[0])) * (W - pad.l - pad.r);
  const y = (m: number) => pad.t + (1 - m / yMax) * (Hh - pad.t - pad.b);

  return (
    <figure className="chart">
      <figcaption className="chart-title">Door to door: how long the trip takes, by the time you leave home</figcaption>
      <div className="chart-legend" aria-hidden>
        {series.map((s, i) => (
          <span key={s.label} className="legend-item">
            <span className="legend-swatch" style={{ background: SERIES_COLORS[i] }} />
            {s.label}
          </span>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${Hh}`} className="chart-svg" role="img" aria-label="Line chart of travel time by departure time for each world" onMouseLeave={() => setHover(null)}>
        {Array.from({ length: yMax / 60 + 1 }, (_, i) => i * 60).map((m) => (
          <g key={m}>
            <line x1={pad.l} x2={W - pad.r} y1={y(m)} y2={y(m)} className="grid" />
            <text x={pad.l - 6} y={y(m) + 4} className="axis" textAnchor="end">{m / 60} h</text>
          </g>
        ))}
        {departs.filter((_, i) => i % 2 === 0).map((d) => (
          <text key={d} x={x(d)} y={Hh - 8} className="axis" textAnchor="middle">{fmt(d)}</text>
        ))}
        {series.map((s, i) => (
          <polyline key={s.label} fill="none" stroke={SERIES_COLORS[i]} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" points={s.points.filter((p) => p.trip).map((p) => `${x(p.d)},${y(p.trip!.minutes)}`).join(" ")} />
        ))}
        {series.map((s, i) => {
          const last = [...s.points].reverse().find((p) => p.trip);
          return last ? <circle key={s.label} cx={x(last.d)} cy={y(last.trip!.minutes)} r={4} fill={SERIES_COLORS[i]} stroke="#14161b" strokeWidth={2} /> : null;
        })}
        {hover !== null && <line x1={x(departs[hover])} x2={x(departs[hover])} y1={pad.t} y2={Hh - pad.b} className="crosshair" />}
        {departs.map((d, i) => (
          <rect key={d} x={x(d) - (W - pad.l - pad.r) / departs.length / 2} y={pad.t} width={(W - pad.l - pad.r) / departs.length} height={Hh - pad.t - pad.b} fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
      </svg>
      {hover !== null && (
        <div className="chart-tip">
          <strong>Leave at {fmt(departs[hover])}</strong>
          {series.map((s, i) => (
            <span key={s.label}>
              <span className="legend-swatch" style={{ background: SERIES_COLORS[i] }} /> {s.label}: {s.points[hover].trip ? dur(s.points[hover].trip!.minutes) : "no route"}
            </span>
          ))}
        </div>
      )}
      <details className="chart-table">
        <summary>Show as a table</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">Leave at</th>
              {series.map((s) => (
                <th key={s.label} scope="col">{s.label}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {departs.map((d, i) => (
              <tr key={d}>
                <th scope="row">{fmt(d)}</th>
                {series.map((s) => (
                  <td key={s.label}>{s.points[i].trip ? dur(s.points[i].trip!.minutes) : "none"}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  );
}
