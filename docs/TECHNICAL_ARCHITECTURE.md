# Technical Architecture

## Architecture goal
Build a modular, browser-first game that is inexpensive at low traffic and can scale horizontally as demand grows. Do not build for hypothetical millions by prematurely adopting microservices.

## Recommended initial stack
- Client: Next.js App Router + TypeScript.
- UI: React, accessible component system, responsive 2D interface.
- Simulation: pure TypeScript domain package, separate from React components.
- Persistence: IndexedDB/local storage for guest prototype; Postgres for accounts/cloud saves.
- Backend: a small modular monolith with typed API routes or a separate service only if needed.
- Database: managed PostgreSQL with migrations and connection pooling.
- Cache/queues: introduce only when metrics show a need; use a managed queue for asynchronous jobs later.
- Static assets: object storage + CDN.
- Hosting: managed platform initially; keep application portable.
- Observability: structured logs, error reporting, product analytics with privacy controls.

## Logical components
1. Game client: rendering, input, accessibility, local temporary state.
2. Simulation domain: deterministic rules, action validation, state transitions and scoring.
3. Scenario registry: versioned scenario definitions and parameters.
4. API layer: identity, cloud saves, scenario metadata, reports and moderation/admin functions.
5. Persistence: player profile, save snapshots, scenario runs and event history.
6. Content/evidence registry: source metadata and scenario assumptions.
7. Analytics: privacy-minimised events and aggregate metrics.
8. Admin tools: draft, validate, publish, retire scenario versions.

## Request flow
Client loads versioned scenario metadata from CDN/API.
Player runs simulation locally for immediate responsiveness.
If logged in, client syncs validated save snapshots and run summaries to the backend.
Backend validates schema, ownership, version compatibility, rate limits and payload size.
Database persists data. Static scenario assets are cached. Analytics events are queued or batched.

## Important architecture decision
For the MVP, the simulation should be deterministic and primarily client-side. It is not a real-time shared world, so it does not need a dedicated authoritative game server. The server must still validate any rewards, leaderboards or shared claims that could be manipulated.

## Scale path
Stage 1: local-only prototype.
Stage 2: managed app + Postgres cloud saves, basic auth and CDN.
Stage 3: load testing, connection pooling, caching, rate limits, background queue for non-critical tasks.
Stage 4: partition or isolate high-load components only when measurements justify it.
Stage 5: if real-time shared gameplay is introduced, design a separate authoritative session service rather than making the existing web API handle frame-by-frame simulation.

## Avoid initially
- Microservices.
- Kubernetes.
- Real-time chat.
- A persistent 3D world.
- A database write for every animation or button press.
- Storing every frame or every minor local action on the server.
- Serverless functions that each open unlimited direct database connections.
- Vendor-specific infrastructure that is not required by the product.

## Scalability principle
Millions of registered users, millions of monthly active users and millions of simultaneous players are different requirements. Estimate and load-test each separately. A browser simulation with asynchronous saves can scale very differently from a real-time multiplayer world.
