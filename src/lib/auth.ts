/**
 * Accounts, from the browser's side.
 *
 * Every call here fails soft. An instance with no server is the static tier, and a board that works
 * offline must not grow a broken sign-in because the API is not there — so "no answer" means "no
 * accounts", which is exactly how the app behaved before task 117.
 */

import { create } from 'zustand'

export interface AuthProvider {
  id: string
  label: string
}

export interface AuthUser {
  id: string
  name: string
  email: string
  /** The person's picture, when they have one. */
  avatarUrl?: string
  /** What they may do in this workspace: viewer | editor | admin. */
  role: string
  /** Whether they may sign in here at all: admin | member. */
  instanceRole: string
}

export interface AuthState {
  providers: AuthProvider[]
  /** The workspace's own name, when an instance answered. Null on the browser-only demo. */
  workspaceName: string | null
  user: AuthUser | null
  /** Which transport the live feed uses here: a socket where the deployment has one, else polling. */
  live: 'socket' | 'poll'
  dev: boolean
  /** Whether any account here has a password — the door exists only when somebody can walk it. */
  password: boolean
  /** Whether this deployment has no accounts yet: the first run, not a sign-in. */
  setup: boolean
  /** Whether this deployment can send a link — a relay is configured. */
  mail: boolean
  /** Where this project's own site is, when the deployment knows: the terms and privacy pages. */
  project: string | null
  /** Whether the instance has been asked what it offers. Until it has, nothing is drawn. */
  loaded: boolean
  /**
   * Whether this build is running on an instance — a server that answered — rather than on a static
   * host. It is what decides whether a workspace is an account's or the browser's, so it is answered
   * by the server rather than guessed from the address.
   */
  instance: boolean
}

const NONE: AuthState = {
  providers: [],
  workspaceName: null,
  user: null,
  live: 'poll',
  dev: false,
  password: false,
  setup: false,
  mail: false,
  project: null,
  loaded: false,
  instance: false,
}

/**
 * Who this instance says you are, in one place.
 *
 * The write path reads it rather than the account control owning it: whether a change is sent is a
 * fact about the session, not about a component.
 */
export const useAuth = create<AuthState>(() => NONE)

async function read<T>(path: string): Promise<T | null> {
  try {
    const response = await fetch(path, { headers: { accept: 'application/json' } })
    if (!response.ok) return null
    return (await response.json()) as T
  } catch {
    return null
  }
}

export async function loadAuth(): Promise<AuthState> {
  const offered = await read<{
    providers?: AuthProvider[]
    workspaceName?: string | null
    dev?: boolean
    password?: boolean
    setup?: boolean
    mail?: boolean
    project?: string | null
  }>('/api/auth/providers')
  if (!offered?.providers) {
    // No instance answered: the static tier. It still has to say so, or a caller waiting on `loaded`
    // would wait for ever — and the demo would never draw.
    useAuth.setState({ ...NONE, loaded: true, instance: false })
    return useAuth.getState()
  }

  const session = await read<{
    user: { id: string; name: string; email: string; avatarUrl?: string } | null
    instanceRole: string | null
    workspaces: Array<{ id: string; role: string }>
    live?: string
  }>('/api/auth/session')

  const next: AuthState = {
    providers: offered.providers,
    workspaceName:
      typeof offered.workspaceName === 'string' && offered.workspaceName.trim()
        ? offered.workspaceName.trim()
        : null,
    live: session?.live === 'socket' ? 'socket' : 'poll',
    user: session?.user
      ? {
          ...session.user,
          instanceRole: session.instanceRole ?? 'member',
          // The role in the workspace this instance has. Data for the interface; the server decides.
          role: session.workspaces[0]?.role ?? 'viewer',
        }
      : null,
    dev: offered.dev === true,
    password: offered.password === true,
    setup: offered.setup === true,
    mail: offered.mail === true,
    project: typeof offered.project === 'string' ? offered.project : null,
    loaded: true,
    // An instance is a deployment with a way in, or somebody already inside it. A static host that
    // answers the question with nothing — no door, no session — is the demo, and the demo has no
    // roles to enforce: every control is offered, because the browser is the whole workspace.
    instance:
      Boolean(session?.user) ||
      (offered.providers?.length ?? 0) > 0 ||
      offered.password === true ||
      offered.setup === true ||
      offered.dev === true,
  }
  useAuth.setState(next)
  return next
}

/**
 * The invitation this page was opened with, if it was opened with one.
 *
 * Read once at load because the app is about to rewrite the URL to its place; the password-reset
 * link's token stays in the address bar until it is spent, so a reload before setting the password
 * still works. Once it is spent or refused the query is removed, so signing out later lands on
 * the ordinary sign-in door rather than replaying a dead link.
 */
let INVITE =
  typeof window === 'undefined' ? undefined : (new URLSearchParams(window.location.search).get('invite') ?? undefined)

export function inviteToken(): string | undefined {
  return INVITE
}

/** Forget the invitation token and remove it from the address bar. */
export function clearInviteToken(): void {
  INVITE = undefined
  removeQueryParam('invite')
}

