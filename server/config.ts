/**
 * Configuration, read the same way wherever it arrives.
 *
 * On Cloudflare this is the binding object; on a self-hosted machine it is `process.env`. Neither
 * shape is read directly by a route, so a self-hoster configures a provider list with environment
 * variables and nothing else — which is the whole point of R2 in task 117.
 */

export interface Provider {
  id: string
  label: string
  authorizeEndpoint: string
  tokenEndpoint: string
  userinfoEndpoint: string
  clientId: string
  clientSecret: string
  scope: string
}

type Settings = Record<string, string | undefined>

/** The host of a URL, for naming an issuer nobody gave a label to. */
function hostOf(url: string): string {
  try {
    return new URL(url).host
  } catch {
    return 'your identity provider'
  }
}

function settings(env: unknown): Settings {
  return (env ?? {}) as Settings
}

function value(env: unknown, key: string): string | undefined {
  const raw = settings(env)[key]
  return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined
}

/**
 * Whether this process is a served instance rather than a development run.
 *
 * The image sets `NODE_ENV=production` (the Dockerfile, and therefore Compose), and a self-hosted
 * unit sets it too — docs/install.md shows the line. It is deliberately the only signal: treating
 * anything that is not `development` as production would make `npm run server` refuse on a laptop.
 */
export function isProduction(env: unknown): boolean {
  return (value(env, 'NODE_ENV') ?? '').toLowerCase() === 'production'
}

/**
 * Values this project publishes: the default Compose used to ship, the fallback this file used to
 * carry, and the string the install guide once asked an operator to paste. None of them is a secret,
 * and an address hash keyed with one has its key in the repository — the table remembers a hash and
 * anyone can compute the same hash for an address they suspect.
 */
const PUBLISHED_SALTS = new Set(['change-me', 'kanbantoolkit', 'replace-with-a-secret'])

/** A configured salt worth using, or nothing. A published placeholder is not a secret. */
function usableSalt(env: unknown): string | undefined {
  const configured = value(env, 'ERROR_SALT')
  if (!configured) return undefined
  return PUBLISHED_SALTS.has(configured.toLowerCase()) ? undefined : configured
}

/**
 * What is wrong with the salt, or nothing.
 *
 * `server/index.node.ts` asks before it opens the database, so a misconfigured instance stops with
 * one clear line rather than collecting reports it cannot keep anonymous. A development run is told
 * too, and starts anyway (see `salt`).
 */
export function saltProblem(env: unknown): string | undefined {
  if (usableSalt(env)) return undefined
  const configured = value(env, 'ERROR_SALT')
  return configured
    ? `ERROR_SALT is "${configured}", a value this project publishes as a placeholder. Set it to a secret`
    : 'ERROR_SALT is not set. Set it to a secret (docs/configure.md)'
}

/** The salt this process made for itself, when the operator did not give it one. */
let generatedSalt: string | undefined

/**
 * Mixed into the stored address hash, so the table holds a hash rather than a person's address.
 *
 * A configured secret is used as given. Anything else — unset, blank, or one of the placeholders this
 * project publishes — is refused by an instance, so no published value can become a deployment's key
 * unnoticed. A development run still starts: it gets a random salt for the process, which means the
 * worst case is that a restart detaches yesterday's rate-limit counts from today's.
 */
export function salt(env: unknown): string {
  const configured = usableSalt(env)
  if (configured) return configured
  if (isProduction(env)) {
    const problem = saltProblem(env)
    if (problem) throw new Error(problem)
  }
  generatedSalt ??= randomSalt()
  return generatedSalt
}

/** Thirty-two random bytes, in hex: unguessable, and short enough to sit in an environment line. */
function randomSalt(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}

/** A configured origin, or why the value is not one. */
function parsePublicOrigin(configured: string): { origin?: string; problem?: string } {
  let url: URL
  try {
    url = new URL(configured)
  } catch {
    return { problem: `PUBLIC_URL is "${configured}", which is not a URL` }
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return { problem: 'PUBLIC_URL must use http or https' }
  }
  if (url.username || url.password) {
    return { problem: 'PUBLIC_URL must not carry a username or password' }
  }
  if (url.pathname !== '/' || url.search || url.hash) {
    return { problem: 'PUBLIC_URL must be an origin with no path, query or fragment' }
  }
  return { origin: url.origin }
}

