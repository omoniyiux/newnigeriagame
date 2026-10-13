# MVP Roadmap

## Phase 0 — Product discovery
Deliverables:
- Interview 8–12 prospective players across different backgrounds.
- Test whether they understand the “same life, different systems” concept.
- Prototype three short scenarios on paper/Figma.
- Define a measurable learning question.
Exit criteria: players can explain the concept and want to replay or share it.

## Phase 1 — Vertical slice
Build one polished 5–10 minute scenario:
- Character setup.
- Employment, electricity and transport.
- Decision screen.
- Simulation state and deterministic transitions.
- Scenario comparison.
- Outcome explanation and shareable report.
- Automated tests for core rules.
Exit criteria: end-to-end playable without a backend account.

## Phase 2 — Persistence and trust
- Guest save.
- Optional sign-in and cloud saves.
- Versioned scenarios and evidence cards.
- Feedback/report flow.
- Privacy notice and deletion flow.
Exit criteria: save/load is reliable; scenarios are auditable.

## Phase 3 — Public beta
- Mobile performance.
- Accessibility and low-bandwidth testing.
- Error monitoring and analytics.
- Rate limits and security review.
- Load tests based on realistic usage assumptions.
- Content review and corrections workflow.
Exit criteria: stable sessions, acceptable error rate, understandable reports.

## Phase 4 — Expand depth, not breadth
Add one connected system at a time: public procurement, education, healthcare, policing/accountability or small-business conditions. Add only after the existing systems create meaningful decisions and consequences.

## Phase 5 — Social features
Only after retention and safety needs are understood:
- Shareable reports.
- Friends' challenge links.
- Opt-in leaderboards based on learning/challenge completion, not political allegiance.
- Moderated community features if justified.

## Phase 6 — Scale
Use production telemetry and load tests to decide where to optimise. Scale reads with caching/CDN, database with pooling and indexes, and slow jobs with queues. Split services only when team ownership, load or deployment constraints justify it.
