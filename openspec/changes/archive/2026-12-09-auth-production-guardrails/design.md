# Design

## Context

`server/config.ts` already refuses a missing or published `ERROR_SALT` in production, before the
database opens. The same seam is the right place for the other boot-time refusals. The Node entry
currently reads `X-Forwarded-For` unconditionally, and `server/auth/oauth.ts` treats an absent
`email_verified` as true.

## Goals / Non-Goals

**Goals:**

- Refuse, at boot, the configurations that quietly weaken authentication.
- Keep one address rule for rate limits and audit hashes.
- Make email-based trust explicit at the provider boundary.
- Keep a local trial and the browser suite working without ceremony.

**Non-Goals:**

- Adding a new sign-in mechanism.
- Parsing or validating a proxy allowlist; the operator's proxy is trusted by configuration.
- Changing the wording of any sign-in error beyond what it takes to refuse.

## Decisions

- **Refuse, do not warn, in production.** A warning scrolls past in a container log; a process that
  exits names the variable and cannot serve traffic with the weak setting. `devAuth()` also returns
  false in production so the route cannot answer even if a caller bypassed the entry's check.
- **The socket is the fact; the header is a claim.** `clientIpFor` takes both and reads the header only
  when `TRUST_PROXY` is on. The Node entry wraps `fetch` once to keep the peer in a `WeakMap` keyed by
  the request, so no runtime interface changes and the Worker keeps `cf-connecting-ip`.
- **Loopback http is exempt.** `localhost`, `127.0.0.1`, `::1` and `*.localhost` cannot be reached from
  another machine, so a trial does not need TLS to be safe. Everything else over http fails the boot.
- **Explicit verification.** `emailVerified` becomes `raw.email_verified === true`.

## Risks / Trade-offs

- **An issuer that omits the claim now cannot sign anyone in by address.** That is the point: without
  the claim the address is not vouched for. Operators whose issuer omits it must configure the claim,
  or use a provider that sends it. The sign-in failure names the reason.
- **`TRUST_PROXY` must be set behind a proxy.** Without it every request shares the proxy's address,
  which makes rate limits coarse but not bypassable. The TLS guide says so.
- **Pinned base and Actions make upgrades a review.** Dependabot proposes them; the cadence is weekly.

## Migration

No data changes. A deployment that was running with `AUTH_DEV=1` in production will stop on the next
restart and must unset it; a non-loopback http `PUBLIC_URL` must become https. Both are documented in
`docs/configure.md` and `docs/tls.md`.
