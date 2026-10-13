"use client";

import type { ReactNode } from "react";
import {
  formatClock,
  formatDuration,
  formatNaira,
  formatParameterValue,
  formatSignedNaira,
  param,
  resolveParams,
  type LifeEffect,
  type LifeScenario,
  type LifeState,
  type Outing,
  type Workplace,
  type World,
} from "@/domain/life";
import type { Npc } from "@/scenarios/ikorodu-life/street";
import { ProvenanceTag } from "@/ui/ProvenanceTag";

export const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

/** Replace {parameterId} tokens with the labelled value for this world. */
export function fillLine(scenario: LifeScenario, world: World, line: string): string {
  const params = resolveParams(scenario, world);
  return line.replace(/\{(\w+)\}/g, (m, id: string) => {
    const p = params.get(id);
    return p ? formatNaira(p.value) : m;
  });
}

// ---------------------------------------------------------------------------
// Start

export function TitleScreen({ onPlay }: { onPlay: () => void }) {
  return (
    <div className="title-screen">
      <div className="title-inner">
        <p className="title-kicker">A civic life sim</p>
        <h1 className="title">A New Nigeria</h1>
        <p className="title-tag">One week in Ikorodu. Same you, different Lagos.</p>
        <p className="title-copy">
          Live with your family on a street in Ikorodu. Each morning choose where to work: on your street or across real Lagos.
          Get there, do the job, deal with NEPA, come home, sleep. On Friday, see how a bridge, better ferries or steady power would
          change your week.
        </p>
        <button type="button" className="btn btn-primary btn-lg" onClick={onPlay} autoFocus>
          Play
        </button>
      </div>
    </div>
  );
}

export function HowADayWorks() {
  return (
    <ol className="how">
      <li>
        <strong>Morning, on your street.</strong> Choose where to work today, or rest. Walk with WASD or the arrow keys, or click.
      </li>
      <li>
        <strong>Getting there.</strong> Work on your street is a short walk. Work across Lagos opens the real map: you pick when to leave
        and every ride (danfo, BRT, keke, okada, ferry).
      </li>
      <li>
        <strong>Work.</strong> Do the job yourself. If NEPA takes light, choose generator fuel or wait.
      </li>
      <li>
        <strong>Evening, back home.</strong> Chat, watch TV, handle the light, then go to bed. When you leave in the morning decides how much
        you sleep.
      </li>
      <li>
        <strong>Friday night.</strong> Your week, and what a different Lagos would have changed.
      </li>
    </ol>
  );
}

