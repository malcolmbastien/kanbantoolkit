# Proposal

## Why

Three misconfigurations on a self-hosted instance each become an account-takeover path: a development
sign-in door left switched on in production, a forwarded client address believed from any sender, and a
public address whose session cookie is not `Secure`. A fourth is quieter: an OIDC issuer that omits
`email_verified` is currently trusted, so an address nobody vouched for can link accounts, admit a
domain or match an invitation.

## What Changes

- A production process (`NODE_ENV=production`) refuses to start with `AUTH_DEV=1`, and the development
  route answers 404 regardless of the variable. Development runs and the browser suite keep the door.
- `X-Forwarded-For` is believed only when `TRUST_PROXY` says a proxy sets it. Otherwise the address is
  the socket's peer, which is what rate limits and audit hashes read.
- A production instance refuses a non-loopback `http` `PUBLIC_URL`; loopback stays available for a
  trial on the machine. A value that is not a URL is refused too.
- An OIDC address counts as verified only when the issuer says `email_verified: true`. An absent claim
  is not a promise, so the callback refuses it.

Out of scope: changing the password or magic-link doors, adding provider-specific claim mappings, and
pinning a proxy's address range.

## Capabilities

### New Capabilities

- `auth-access`: what an instance refuses at boot, which address a request is counted from, and when an
  issuer's address is trusted.

### Modified Capabilities

_None._

## Impact

- `server/config.ts`, `server/index.node.ts`, `server/client-ip.ts`, `server/auth/oauth.ts`
- `server/client-ip.test.ts`, `server/config.test.ts`, `server/auth.test.ts`
- `compose.yaml`, `.github/workflows/ci.yml`
- `docs/configure.md`, `docs/tls.md`