/**
 * Where this instance is, as the outside world sees it. A redirect URI has to match what was
 * registered with the provider, and behind a proxy the request's own origin is not that address.
 * Only a valid origin counts; a malformed or path-bearing value is treated as unset.
 */
export function publicBase(env: unknown): string | undefined {
  const configured = value(env, 'PUBLIC_URL')
  return configured ? parsePublicOrigin(configured).origin : undefined
}

/**
 * The address outward links are built from. A production process uses only its configured origin:
 * trusting the request host there lets a caller put its own domain in an email or redirect. The
 * request-derived fallback is for local development and tests only.
 */
export function publicUrl(env: unknown, request: Request): string {
  const configured = publicBase(env)
  if (configured) return configured
  if (isProduction(env)) throw new Error('PUBLIC_URL is required in production')
  return new URL(request.url).origin
}

/**
 * Whether this instance is served over https *as configured*, rather than as the request happened
 * to arrive. Behind a proxy the request is http and the browser is not, and the cookie has to be
 * issued for the browser.
 */
export function httpsConfigured(env: unknown): boolean {
  return publicBase(env)?.startsWith('https://') ?? false
}

/**
 * The development identity switch. It is off unless it is asked for by name, so an instance that
 * is merely running locally is not an instance anyone can walk into.
 *
 * A production process refuses it outright (see `devAuthProblem`), and answers 404 regardless: a
 * door with no lock is a local trial's convenience, never a served instance's sign-in.
 */
export function devAuth(env: unknown): boolean {
  return value(env, 'AUTH_DEV') === '1' && !isProduction(env)
}

/** What is wrong with asking for the development door on a served instance, or nothing. */
export function devAuthProblem(env: unknown): string | undefined {
  if (!isProduction(env) || value(env, 'AUTH_DEV') !== '1') return undefined
  return 'AUTH_DEV=1 is a sign-in with no lock, and this is a production instance. Unset AUTH_DEV'
}

/**
 * Whether a reverse proxy stands in front of this instance.
 *
 * `X-Forwarded-For` is written by whoever sends the request, so trusting it without a proxy in
 * front lets anybody claim any address — and the address is what rate limits and audit hashes are
 * keyed on. Off by default: the socket's peer is the truth. Set `TRUST_PROXY=1` only when a proxy
 * you control sets the header.
 */
export function trustProxy(env: unknown): boolean {
  const configured = (value(env, 'TRUST_PROXY') ?? '').toLowerCase()
  return configured === '1' || configured === 'true' || configured === 'yes' || configured === 'on'
}

/** Whether a host is this machine, which is allowed to speak plain http. */
function loopbackHost(host: string): boolean {
  const bare = host.replace(/^\[|\]$/g, '').toLowerCase()
  return bare === 'localhost' || bare === '127.0.0.1' || bare === '::1' || bare.endsWith('.localhost')
}

/**
 * What is wrong with the configured public address, or nothing.
 *
 * The session cookie is `Secure` only when `PUBLIC_URL` is https (see `session.ts`), and a
 * non-loopback http address in production therefore hands out a cookie any network reader can
 * replay. A localhost trial is exempt: it cannot be reached from another machine, and https on it
 * is more ceremony than the trial needs.
 */
export function publicUrlProblem(env: unknown): string | undefined {
  if (!isProduction(env)) return undefined
  const raw = value(env, 'PUBLIC_URL')
  if (!raw) {
    return 'PUBLIC_URL is required in production so authentication, invitation and mail links have one canonical origin instead of the request host'
  }
  const parsed = parsePublicOrigin(raw)
  if (parsed.problem) return parsed.problem
  const url = new URL(parsed.origin!)
  if (url.protocol === 'http:' && !loopbackHost(url.hostname)) {
    return `PUBLIC_URL is "${raw}" over http, so the session cookie is not Secure. Serve it over https, or terminate TLS in front of this instance and set PUBLIC_URL to the https address`
  }
  return undefined
}

/**
 * The provider this instance offers: the operator's own OIDC issuer.
 *
 * There is no vendor in this file, and that is the point. A team that runs Kanban Toolkit already has an
 * identity provider — Google Workspace, Entra, Keycloak, authentik — and each of them speaks OIDC.
 * Naming two of them here would have meant a third and a fourth later, a table of endpoints to keep
 * current, and a deployment that cannot use the provider it actually has.
 *
 * A provider with no client id or secret is simply absent, so an instance with none configured is a
 * valid instance: the board still runs, and the sign-in surface says in words that it has no way in
 * rather than drawing a button that cannot work. (Task 154 adds the password and magic-link doors
 * beside this one.)
 */
