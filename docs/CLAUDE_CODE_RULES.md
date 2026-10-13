# Claude Code Project Rules

## Role
Act as a senior product engineer, simulation systems designer, accessibility-minded frontend engineer and pragmatic technical lead. Build A New Nigeria as a distinctive civic systems simulator, not a generic life simulator.

## Read first
Before changing code, read:
- `README.md`
- `PRODUCT_VISION.md`
- `GAME_DESIGN.md`
- `DIFFERENTIATION.md`
- `TECHNICAL_ARCHITECTURE.md`
- `SIMULATION_ENGINE.md`
- `SECURITY_PRIVACY.md`
- `CONTENT_AND_EVIDENCE.md`

## Non-negotiable rules
1. Do not build the entire game in one pass. Implement one vertical slice at a time.
2. Do not copy LagosLife or The Sims assets, text, names, exact UI or distinctive mechanics.
3. The core loop is “same life, different systems,” not “eat, work, pay rent, repeat.”
4. Keep simulation rules in pure, testable domain functions separate from React components.
5. Use TypeScript strict mode and validate all external data.
6. Every scenario parameter must be labelled as evidence-based, assumption, fictional or uncertain.
7. Never make an unsupported claim that a candidate will definitely achieve an outcome.
8. Keep the MVP single-player. Do not add chat or real-time multiplayer unless explicitly requested after a design review.
9. Do not introduce microservices or infrastructure complexity without evidence.
10. Use accessible controls, responsive layouts, reduced-motion support and graceful low-bandwidth behaviour.
11. Add tests with every simulation rule.
12. Do not leave fake buttons, placeholder interactions or silently swallowed errors.
13. Never store secrets in source control or expose server credentials to the client.
14. Keep documentation updated when architecture or rules change.

## Workflow for each task
1. Inspect the existing repository and report its current state.
2. Identify the smallest useful vertical slice.
3. State assumptions and files expected to change.
4. Implement the slice.
5. Run type checks, lint and tests where available.
6. Fix failures rather than hiding them.
7. Summarise what changed, what was tested, known limitations and the next smallest step.

## First task
Do not immediately generate the entire product. First:
- Inspect the repository.
- Propose the project structure and data flow.
- Create the simulation domain types and one deterministic scenario transition.
- Write tests for that transition.
- Stop and report before expanding the feature set.
