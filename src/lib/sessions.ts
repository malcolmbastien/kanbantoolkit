/**
 * Where a person is signed in — the list, and the ways out of it.
 *
 * Kept beside `auth.ts` rather than in it: signing in is part of the app's first paint, and a
 * profile dialog is not. Only the profile imports this, so only the profile carries it.
 */

import { apiFetch, apiFetchOrUndefined } from './api'
import { useAuth } from './auth'

/** One of this person's sessions, as the server describes it. */
export interface SessionInfo {
  /** The session's public name — never the token's fingerprint. */
  id: string
  device: string
  createdAt: string
  lastSeenAt?: string
  expiresAt: string
  /** Whether this is the browser reading the list. */
  current: boolean
}

/** Where this person is signed in. Empty when there is no server, like everything else here. */
export async function mySessions(): Promise<SessionInfo[]> {
  const body = await apiFetchOrUndefined<{ sessions: SessionInfo[] }>('/api/me/sessions')
  return body?.sessions ?? []
}

/** End one session. `false` when the server could not be asked. */
export async function revokeSession(id: string): Promise<boolean> {
  try {
    await apiFetch(`/api/me/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' })
    return true
  } catch {
    return false
  }
}

/**
 * End every session, this one included. The local state is cleared only when the server agreed —
 * a sign-out that silently failed would leave a browser presenting a credential it thinks is gone.
 */
export async function signOutEverywhere(): Promise<boolean> {
  try {
    await apiFetch('/api/me/signout-everywhere', { method: 'POST' })
  } catch {
    return false
  }
  useAuth.setState({ user: null })
  return true
}
