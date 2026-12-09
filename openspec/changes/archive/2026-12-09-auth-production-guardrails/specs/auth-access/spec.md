## Purpose

Defines the configurations an instance refuses and the identity facts it trusts, so a served
instance cannot be entered by a development switch, a forged address or an unverified address.

## ADDED Requirements

### Requirement: A production instance refuses the development door

A process running with `NODE_ENV=production` SHALL refuse to start when `AUTH_DEV=1`. The
development sign-in route SHALL answer 404 on a production instance whether or not the variable is
set. A development run, and a run with no `NODE_ENV`, SHALL keep the door when `AUTH_DEV=1`.

#### Scenario: A production process with the development switch

- **WHEN** the Node entry starts with `NODE_ENV=production` and `AUTH_DEV=1`
- **THEN** it exits before binding a port and names `AUTH_DEV`

#### Scenario: The route on a production instance

- **WHEN** a request reaches `/api/auth/dev` on a production instance
- **THEN** it answers 404
- **AND** no session is issued

#### Scenario: A local trial

- **WHEN** a run without `NODE_ENV=production` starts with `AUTH_DEV=1`
- **THEN** the development identity is offered

### Requirement: A forwarded address is believed only behind a configured proxy

The client address SHALL be the socket's peer unless `TRUST_PROXY` is enabled. When it is enabled,
the first address in `X-Forwarded-For` SHALL be used. Rate limits and audit address hashes SHALL use
this one address. A request with no peer and no trusted header SHALL be recorded as `unknown`.

#### Scenario: A spoofed header with no proxy

- **WHEN** a direct request carries `X-Forwarded-For: 203.0.113.7` and `TRUST_PROXY` is off
- **THEN** the address used is the socket's peer
- **AND** the forged value does not change a rate limit or an audit hash

#### Scenario: A proxy that sets the header

- **WHEN** `TRUST_PROXY` is on and the request carries `X-Forwarded-For: 203.0.113.7, 10.0.0.1`
- **THEN** the address used is `203.0.113.7`

### Requirement: A production instance refuses an insecure public address

A production instance SHALL refuse to start when `PUBLIC_URL` is a non-loopback `http` address, or a
value that is not a URL. An `https` address, a loopback address and an unset `PUBLIC_URL` SHALL be
accepted.

#### Scenario: http on a reachable name

- **WHEN** `NODE_ENV=production` and `PUBLIC_URL=http://kanban.example.com`
- **THEN** the process exits and names `PUBLIC_URL`

#### Scenario: a loopback trial

- **WHEN** `NODE_ENV=production` and `PUBLIC_URL=http://localhost:8787`
- **THEN** the process starts

### Requirement: An OIDC address is trusted only when explicitly verified

An address returned by an issuer SHALL count as verified only when the claim `email_verified` is
`true`. An absent claim and an explicit `false` SHALL both refuse sign-in when the address would link
an account, admit a domain or match an invitation.

#### Scenario: The claim is absent

- **WHEN** the userinfo response has `sub` and `email` but no `email_verified`
- **THEN** the callback refuses the sign-in

#### Scenario: The claim is explicitly false

- **WHEN** the userinfo response has `email_verified: false`
- **THEN** the callback refuses the sign-in

#### Scenario: The claim is explicit

- **WHEN** the userinfo response has `email_verified: true`
- **THEN** the address may link an account, admit a domain or match an invitation