export function IntroPanel({ scenario, occupationId, world, onCareer, onLever, onStart }: { scenario: LifeScenario; occupationId: string; world: World; onCareer: (id: string) => void; onLever: (lever: string, option: string) => void; onStart: () => void }) {
  const goal = param(resolveParams(scenario, world), "goalMoney").value;
  return (
    <section className="sheet sheet-wide" role="dialog" aria-labelledby="intro-title">
      <p className="sheet-kicker">Your week</p>
      <h2 id="intro-title" className="sheet-title">{scenario.title}</h2>
      <p className="sheet-lede">{scenario.setting} {scenario.character.description}</p>
      <h3 className="sheet-sub">1. What do you do for work?</h3>
      <div className="careers" role="radiogroup" aria-label="Choose your work">
        {scenario.occupations.map((o) => (
          <button key={o.id} type="button" role="radio" aria-checked={occupationId === o.id} className={`career${occupationId === o.id ? " on" : ""}`} onClick={() => onCareer(o.id)}>
            <span className="career-head">
              <span className="career-name">{o.label}</span>
              <span className="career-tags">
                <span className="mini-tag">{o.employment === "employee" ? "Employee" : "Self-employed"}</span>
                <span className="mini-tag">{o.formality === "formal" ? "Formal" : "Informal"}</span>
              </span>
            </span>
            <span className="career-desc">{o.description}</span>
            <span className="career-real">📊 {o.realityNote}</span>
          </button>
        ))}
      </div>
      <h3 className="sheet-sub">2. Which Lagos do you live in?</h3>
      <div className="levers">
        {scenario.levers.map((l) => (
          <div key={l.id} className="lever" role="radiogroup" aria-label={l.label}>
            <p className="lever-title">{l.label}</p>
            <div className="lever-options">
              {l.options.map((o) => (
                <button key={o.id} type="button" role="radio" aria-checked={world[l.id] === o.id} className={`lever-option${world[l.id] === o.id ? " on" : ""}`} onClick={() => onLever(l.id, o.id)}>
                  <span className="lever-label">{o.label}</span>
                  <span className="lever-desc">{o.description}</span>
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      <p className="goal-banner">🎯 {scenario.goal} Goal: <strong>{formatNaira(goal)}</strong> by Friday night.</p>
      <h3 className="sheet-sub">How a day works</h3>
      <HowADayWorks />
      <div className="sheet-actions">
        <button type="button" className="btn btn-primary btn-lg" onClick={onStart} autoFocus>
          Start Monday
        </button>
      </div>
      <p className="sheet-note">A game model with labelled numbers, not a forecast. Map data © OpenStreetMap contributors.</p>
    </section>
  );
}

export function HelpPanel({ onClose }: { onClose: () => void }) {
  return (
    <section className="sheet" role="dialog" aria-labelledby="help-title">
      <h2 id="help-title" className="sheet-title">How to play</h2>
      <HowADayWorks />
      <div className="sheet-actions">
        <button type="button" className="btn btn-primary" onClick={onClose} autoFocus>
          Got it
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Morning

export function TodayPanel({ title, hint, actions }: { title: string; hint: string; actions: { label: string; sub?: string; onClick: () => void; primary?: boolean }[] }) {
  return (
    <nav className="today" aria-label="What you can do now">
      <p className="today-title">{title}</p>
      <p className="today-hint">{hint}</p>
      <ul>
        {actions.map((a) => (
          <li key={a.label}>
            <button type="button" className={`today-btn${a.primary ? " primary" : ""}`} onClick={a.onClick}>
              <span>{a.label}</span>
              {a.sub && <span className="today-sub">{a.sub}</span>}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function initials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2);
}

export function WorkplaceOffer({ scenario, world, workplace, npc, onAccept, onClose }: { scenario: LifeScenario; world: World; workplace: Workplace | null; npc: Npc | null; onAccept: () => void; onClose: () => void }) {
  const params = resolveParams(scenario, world);
  const pay = workplace?.pay ? params.get(workplace.pay)?.value : undefined;
  const fee = workplace?.enrolmentFee ? params.get(workplace.enrolmentFee)?.value : undefined;
  const gate = workplace?.entryFee ? params.get(workplace.entryFee)?.value : undefined;
  const leisure = workplace?.kind === "leisure";
  return (
    <section className="dialogue" role="dialog" aria-labelledby="offer-title">
      <div className="portrait" style={{ background: npc?.look.top ?? "#2e7d6b" }} aria-hidden>
        {npc ? initials(npc.name) : workplace ? (workplace.kind === "leisure" ? "🏖️" : "💼") : "🛏️"}
      </div>
      <div className="dialogue-body">
        <p className="dialogue-who" id="offer-title">
          {npc ? npc.name : workplace ? workplace.label : "Stay home today?"} {npc && <span className="dialogue-role">{npc.role}</span>}
        </p>
        {npc ? (
          (npc.lines.default ?? []).map((l) => (
            <p key={l} className="dialogue-line">{fillLine(scenario, world, l)}</p>
          ))
        ) : (
          <p className="dialogue-line">{workplace ? workplace.description : "No work, no travel. You sleep in, rest, and get your energy back."}</p>
        )}
        {workplace && (
          <p className="plan-stats">
            {pay !== undefined && <span className="stat pos">{workplace.employment === "employee" ? `${formatNaira(pay)} a day, minus lateness` : `up to ${formatNaira(pay)} for a full day`}</span>}
            {fee !== undefined && <span className="stat neg">{formatNaira(fee)} course fee (once)</span>}
            {gate !== undefined && <span className="stat neg">{formatNaira(gate)} gate fee</span>}
            {leisure && <span className="stat pos">No pay today, but a proper rest</span>}
            <span className="stat">{workplace.local ? "on your street" : "across Lagos"}</span>
            {!leisure && <span className={`stat ${workplace.power === "grid" ? "warn" : ""}`}>⚡ {workplace.powerNote}</span>}
          </p>
        )}
        <div className="dialogue-actions">
          <button type="button" className="btn btn-primary" onClick={onAccept} autoFocus>
            {workplace ? (workplace.local ? "Go there now" : leisure ? "Plan the day out" : "Plan the trip") : "Rest today"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Not now
          </button>
        </div>
      </div>
    </section>
  );
}

export function ChatBox({ npc, line, onClose }: { npc: Npc; line: string; onClose: () => void }) {
  return (
    <section className="dialogue" role="dialog" aria-labelledby="chat-name">
      <div className="portrait" style={{ background: npc.look.top }} aria-hidden>
        {initials(npc.name)}
      </div>
      <div className="dialogue-body">
        <p className="dialogue-who">
          <span id="chat-name">{npc.name}</span>
        </p>
        <p className="dialogue-line">{line}</p>
        <div className="dialogue-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} autoFocus>
            Bye for now
          </button>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Out on your street

const OUTING_ICON: Record<string, string> = { church: "⛪", mosque: "🕌", buka: "🍲" };

export function OutingOffer({ outing, startAt, endAt, moneyKobo, energy, blocked, now, onGo, onClose }: { outing: Outing; startAt: number | null; endAt: number | null; moneyKobo: number; energy: number; blocked: string | null; now: number; onGo: () => void; onClose: () => void }) {
  const waits = startAt !== null && startAt > now + 1;
  return (
    <section className="dialogue" role="dialog" aria-labelledby="outing-title">
      <div className="portrait" style={{ background: "#3a4a6b" }} aria-hidden>
        {OUTING_ICON[outing.id] ?? "📍"}
      </div>
      <div className="dialogue-body">
        <p className="dialogue-who" id="outing-title">
          {outing.label} <span className="dialogue-role">{outing.action}</span>
        </p>
        <p className="dialogue-line">{outing.description}</p>
        <p className="plan-stats">
          {startAt !== null && endAt !== null && <span className="stat">{waits ? `Next one at ${formatClock(startAt)}, ` : ""}back out at {formatClock(endAt)}</span>}
          {moneyKobo !== 0 && <span className="stat neg">{formatSignedNaira(moneyKobo)}</span>}
          <span className="stat pos">{energy > 0 ? `+${energy} energy` : "Energy already full"}</span>
          {outing.news && <span className="stat">Hear the neighbours&apos; news</span>}
        </p>
        {blocked && <p className="plan-blocked">{blocked}</p>}
        <div className="dialogue-actions">
          <button type="button" className="btn btn-primary" onClick={onGo} disabled={!!blocked} autoFocus>
            {waits ? "Wait and go in" : "Go in"}
          </button>
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Not now
          </button>
        </div>
      </div>
    </section>
  );
}

export function OutingResult({ outing, startAt, endAt, lines, onClose }: { outing: Outing; startAt: number; endAt: number; lines: string[]; onClose: () => void }) {
  return (
    <section className="dialogue" role="dialog" aria-labelledby="visited-title">
      <div className="portrait" style={{ background: "#3a4a6b" }} aria-hidden>
        {OUTING_ICON[outing.id] ?? "📍"}
      </div>
      <div className="dialogue-body">
        <p className="dialogue-who" id="visited-title">
          {outing.label} <span className="dialogue-role">{formatClock(startAt)} to {formatClock(endAt)}</span>
        </p>
        {lines.map((l) => (
          <p key={l} className="dialogue-line">{l}</p>
        ))}
        <div className="dialogue-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose} autoFocus>
            Head back out
          </button>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// On the road

export type TimeOption = { at: number; label: string; sub: string; end: string; tone: "pos" | "neg" | "" };

export function TimePanel({ title, hint, options, onPick, onBack }: { title: string; hint: string; options: TimeOption[]; onPick: (at: number) => void; onBack?: () => void }) {
  return (
    <section className="panel" aria-labelledby="time-title">
      <h2 id="time-title" className="panel-title">{title}</h2>
      <p className="panel-hint">{hint}</p>
      <ul className="choice-list">
        {options.map((o) => (
          <li key={o.at}>
            <button type="button" className="choice-row" onClick={() => onPick(o.at)}>
              <span className="choice-time">{o.label}</span>
              <span className="choice-mid">{o.sub}</span>
              <span className={`choice-end ${o.tone}`}>{o.end}</span>
            </button>
          </li>
        ))}
      </ul>
      {onBack && (
        <button type="button" className="btn btn-link" onClick={onBack}>
          Back to my street
        </button>
      )}
    </section>
  );
}

export type RideOption = { id: string; icon: string; color: string; title: string; via: string; detail: string; fare: string; blocked: string | null };

export function RidePanel({ title, hint, options, onPick }: { title: string; hint: string; options: RideOption[]; onPick: (id: string) => void }) {
  return (
    <section className="panel" aria-labelledby="ride-title">
      <h2 id="ride-title" className="panel-title">{title}</h2>
      <p className="panel-hint">{hint}</p>
      <ul className="choice-list">
        {options.map((o) => (
          <li key={o.id}>
            <button type="button" className="choice-row" onClick={() => onPick(o.id)} disabled={!!o.blocked}>
              <span className="choice-icon" aria-hidden style={{ color: o.color }}>{o.icon}</span>
              <span className="choice-mid">
                <strong>{o.title}</strong>
                <span className="choice-sub">{o.via}</span>
                {o.blocked ? <span className="plan-blocked">{o.blocked}</span> : <span className="choice-sub">{o.detail}</span>}
              </span>
              <span className="choice-end">{o.fare}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// ---------------------------------------------------------------------------
// NEPA

export function OutageDecision({ minutes, place, choices, onChoose }: { minutes: number; place: string; choices: { response: "generator" | "manage"; moneyKobo: number; energy: number; blocked: string | null }[]; onChoose: (r: "generator" | "manage") => void }) {
  const gen = choices.find((c) => c.response === "generator");
  const manage = choices.find((c) => c.response === "manage");
  return (
    <section className="event" role="alertdialog" aria-labelledby="event-title" aria-describedby="event-text">
      <p className="event-icon" aria-hidden>⚡</p>
      <h2 id="event-title" className="event-title">NEPA has taken light at {place}</h2>
      <p id="event-text" className="event-text">The power is out for about {formatDuration(minutes)}. Without power, no work.</p>
      <div className="event-choices">
        {gen && (
          <button type="button" className="choice-card" onClick={() => onChoose("generator")} disabled={!!gen.blocked} autoFocus>
            <span className="choice-head">⛽ Run the generator</span>
            <span className="choice-cost neg">{formatSignedNaira(gen.moneyKobo)} fuel</span>
            <span className="choice-sub">Keep working and keep your pay.</span>
            {gen.blocked && <span className="plan-blocked">{gen.blocked}</span>}
          </button>
        )}
        {manage && (
          <button type="button" className="choice-card" onClick={() => onChoose("manage")}>
            <span className="choice-head">🕯️ Wait it out</span>
            <span className="choice-cost neg">{formatSignedNaira(manage.moneyKobo)} pay, +{manage.energy} energy</span>
            <span className="choice-sub">Save the fuel money. Rest a little while you wait.</span>
          </button>
        )}
      </div>
    </section>
  );
}

export function HomeCutBanner({ fuelKobo, onGenerator, onManage }: { fuelKobo: number; onGenerator: () => void; onManage: () => void }) {
  return (
    <section className="cut-banner" role="alert">
      <p className="cut-title">⚡ Light don go at home!</p>
      <p className="cut-text">It is hot and the fan has stopped. Start the generator in the yard ({formatNaira(fuelKobo)} fuel) for a good night&apos;s sleep, or manage without and sleep badly.</p>
      <div className="dialogue-actions">
        <button type="button" className="btn btn-primary btn-sm" onClick={onGenerator}>
          ⛽ Walk to the generator
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onManage}>
          Manage without
        </button>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Friday night

export function WeekSummary({ scenario, start, end, effects, chart, onPlayAgain, onMaths }: { scenario: LifeScenario; start: LifeState; end: LifeState; effects: LifeEffect[]; chart: ReactNode; onPlayAgain: () => void; onMaths: () => void }) {
  const params = resolveParams(scenario, end.world);
  const goal = param(params, "goalMoney").value;
  const met = end.moneyKobo >= goal;
  const days = end.days;
  const road = days.reduce((a, d) => a + d.roadMinutes, 0);
  const fares = days.reduce((a, d) => a + d.fareKobo, 0);
  const earned = days.reduce((a, d) => a + d.earnedKobo, 0);
  const sleepAvg = Math.round(days.reduce((a, d) => a + d.sleepMinutes, 0) / Math.max(1, days.length));
  const late = days.filter((d) => d.late).length;
  const cuts = days.filter((d) => d.workOutage || d.homeOutage).length;
  const powerCost = -effects.filter((e) => e.system === "electricity" && e.variable === "moneyKobo" && e.label !== "Electricity tariff").reduce((a, e) => a + e.delta, 0);
  const placeOf = (id: string | null) => (id ? scenario.workplaces.find((w) => w.id === id)?.label ?? id : "Rested at home");
  return (
    <section className="sheet sheet-wide" role="dialog" aria-labelledby="week-title">
      <p className="sheet-kicker">Friday night</p>
      <h2 id="week-title" className="sheet-title">{met ? "🎉 You made it" : "😕 Not quite this week"}</h2>
      <p className={`goal-banner ${met ? "met" : "missed"}`}>You have {formatNaira(end.moneyKobo)} saved. The goal was {formatNaira(goal)}. You started with {formatNaira(start.moneyKobo)}.</p>
      <dl className="stats">
        <div>
          <dt>Earned</dt>
          <dd>{formatNaira(earned)}</dd>
          <dd className="stat-delta">fares {formatNaira(fares)}</dd>
        </div>
        <div>
          <dt>On the road</dt>
          <dd>{formatDuration(road)}</dd>
          <dd className="stat-delta">{late} late {late === 1 ? "day" : "days"}</dd>
        </div>
        <div>
          <dt>Average sleep</dt>
          <dd>{formatDuration(sleepAvg)}</dd>
          <dd className="stat-delta">energy now {end.energy}</dd>
        </div>
        <div>
          <dt>Power cuts</dt>
          <dd>{cuts}</dd>
          <dd className="stat-delta">cost you {formatNaira(powerCost)}</dd>
        </div>
      </dl>
      <ol className="week-strip" aria-label="Your week day by day">
        {days.map((d) => (
          <li key={d.day} className="day-tile">
            <span className="day-name">{DAY_NAMES[d.day].slice(0, 3)}</span>
            <span className="day-what">{placeOf(d.workplaceId)}</span>
            <span className="day-cut">{d.departAt !== null ? `left ${formatClock(d.departAt)}` : `woke ${formatClock(d.wakeAt)}`}</span>
            {d.outings.length > 0 && <span className="day-cut">{d.outings.map((o) => OUTING_ICON[o] ?? "📍").join(" ")}</span>}
            {(d.workOutage || d.homeOutage) && <span className="day-cut">⚡ {[d.workOutage, d.homeOutage].filter(Boolean).map((o) => (o!.response === "generator" ? "gen" : "no gen")).join(", ")}</span>}
          </li>
        ))}
      </ol>
      {chart}
      <p className="sheet-note">{scenario.debriefQuestions[0]}</p>
      <div className="sheet-actions">
        <button type="button" className="btn btn-primary" onClick={onPlayAgain} autoFocus>
          Play another week (change your Lagos)
        </button>
        <button type="button" className="btn btn-link" onClick={onMaths}>
          See the maths
        </button>
      </div>
    </section>
  );
}

export function MathsPanel({ scenario, end, effects, onClose }: { scenario: LifeScenario; end: LifeState; effects: LifeEffect[]; onClose: () => void }) {
  const params = resolveParams(scenario, end.world);
  const used = [...new Set(effects.flatMap((e) => e.parameterIds))].map((id) => params.get(id)).filter((p): p is NonNullable<typeof p> => !!p);
  const fmt = (e: LifeEffect) => (e.variable === "moneyKobo" ? formatSignedNaira(e.delta) : e.variable === "minutes" ? formatDuration(e.delta) : `${e.delta > 0 ? "+" : ""}${e.delta}${e.variable === "energy" ? " energy" : ""}`);
  return (
    <aside className="maths" role="dialog" aria-labelledby="maths-title">
      <div className="maths-head">
        <h2 id="maths-title">The maths behind your week</h2>
        <button type="button" className="btn btn-ghost btn-sm" onClick={onClose} autoFocus>
          Close
        </button>
      </div>
      <p className="maths-small">Week seed {end.seed}: it fixes the weather and power cuts, so another Lagos can be compared fairly.</p>
      {end.days.map((d) => (
        <div key={d.day} className="maths-group">
          <h3>{DAY_NAMES[d.day]}</h3>
          <ul>
            {effects.filter((e) => e.day === d.day).map((e, i) => (
              <li key={i}>
                <span>{e.explanation}</span>
                <span className={e.delta < 0 && e.variable !== "minutes" ? "neg" : "pos"}>{fmt(e)}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
      <h3 className="maths-sub">Assumptions and sources</h3>
      <ul className="maths-params">
        {used.map((p) => (
          <li key={p.id}>
            <div className="maths-param-head">
              <span>{p.label}</span>
              <strong>{formatParameterValue(p.unit, p.value)}</strong>
            </div>
            <div className="maths-tags">
              <ProvenanceTag provenance={p.provenance} />
              {p.variesBySystem && <span className="tag variant">Varies by system</span>}
            </div>
            <p className="maths-small">{p.note}</p>
          </li>
        ))}
      </ul>
      <h3 className="maths-sub">What this does not tell you</h3>
      <ul className="maths-caveats">
        {scenario.caveats.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ul>
    </aside>
  );
}
