# A New Nigeria

A browser-based civic life sim. You are a young person living with your family on Ireti Close, a street in Ikorodu, Lagos. Each day:

1. **Morning, on your street (3D).** Choose where to work today: somewhere on your street (Bayo's phone stall, your tailoring shop, the skills centre) or across Lagos (Computer Village, Balogun Market, an office on Victoria Island or in Lekki). Or rest, or take a day out at Elegushi Beach in Lekki.
2. **Getting there.** Street work is a short walk. Work across Lagos opens the real map of Lagos: you choose when to leave (earlier beats traffic but costs sleep) and every ride (walk, keke, okada, danfo, BRT, ferry).
3. **Work.** A short task game, one task per hour. If NEPA takes light, choose generator fuel or wait it out.
4. **Evening, back on your street.** Chat, watch TV, eat at the buka, go to church or the mosque (neighbours share news about tomorrow), handle a power cut at home, go to bed.
5. **Friday night.** Your week, and how long the same trip would take with a Fourth Mainland Bridge (hypothetical) or frequent ferries.

Before the week starts you choose a career and which Lagos you live in (bridge, ferries, power).

Product and architecture docs live in [`docs/`](docs/). Start with `docs/FOUNDATION_README.md`, `docs/GAME_DESIGN.md` and `docs/DECISIONS.md`.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000.

Quality gates: `npm run check` (typecheck, lint, tests). `npm run build` for a production build.

## How it is built

```
src/
  domain/life/         The rules engine. Pure TypeScript: Zod schemas, state, the transition
                       (depart, take_leg, respond_to_outage, rest_day, sleep), the traffic and
                       ferry model, and fastest-trip routing. No React, browser or network.
  domain/shared/       Formatting, seeded randomness and labelled-parameter schemas.
  scenarios/           Versioned scenario data. ikorodu-life/v1.ts holds every labelled number,
                       the map network and careers; street.ts lays out the 3D street; routes.json
                       is road geometry from OpenStreetMap via OSRM.
  game/                GameRoot.tsx is the state machine and HUD. three/ is the 3D street (React
                       Three Fiber, original low-poly models). map/ is the real Lagos map
                       (MapLibre) and the what-if chart. ui/ holds the panels and the work game.
  ui/                  Small shared UI pieces.
  app/                 Next.js route shell.
docs/                  Foundation docs, ADRs and the reference library.
```

The game never decides outcomes. Every choice (where to work, when to leave, each ride, a power-cut response, bedtime) is an action sent to a pure engine that validates it and returns the next state with explained, labelled effects. The 3D street and the map only show what the engine decided.

ESLint enforces the boundary: `src/domain` and `src/scenarios` cannot import React, Next.js, UI code or browser globals, and the engine cannot import specific scenarios.

## Content rules

Every number is labelled `evidence_based` (citing a record in the scenario's evidence registry), `design_assumption`, `fictional` or `uncertain`; "See the maths" on Friday shows them. The Fourth Mainland Bridge and frequent ferries are hypothetical. Map data © OpenStreetMap contributors. To change data, add an evidence record (see `docs/CONTENT_AND_EVIDENCE.md`) and bump the scenario version.
