# Tasks

## 1. Webhook egress

- [x] 1.1 Add the destination rule for scheme, credentials, loopback, private names and reserved addresses.
- [x] 1.2 Apply it when saving an endpoint and when dispatching, with `ALLOW_PRIVATE_WEBHOOKS` as the opt-in.
- [x] 1.3 Follow redirects manually, recheck each hop, cap the chain and never read the body.
- [x] 1.4 Cover metadata, redirect-inward and local-receiver cases.

## 2. Avatars and exports

- [x] 2.1 Accept same-origin paths and embedded images only; refuse external and protocol-relative addresses.
- [x] 2.2 Load avatars with `no-referrer`.
- [x] 2.3 Document the faithful CSV decision and its trade-off.

## 3. Documents and checks

- [x] 3.1 Update `docs/webhooks.md`, `docs/configure.md` and `docs/security.md`.
- [x] 3.2 Archive the change and run typecheck, lint, tests, spec:validate, scan, portable and smoke:node.
