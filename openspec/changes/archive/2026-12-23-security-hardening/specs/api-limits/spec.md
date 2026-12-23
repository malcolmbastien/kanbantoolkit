## ADDED Requirements

### Requirement: Token rate-limit windows survive a restart

The per-credential request window for `/api/v1`, `/mcp` and `/scim/v2` SHALL be stored in the
database keyed by a non-secret credential id, not in process memory. Incrementing a window SHALL be
atomic so concurrent requests cannot exceed the configured `API_RATE_LIMIT`. Expired windows SHALL
be swept by the periodic jobs. A spent window SHALL still answer `429` with the existing
`RateLimit-*`/`Retry-After` headers and error shapes.

#### Scenario: Restart after the limit

- **WHEN** a token has spent its minute and the database is reopened
- **THEN** the next request is still refused as rate-limited until the window resets

#### Scenario: Concurrent requests

- **WHEN** more concurrent requests arrive than the configured limit
- **THEN** only the configured number are allowed

#### Scenario: Sweep

- **WHEN** a window is older than the retention period
- **THEN** the periodic job removes its row without affecting a current window
