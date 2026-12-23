## Purpose

Defines how large a request body may be, per route, and what an oversized one is answered with.

## Requirements

### Requirement: A body is refused before it is parsed

A request whose body would exceed its route's ceiling SHALL be refused with status `413` and the JSON
body `{"error":"request body is too large"}`. A declared `Content-Length` over the ceiling SHALL be
refused before the stream is read; a streamed body SHALL be counted as it arrives and refused once the
ceiling is passed. No handler SHALL receive an oversized body.

#### Scenario: A declared oversized body

- **WHEN** a request declares a `Content-Length` larger than its route's ceiling
- **THEN** it answers 413 without reading the body

#### Scenario: A streamed oversized body

- **WHEN** a request sends a body without a length that passes its route's ceiling
- **THEN** it answers 413 once the ceiling is passed

### Requirement: Ceilings belong to the kind of write

An ordinary API write SHALL be limited to 2 MB. A whole-workspace document — import, board structure
or vocabulary — SHALL be limited to 16 MB. A backup restore SHALL be limited to 64 MB. The error
report endpoint SHALL be limited to 8 KB. The unauthenticated auth and invite doors SHALL be limited
to 64 KB.

#### Scenario: An ordinary card write

- **WHEN** a card write carries more than 2 MB
- **THEN** it answers 413

#### Scenario: A workspace import past the ordinary ceiling

- **WHEN** an import carries 3 MB
- **THEN** it passes the ceiling and reaches the route's own checks

#### Scenario: An error report

- **WHEN** a report carries more than 8 KB
- **THEN** it answers 413

### Requirement: The ceiling does not change what a route accepts

A body below its route's ceiling SHALL be parsed and validated exactly as before; the ceiling SHALL
NOT truncate a field, drop an entry or change an error a route already gives.

#### Scenario: A body under the ceiling

- **WHEN** a valid request is under its route's ceiling
- **THEN** it is handled as it was before the ceiling existed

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
