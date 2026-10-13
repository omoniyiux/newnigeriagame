# Security and Privacy

## Principles
- Collect the minimum data required.
- Allow guest play without an account.
- Do not collect political affiliation, voting intention or religious identity.
- Make analytics opt-in or clearly disclosed as appropriate.
- Provide a way to delete an account and associated cloud saves.
- Keep private saves private by default.
- Separate public display names from account identifiers.

## Application security
- Validate all input on the server.
- Use secure, HTTP-only cookies for session identifiers where applicable.
- Apply CSRF protection when the chosen auth/session design requires it.
- Use parameterised database access and a maintained ORM/query layer.
- Add rate limiting, abuse detection and payload limits.
- Protect admin routes with stronger authentication and role-based access.
- Keep secrets in environment/secret management, never in client bundles or git.
- Add dependency and secret scanning to CI.
- Log security-relevant events without logging tokens or sensitive payloads.

## Social features
Do not ship open chat in the MVP. If chat, user-generated content or public profiles are added later, plan blocking, reporting, moderation, rate limits, age-appropriate protections and escalation workflows first.

## Threat model
Consider account takeover, save tampering, fake scores, scraping, spam, malicious links, admin compromise, denial of service and data leakage.

## Political neutrality and trust
- Clearly label fictionalised scenarios and assumptions.
- Publish a correction process for disputed factual content.
- Keep an audit trail of scenario changes.
- Do not target users with political persuasion based on inferred beliefs.
