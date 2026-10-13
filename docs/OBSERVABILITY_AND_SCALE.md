# Observability and Scale

## Measure before optimising
Track:
- Request rate, latency percentiles and error rate.
- Database CPU, connections, slow queries and storage.
- Cache hit rate.
- Save conflict rate.
- Client crash/error rate.
- Scenario start/completion rates.
- Asset transfer size and load performance.
- Cost per active player and per completed simulation.

## Capacity definitions
Do not treat these as interchangeable:
- Registered accounts
- Daily active users (DAU)
- Monthly active users (MAU)
- Concurrent users
- Concurrent real-time players in one shared session

A primarily local simulation with occasional save/report requests has a very different load profile from a shared real-time city.

## Scale patterns
- Serve versioned static assets and public scenario data via a CDN.
- Keep simulation calculations local where cheating does not affect shared outcomes.
- Batch non-critical analytics.
- Use database connection pooling.
- Add indexes based on query plans and measurements.
- Cache public immutable scenario versions.
- Use a queue for slow reports, emails or aggregation when needed.
- Apply rate limits and request budgets.
- Test peak traffic and failure scenarios before large launches.
- Set alerts and document rollback procedures.

## Avoid premature complexity
Do not add Kubernetes, multiple microservices, Redis, a message broker or dedicated game servers merely to sound scalable. Each adds operational cost. Introduce them in response to a measured bottleneck or a real product requirement.

## Real-time multiplayer threshold
If the product later needs many players to interact simultaneously in one world, use an authoritative session server and evaluate a managed game-server platform. The server—not the client—must own shared state and validate actions. This is a separate architecture decision, not an automatic requirement for the MVP.