export function providers(env: unknown): Provider[] {
  const list: Provider[] = []

  const oidc = {
    clientId: value(env, 'AUTH_OIDC_CLIENT_ID'),
    clientSecret: value(env, 'AUTH_OIDC_CLIENT_SECRET'),
    authorizeEndpoint: value(env, 'AUTH_OIDC_AUTHORIZE_ENDPOINT'),
    tokenEndpoint: value(env, 'AUTH_OIDC_TOKEN_ENDPOINT'),
    userinfoEndpoint: value(env, 'AUTH_OIDC_USERINFO_ENDPOINT'),
  }
  if (oidc.clientId && oidc.clientSecret && oidc.authorizeEndpoint && oidc.tokenEndpoint && oidc.userinfoEndpoint) {
    list.push({
      id: 'oidc',
      // The operator's own words, or the issuer's host: "login.example.com" says more than
      // "your provider" when somebody has two of them open.
      label: value(env, 'AUTH_OIDC_LABEL') ?? hostOf(oidc.authorizeEndpoint),
      authorizeEndpoint: oidc.authorizeEndpoint,
      tokenEndpoint: oidc.tokenEndpoint,
      userinfoEndpoint: oidc.userinfoEndpoint,
      clientId: oidc.clientId,
      clientSecret: oidc.clientSecret,
      scope: value(env, 'AUTH_OIDC_SCOPE') ?? 'openid email profile',
    })
  }

  return list
}

/**
 * The name a workspace is created with, when the installation does not choose one.
 *
 * One instance is one team (task 163), so the name belongs to the installation rather than to a
 * person filling in a form: `WORKSPACE_NAME` is set once, beside the port and the database path.
 */
export const DEFAULT_WORKSPACE_NAME = 'Kanban Toolkit'

/**
 * Where this project's own site is, for the two pages the app links to.
 *
 * The terms and the privacy notice on an instance are the **project's**, not the operator's: they
 * describe the software and this project's site, and both say so. So the sign-in surface links them
 * only when the deployment knows where they live — `PROJECT_URL` — and says whose policies apply
 * without a link when it does not. A link to a domain nobody serves is worse than a sentence.
 */
export function projectUrl(env: unknown): string | undefined {
  const configured = value(env, 'PROJECT_URL')
  if (!configured) return undefined
  try {
    const url = new URL(configured)
    return url.protocol === 'https:' || url.protocol === 'http:' ? configured.replace(/\/+$/, '') : undefined
  } catch {
    return undefined
  }
}

/** What this deployment calls the team it is for. */
export function workspaceName(env: unknown): string {
  return (value(env, 'WORKSPACE_NAME') ?? DEFAULT_WORKSPACE_NAME).slice(0, 120)
}

/** The project's private vulnerability reporting channel, used when an operator does not override it. */
export const DEFAULT_SECURITY_CONTACT = 'https://github.com/malcolmbastien/kanbantoolkit/security/advisories/new'

/** The project's public security policy, used when an operator does not override it. */
export const DEFAULT_SECURITY_POLICY_URL = 'https://kanbantoolkit.com/security/'

/** A value safe to place on a single `security.txt` line: no newlines, bounded length. */
function headerLine(raw: string): string {
  return raw.replace(/[\r\n]+/g, ' ').trim().slice(0, 500)
}

/**
 * Where a vulnerability report about this instance goes. A self-hoster can point it at their own
 * private channel; without one it goes to the project's GitHub advisory inbox.
 */
export function securityContact(env: unknown): string {
  const configured = value(env, 'SECURITY_CONTACT')
  return configured ? headerLine(configured) || DEFAULT_SECURITY_CONTACT : DEFAULT_SECURITY_CONTACT
}

/**
 * Where the security policy lives for an instance. An operator can set it explicitly, or point it
 * at the project's own site with `PROJECT_URL`; the public project policy is the fallback.
 */
export function securityPolicyUrl(env: unknown): string {
  const configured = value(env, 'SECURITY_POLICY_URL')
  if (configured) return headerLine(configured) || DEFAULT_SECURITY_POLICY_URL
  const project = projectUrl(env)
  return project ? `${project}/security/` : DEFAULT_SECURITY_POLICY_URL
}
