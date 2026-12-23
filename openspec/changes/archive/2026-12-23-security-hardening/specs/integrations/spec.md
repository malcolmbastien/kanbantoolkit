## MODIFIED Requirements

### Requirement: A webhook destination is public, http or https, and credential-free

A webhook URL SHALL use `http` or `https` and SHALL NOT carry a username or password. It SHALL NOT
name loopback, link-local, private or reserved addresses, `localhost` or a private suffix such as
`.internal` or `.local`. The rule SHALL be applied when an endpoint is created or changed and again
when a delivery is dispatched.

#### Scenario: A metadata address

- **WHEN** an administrator saves a webhook pointing at `169.254.169.254`
- **THEN** the save is refused with a reason

#### Scenario: A row written before the rule

- **WHEN** a due delivery points at a private address
- **THEN** dispatch marks it failed without sending a request

#### Scenario: An explicit local receiver

- **WHEN** `ALLOW_PRIVATE_WEBHOOKS` is enabled and the destination is `http://127.0.0.1:9000/hook`
- **THEN** the delivery is attempted

## ADDED Requirements

### Requirement: The private-network switch never opens metadata

With `ALLOW_PRIVATE_WEBHOOKS` enabled, private and loopback addresses SHALL be allowed; metadata,
link-local, multicast and `0.0.0.0/8` SHALL remain refused. The scheme and credential rules SHALL
NOT be relaxed.

#### Scenario: Metadata with the private switch on

- **WHEN** `ALLOW_PRIVATE_WEBHOOKS` is enabled and the destination resolves to `169.254.169.254` or `fe80::1`
- **THEN** the delivery is still refused

### Requirement: Node resolves and pins webhook addresses

On Node, the server SHALL resolve the hostname before connecting, refuse if any returned address
is denied, and pin the connection to a checked address while keeping the original hostname for
Host and TLS verification. The Cloudflare Worker SHALL keep its documented DNS-pinning limitation.

#### Scenario: DNS rebinding on Node

- **WHEN** a hostname resolves to a public and a private address on Node
- **THEN** the delivery is refused before opening a socket
