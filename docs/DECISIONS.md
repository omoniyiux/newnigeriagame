# Architecture Decision Records

Record important decisions here. Each decision should include context, options, decision, consequences and a date.

## ADR-001: Browser-first 2D game
Status: Proposed

Context: The product must be accessible on ordinary phones and computers, including users on limited data plans.

Decision: Start as a responsive browser-based 2D experience. Revisit a dedicated game engine only if interaction, animation or world complexity outgrows the web stack.

Consequences: Faster iteration and easier sharing; less suitable for complex 3D movement or large real-time worlds.

## ADR-002: Deterministic simulation domain
Status: Proposed

Decision: Keep rules in pure TypeScript functions with explicit scenario versions and seeded randomness.

Consequences: Easier tests, reproducibility and scenario comparison. Rules require discipline around versioning.

## ADR-003: Single-player MVP
Status: Proposed

Decision: No shared real-time world or open chat in the MVP.

Consequences: Lower cost, less security/moderation work and easier scaling. Social play can be introduced later through shareable reports and challenges.

## ADR-004: Modular monolith first
Status: Proposed

Decision: Keep backend capabilities in one deployable application until traffic, team ownership or reliability needs justify splitting them.

Consequences: Simpler development and deployment; module boundaries must be maintained to avoid a tangled codebase.

## ADR-005: 3D browser scene for the game layer
Status: Accepted (2026-10-09). Amends ADR-001.

Context: The first vertical slice rendered the simulation as forms and text. Playtesting feedback from the product owner: it "feels like writing an exam", and the target experience is a life sim in the spirit of The Sims or LagosLife, with a world, a character and time passing.

Options: (1) keep a 2D web UI; (2) a 3D scene in the browser with Three.js / React Three Fiber; (3) move to Unreal Engine.

Decision: Option 2. A 3/4-view 3D neighbourhood rendered in the browser with original, code-built low-poly models. The simulation domain is unchanged and stays the single source of truth; the 3D layer only animates engine results.

Why not Unreal yet: it would drop the browser-first, low-bandwidth, works-on-ordinary-phones goal, needs a separate toolchain and build pipeline, and none was installed. Revisit if the world outgrows the browser (see docs/REFERENCES.md).

Consequences: richer play and the "same life, different systems" comparison becomes a visible moment (the bus lane appears in the world). Costs: about 250 KB gzipped of extra JavaScript, lazy-loaded after the page shell; WebGL is required (an error message is shown if it is unavailable); a 3D canvas is harder to make accessible, so every in-world action also has an HTML control (people list, system switch, time controls).

## ADR-006: The player drives; nothing plays itself
Status: Accepted (2026-10-09).

Context: Playtest feedback was that time-lapses and an animated "rewind" felt like watching a video, not playing a game.

Decision: The player controls their character directly (WASD, arrow keys or click to walk). The morning waits for the player. Work is a short task game the player completes; the clock advances one hour per task. Evenings are free roam with a running clock; the player chooses when to sleep. Power cuts at home are handled physically (walk to the generator) or by choosing to manage. "What if?" comparisons are computed instantly; there is no replay animation.

Consequences: More engagement and agency. The engine contract is unchanged: the game still commits one plan per day and the engine still decides money, time and energy. Work-task correctness does not yet change pay (flagged as a next step).

## ADR-007: Careers and an evidence registry
Status: Accepted (2026-10-09).

Decision: Scenario v2 adds careers (phone repairer and tailor, both self-employed and informal; office assistant, a formal employee on the national minimum wage) mirroring NBS labour data, and an evidence registry. Parameters may now be `evidence_based` only when they cite a registry record; validation rejects citations to records that do not exist. Careers may override starting conditions (they describe the person); system levers still may not. A night's sleep now restores energy (design assumption) so a formal 8 to 5 job with a long commute is hard but playable.

Research: docs/RESEARCH_WORK_IN_NIGERIA.md.

## ADR-008: Real Lagos map for the city layer
Status: Accepted (2026-10-09).

Decision: A second game mode, "Ikorodu to the Island" (`/lagos`), plays on a real map: MapLibre GL 6 with OpenFreeMap vector tiles (OpenStreetMap data, no API key, attribution shown) restyled for night, with 3D buildings. Commute legs use road geometry fetched once from the OSRM demo server and committed (`scripts/fetch-routes.mjs`, `src/scenarios/lagos-commute/routes.json`, ODbL attribution); water routes and the proposed bridge are drawn by hand and labelled approximate. The commute rules live in a separate pure module, `src/domain/commute`, with its own schema, tests and labelled parameters.

Consequences: Real places and real distances, at the cost of a runtime dependency on the public tile service (the map fails gracefully to a dark background if tiles are unavailable) and about 1 MB of map library JavaScript loaded only on `/lagos`. The OSRM demo server is used only at authoring time, never by players. The MapLibre worker is copied to `public/vendor` before dev and build.

## ADR-009: One game: your Ikorodu street and the real map of Lagos
Status: Accepted (2026-10-09). Supersedes the two-mode split in ADR-008.

Context: Playtest feedback was that two separate modes (the 3D street and the `/lagos` commute map) were confusing, and that home should be in Ikorodu.

Decision: A single game and a single engine, `src/domain/life`, replace `domain/simulation` and `domain/commute`. Ireti Close is now in Ikorodu and is the home node of the map network. Workplaces are either on your street (reached by a short walk and played in 3D) or across Lagos (played on the real map, where you choose the departure time and each ride). Evenings always return to the 3D street. The engine actions are `depart`, `take_leg`, `respond_to_outage`, `rest_day` and `sleep`; the week's luck (rain and power cuts) comes from a seed so different Lagoses can be compared fairly. Friday's comparison charts the same trip under today's Lagos, the hypothetical bridge and frequent ferries.

Consequences: One story to explain. The `/lagos` route is gone. The street is hidden (its render loop paused) while the map shows, and the map loads only when a trip starts. Known limits: work-task answers do not change pay.

## ADR-010: Places to go: church, mosque, buka and the beach
Status: Accepted (2026-10-10).

Decision: Free time has somewhere to go. On your street, a new engine action `visit` takes you to the church (evening service at 18:00), the mosque (the next of the five daily prayers, at approximate Lagos times) or the buka (a meal, any time it is open). Each costs time, may cost money and restores some energy. At the church and the mosque, neighbours share news about tomorrow (rain, a daytime power cut on the street, another cut at night); `neighbourNews` reads the same seeded luck as the engine, so the news is always true and can change your plans. Across Lagos, a day out at Elegushi Beach in Lekki is a new kind of workplace (`kind: "leisure"`): open to every career, no pay, a gate fee each visit, and energy restored for each hour you stay, until sunset. You choose when to leave, every ride and when to head home, so the beach shows what a day of fun costs from Ikorodu and what the bridge or ferries would change.

Evidence: the gate fee (₦2,000) cites Nairametrics (2026); the beach location comes from OpenStreetMap; the buka price is labelled uncertain (one 2024 price, raised for 2026). Times, energy and the church schedule are labelled design assumptions. The church, mosque and buka are fictional.