/** The sign-in or reset link this page was opened with, if it was opened with one. */
export function linkToken(): string | undefined {
  return LINK
}

/** Forget the one-time link and remove it from the address bar. */
export function clearLinkToken(): void {
  LINK = undefined
  removeQueryParam('link')
}

let LINK = typeof window === 'undefined' ? undefined : (new URLSearchParams(window.location.search).get('link') ?? undefined)

function removeQueryParam(name: string): void {
  if (typeof window === 'undefined') return
  const url = new URL(window.location.href)
  if (!url.searchParams.has(name)) return
  url.searchParams.delete(name)
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`)
}

/**
 * Ask for a sign-in link.
 *
 * The answer is always the same, whatever the server decided — that is the point of the flow, so the
 * client says "if that address has an account" and never confirms one.
 */
export async function requestLink(email: string): Promise<void> {
  try {
    await fetch('/api/auth/link', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email }),
    })
  } catch {
    // The sentence is the same whether the request worked or not: nothing here tells an address apart.
  }
}

/** Spend the link in the address bar. `null` means it is used, expired, or was never one. */
export async function consumeLink(token: string): Promise<{ user: AuthUser; reset: boolean } | null> {
  try {
    const response = await fetch(`/api/auth/link/${encodeURIComponent(token)}`, { method: 'POST' })
    if (!response.ok) return null
    return (await response.json()) as { user: AuthUser; reset: boolean }
  } catch {
    return null
  }
}

/** Set a password for the signed-in account. Returns the refusal's sentence, or nothing on success. */
export async function changePassword(password: string): Promise<string | undefined> {
  try {
    const response = await fetch('/api/me/password', {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password }),
    })
    if (response.ok) return undefined
    const body = (await response.json().catch(() => null)) as { error?: string } | null
    return body?.error ?? 'That could not be saved.'
  } catch {
    return 'The server could not be reached.'
  }
}

/** What an invitation link says before anybody accepts it: a masked address, a role, an expiry. */
export async function readInvite(token: string): Promise<{ email: string; role: string } | null> {
  return read<{ email: string; role: string }>(`/api/invite/${encodeURIComponent(token)}`)
}

/**
 * Accept an invitation by choosing a password — the way in for a deployment with no identity provider
 * and no mail (task 154.5). The link is the proof; the account is created with the role it named.
 */
export async function acceptInvite(
  token: string,
  input: { name: string; password: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const response = await fetch(`/api/invite/${encodeURIComponent(token)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    })
    if (response.ok) return { ok: true }
    const body = (await response.json().catch(() => null)) as { error?: string } | null
    return { ok: false, error: body?.error ?? 'That invitation could not be accepted.' }
  } catch {
    return { ok: false, error: 'The server could not be reached.' }
  }
}

/**
 * Leaving for the provider, and coming back to the place that asked — carrying the link, if any,
 * and the choice of how long this browser should stay signed in.
 */
export function startSignIn(provider: string, remember = false): void {
  const next = window.location.pathname + window.location.search
  const invite = inviteToken()
  window.location.assign(
    `/api/auth/start?provider=${encodeURIComponent(provider)}&next=${encodeURIComponent(next)}` +
      (invite ? `&invite=${encodeURIComponent(invite)}` : '') +
      (remember ? '&remember=1' : ''),
  )
}

export async function signOut(): Promise<void> {
  try {
    await fetch('/api/auth/signout', { method: 'POST' })
  } catch {
    // A server that is not there holds no session to end.
  }
  useAuth.setState({ user: null })
}

/**
 * The first run: the account that administers a fresh instance.
 *
 * Answers with the sentence the server gave when it refuses, because there is nothing useful to say
 * on the client about a password that is too short or an instance that already has an account.
 */
export async function setupInstance(input: { name: string; email: string; password: string }): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    const response = await fetch('/api/auth/setup', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    })
    if (response.ok) return { ok: true }
    const body = (await response.json().catch(() => null)) as { error?: string } | null
    return { ok: false, error: body?.error ?? 'That could not be created.' }
  } catch {
    return { ok: false, error: 'The server could not be reached.' }
  }
}

/**
 * The password door.
 *
 * The session cookie is the answer, exactly as it is for a provider; this only reports whether the
 * instance accepted the address and the password, and the caller reloads the session to draw.
 */
export async function passwordSignIn(email: string, password: string, remember = false): Promise<boolean> {
  try {
    const response = await fetch('/api/auth/password', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email, password, ...(remember ? { remember: true } : {}) }),
    })
    return response.ok
  } catch {
    return false
  }
}

/** The development identity switch, for the tests and for an instance with no provider yet. */
export async function devSignIn(email: string, name?: string, remember = false): Promise<AuthUser | null> {
  try {
    const response = await fetch('/api/auth/dev', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        email,
        name,
        ...(inviteToken() ? { invite: inviteToken() } : {}),
        ...(remember ? { remember: true } : {}),
      }),
    })
    if (!response.ok) return null
    return ((await response.json()) as { user: AuthUser }).user
  } catch {
    return null
  }
}
