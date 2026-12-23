## ADDED Requirements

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
