## Purpose

Defines the browser headers and cache rules an instance answers with, whichever runtime serves it.

## Requirements

### Requirement: Both runtimes set the browser baseline

An HTML or API response SHALL carry `X-Content-Type-Options: nosniff`,
`Referrer-Policy: strict-origin-when-cross-origin`, a `Permissions-Policy` that denies camera,
microphone, geolocation, payment and USB, and `X-Frame-Options: DENY`.

#### Scenario: A self-hosted instance without a proxy

- **WHEN** the Node entry answers a page or an API request directly
- **THEN** the baseline headers are present

### Requirement: The content security policy names the app's own origins

A response SHALL carry a `Content-Security-Policy` whose `frame-ancestors` is `'none'`, whose
scripts, styles and fonts are same-origin, whose images are same-origin or `data:`/`blob:`, and
whose `connect-src` permits the same origin and the `ws:`/`wss:` schemes for the live channel.

#### Scenario: The live channel

- **WHEN** the app opens its same-origin WebSocket
- **THEN** the content security policy allows it

### Requirement: API answers are private and uncached

A response under `/api/`, `/mcp` or `/scim/` SHALL carry `Cache-Control: private, no-store`.

#### Scenario: A workspace read

- **WHEN** a signed-in browser reads a workspace answer
- **THEN** the response is not stored by a shared cache

### Requirement: Static cache rules match the file

The Node entry SHALL serve the app document with `Cache-Control: no-cache`, a hashed file under
`/assets/` with `public, max-age=31536000, immutable`, and the icon with a bounded public lifetime.
Its asset memory cache SHALL be bounded and evict least-recently-used entries rather than grow
without limit.

#### Scenario: A rebuilt deployment

- **WHEN** a new build replaces the chunks but a browser still holds the old document
- **THEN** the document is revalidated and the new hashed names are fetched

#### Scenario: Repeated requests for chunks

- **WHEN** an instance serves many chunk requests over its lifetime
- **THEN** the asset cache stays within its byte ceiling

### Requirement: An instance serves its own disclosure file

Every instance SHALL answer `GET /.well-known/security.txt` without authentication with `Contact`,
`Expires` in the future, `Canonical`, `Policy` and `Preferred-Languages`. The default contact and
policy SHALL point at the project's private advisory channel and security page; an operator MAY
override `Contact` with `SECURITY_CONTACT` and the policy with `SECURITY_POLICY_URL` (or
`PROJECT_URL`). The response SHALL be `text/plain; charset=utf-8` and cacheable for at most one hour.

#### Scenario: Default instance

- **WHEN** an unauthenticated client requests `/.well-known/security.txt`
- **THEN** the answer is 200 with a future `Expires`, the project advisory contact and the policy URL

#### Scenario: An operator's own policy

- **WHEN** `SECURITY_CONTACT` and `SECURITY_POLICY_URL` are configured
- **THEN** the file carries those values and the configured `PUBLIC_URL` as its canonical base

### Requirement: Route-specific response policies are preserved

The browser baseline middleware SHALL NOT overwrite a `Content-Security-Policy` a route sets for
its own response.

#### Scenario: A sandboxed attachment

- **WHEN** an attachment route sets `default-src 'none'; sandbox`
- **THEN** the answer keeps that policy while the other baseline headers remain present
