# API Contracts

The MVP can keep the simulation local and use a small API for cloud saves and shared reports.

## Initial endpoints
- `GET /api/scenarios`: list published scenario metadata.
- `GET /api/scenarios/:slug/versions/:version`: fetch a published version.
- `POST /api/saves`: create a cloud save.
- `GET /api/saves/:id`: load an owned save.
- `PUT /api/saves/:id`: update an owned save with optimistic concurrency.
- `POST /api/runs`: submit a completed run summary if cloud persistence is needed.
- `GET /api/runs/:id/report`: fetch an owned or explicitly public report.
- `POST /api/feedback`: submit a scenario/content feedback report.

## API standards
- Validate request and response schemas.
- Use consistent error shapes and request IDs.
- Authenticate and authorise every private resource.
- Apply rate limits and payload size limits.
- Use idempotency keys for retryable write operations where duplicate writes would be harmful.
- Use optimistic concurrency for saves (`version` or `updatedAt` precondition).
- Never expose database errors or secrets.
- Keep public scenario reads cacheable.
- Do not create APIs for every internal function; keep domain logic inside the application boundary until there is a reason to split it.

## Example error
```json
{
  "error": {
    "code": "SAVE_VERSION_CONFLICT",
    "message": "This save changed elsewhere. Reload before saving again.",
    "requestId": "server-generated-id"
  }
}
```

## Security notes
A run report is a client claim until validated. Do not let client-submitted scores control prizes, paid items or competitive rankings without server-side validation.
