# Tasks

## 1. Boot refusals

- [x] 1.1 Refuse `AUTH_DEV=1` in production in `server/index.node.ts` and make the route answer 404.
- [x] 1.2 Refuse a non-loopback http `PUBLIC_URL`, and a malformed one, in production.
- [x] 1.3 Keep development and the browser suite working; update the image CI to say `development` where it uses the dev door.

## 2. Address trust

- [x] 2.1 Read the socket peer by default and `X-Forwarded-For` only with `TRUST_PROXY`.
- [x] 2.2 Cover direct vs trusted-proxy addressing with tests.

## 3. OIDC verification

- [x] 3.1 Treat only `email_verified: true` as verified, and cover absent/false/true.

## 4. Documents and checks

- [x] 4.1 Document `TRUST_PROXY`, the production refusals and the OIDC rule in `docs/configure.md` and `docs/tls.md`.
- [x] 4.2 Run typecheck, lint, tests, spec:validate, scan, portable and the Node smoke test.
