# Testing and Quality

## Testing layers
- Unit tests: rules, transitions, validation, scoring and deterministic randomness.
- Property tests: money does not become NaN; invalid actions never mutate state; state remains within bounds.
- Scenario tests: known starting states produce expected effects.
- Comparison tests: same starting state and seed produce reproducible results.
- API tests: auth, ownership, schema validation, concurrency and rate limits.
- End-to-end tests: complete a scenario, reload, compare, share report.
- Accessibility tests: keyboard, screen reader labels, contrast, reduced motion.
- Performance tests: low-end Android devices, slow networks, large save payloads.
- Security tests: tampered IDs, malicious payloads, unauthorised saves and abuse cases.

## Quality gates
- TypeScript strict mode.
- Lint and formatting.
- Tests required in CI.
- No secrets committed.
- Migrations reviewed.
- No material scenario change without version bump and review.
- Error boundaries for recoverable UI failures.
- Backup/restore test before public beta.

## Definition of done
A feature is not done when the UI looks correct. It is done when its rules, edge cases, loading/error/empty states, accessibility, tests, analytics impact and documentation are considered.
