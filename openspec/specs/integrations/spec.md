## Purpose

Defines where the instance may send a webhook and which profile pictures it accepts, so an
administrator-supplied address cannot reach the instance's own network or report its readers.

## Requirements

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

### Requirement: Redirects are checked hop by hop

A webhook delivery SHALL follow at most three redirects, SHALL reapply the destination rule to every
`Location`, and SHALL refuse the delivery when a redirect points at a refused destination. The
response body SHALL NOT be read.

#### Scenario: A redirect inward

- **WHEN** a public receiver answers `302` with `Location: http://127.0.0.1:8787/api/admin`
- **THEN** the delivery fails and no request is sent to that address

### Requirement: A profile picture is same-origin or embedded

A stored profile picture SHALL be either a path on this instance (a single leading `/`, not `//`) or
a base64 `data:` image of type png, jpeg or webp no larger than 256 KB. A scheme such as
`javascript:`, a protocol-relative address, and an external `http` or `https` address SHALL be
refused.

#### Scenario: An external tracker

- **WHEN** a person saves `https://tracker.example/me.png` as their picture
- **THEN** the save is refused

#### Scenario: An embedded image

- **WHEN** a person saves a 100 KB base64 png
- **THEN** it is stored and rendered

### Requirement: A picture loads without a referrer

A rendered profile picture SHALL be requested with `referrerPolicy="no-referrer"` and without
credentials.

#### Scenario: Rendering an avatar

- **WHEN** a person's avatar is drawn beside their name
- **THEN** the image request carries no referrer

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
