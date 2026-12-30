/**
 * The workspace's words, kept on the server.
 *
 * Issue types, board templates, objectives and key results are whole-list edits with no position of
 * their own, so they travel as one document under one revision — beside the board design and
 * deliberately not inside it: a lane moving and a type being renamed are unrelated acts, and one
 * counter would refuse the second for no reason.
 *
 * This is the client half. It watches the lists the document is made of, sends what they say a
 * moment after they stop changing, and keeps the revision the server answered. Four rules keep it
 * honest:
 *
 *   - **the edit is the write.** Not sign-out, not a save button: a rename typed a letter at a time
 *     is one write 700 ms after the last letter, and a reload in between loses nothing that was not
 *     still being typed.
 *   - **adoption sets the revision.** A browser that has not been told which revision it holds does
 *     not write: the static app has no server, and the demo's words are the browser's own.
 *   - **a refusal is not retried blind.** A 409 means somebody else wrote the words; the answer is
 *     to read theirs — the local edit is dropped, deliberately — not to send ours over theirs.
 *   - **a failed write is not a failed edit.** A refused or unreachable write leaves the local state
 *     true and says why; the next edit sends the whole document again.
 *
 * `savedFilters` and `collapsedLanes` are absent from the document on purpose: a saved filter is one
 * person's way of narrowing a board and a collapsed column is where they left their screen, so they
 * stay in this browser. And there is no auto-archive age in it any more: how long finished work
 * stays on a board is the product's constant (`AUTO_ARCHIVE_DAYS`), not a word the workspace chooses.
 */

import { useEffect } from 'react'
import { create } from 'zustand'
import type { BoardCategory, BoardLabel, BoardTemplate, IssueType, KeyResult, Objective, Period } from '@/domain/types'
import { useStore } from '@/store'
import { useAuth } from './auth'
import { reflectAccount } from './workspaceSync'

/** How long the words must stop changing before they are sent, so a typed rename is one write. */
const DEBOUNCE = 700

interface VocabularyState {
  /** The revision of the words as the server last told us. `null` until an instance has answered. */
  rev: number | null
  /** Why the last write did not land — a role, a malformed document, a server that did not answer. */
  error?: string
  /** The list the refusal named, so the edit that caused it can say so where it was made. */
  field?: string
}

export const useVocabulary = create<VocabularyState>(() => ({ rev: null }))

/** The document, and exactly what it carries. */
export interface VocabularyDocument {
  issueTypes: IssueType[]
  boardTemplates: BoardTemplate[]
  boardCategories: BoardCategory[]
  boardLabels: BoardLabel[]
  /** The windows objectives are committed for — a period is a record, so it travels with the words. */
  periods: Period[]
  objectives: Objective[]
  keyResults: KeyResult[]
}

/**
 * The document as this browser holds it.
 *
 * The lists are the store's own arrays, so nothing is translated on the way out.
 */
export function vocabularyDocument(): VocabularyDocument {
  const state = useStore.getState()
  return {
    issueTypes: state.issueTypes,
    boardTemplates: state.boardTemplates,
    boardCategories: state.boardCategories,
    boardLabels: state.boardLabels,
    periods: state.periods,
    objectives: state.objectives,
    keyResults: state.keyResults,
  }
}

const PENDING_KEY = 'kanbantoolkit-vocabulary-pending-v1'

interface StoredPending {
  userId?: string
  rev: number
  document: VocabularyDocument
}

function storage(): Storage | undefined {
  try {
    return typeof localStorage === 'undefined' ? undefined : localStorage
  } catch {
    return undefined
  }
}

function isVocabularyDocument(value: unknown): value is VocabularyDocument {
  if (!value || typeof value !== 'object') return false
  const document = value as Record<string, unknown>
  return ['issueTypes', 'boardTemplates', 'boardCategories', 'boardLabels', 'periods', 'objectives', 'keyResults'].every((key) =>
    Array.isArray(document[key]),
  )
}

function readPending(): StoredPending | undefined {
  const store = storage()
  if (!store) return undefined
  try {
    const raw = store.getItem(PENDING_KEY)
    if (!raw) return undefined
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return undefined
    const record = parsed as Record<string, unknown>
    if (typeof record.rev !== 'number' || !isVocabularyDocument(record.document)) return undefined
    if (record.userId !== undefined && typeof record.userId !== 'string') return undefined
    return {
      ...(typeof record.userId === 'string' ? { userId: record.userId } : {}),
      rev: record.rev,
      document: record.document,
    }
  } catch {
    // Malformed storage cannot be trusted as an edit.
    return undefined
  }
}

function writePending(pending: StoredPending): void {
  const store = storage()
  if (!store) return
  try {
    store.setItem(PENDING_KEY, JSON.stringify(pending))
  } catch {
    // A full disk leaves the edit in the store; the next change tries again.
  }
}

function clearPending(): void {
  const store = storage()
  if (!store) return
  try {
    store.removeItem(PENDING_KEY)
  } catch {
    // Nothing to clear if storage is unavailable.
  }
}

/**
 * What was last known to be on the server.
 *
 * Held outside React because it is about a conversation with a server, not about a render: adoption
 * sets it to what was just read, a successful write to what was just sent. `null` means "nothing is
 * known to be there", which is also how a refusal asks for the next change to try again.
 */
let lastSent: string | null = null

/**
 * Keep an edit that has not been acknowledged across a reload.
 *
 * The store already keeps the local document; this records that it is unsent and the revision it
 * was based on. A reload that happens inside the debounce, or while the pagehide keepalive write
 * is still in flight, can then tell a real local edit from stale cached words in adoption.
 */
function rememberPending(): void {
  const user = useAuth.getState().user
  const rev = useVocabulary.getState().rev
  if (!user || rev === null) return
  const document = vocabularyDocument()
  const signature = JSON.stringify(document)
  if (signature === lastSent) return
  writePending({ userId: user.id, rev, document })
}

/** One write is on its way: a second would carry the revision the first is about to replace. */
let inFlight = false

let timer: ReturnType<typeof setTimeout> | undefined

/**
 * Adoption answers this: the words just read are the ones the next write is based on.
 *
 * `read` is what the server said it holds, when that differs from what this browser shows after
 * adopting it. A fresh instance answers with no words at all while the app seeds its own, and
 * treating the seed as "already sent" is how a new workspace kept an empty vocabulary on the
 * server — no issue types, so a parent could not be recognised as an initiative.
 */
export function noteVocabularyRev(rev: number | null, read?: VocabularyDocument): void {
  useVocabulary.setState({ rev, error: undefined, field: undefined })
  lastSent = rev === null ? null : JSON.stringify(read ?? vocabularyDocument())
  if (rev !== null) clearPending()
}

/**
 * Has anything the server keeps changed since it was read or written?
 *
 * The watcher's only question. It is asked of the document rather than of the store, so a saved
 * filter or a collapsed column — this device's view state, persisted beside the words — cannot
 * schedule a write.
 */
export function vocabularyChanged(): boolean {
  return JSON.stringify(vocabularyDocument()) !== lastSent
}

/**
 * The local words the server has not been told about, or nothing.
 *
 * Adoption asks this before it replaces the store: an edit whose write has not landed — still in
 * its debounce, or made while the adoption read was in flight — is about to be overwritten by the
 * server's older document, and then lost for good, because the next write would send the adopted
 * words back. After a reload the in-memory baseline is gone, so the persisted pending record is
 * the answer; a record belonging to another account is not ours. `null` lastSent with nothing
 * persisted means there is no acknowledged baseline to measure an edit against: the account's
 * words win, as they should for a browser that was signed out.
 */
export function pendingVocabularyDocument(userId = useAuth.getState().user?.id): VocabularyDocument | undefined {
  const current = vocabularyDocument()
  const signature = JSON.stringify(current)
  // An edit made in this session since adoption is newer than the last acknowledged document.
  if (lastSent !== null && signature !== lastSent) return current
  // After a reload the module's baseline is gone, but the persisted pending write still says what
  // was edited here and was not acknowledged. A different account's pending words are not ours.
  const stored = readPending()
  if (!stored) return undefined
  if (userId && stored.userId && stored.userId !== userId) return undefined
  if (lastSent !== null && signature === lastSent) return undefined
  return stored.document
}

/**
 * Send the document once the edits have settled.
 *
 * The timer is module state rather than an effect's, so a second change replaces the first write
 * instead of racing it: what is sent is the document as it stands when the timer fires.
 */
export function scheduleVocabularyWrite(delay = DEBOUNCE): void {
  rememberPending()
  if (timer !== undefined) clearTimeout(timer)
  timer = setTimeout(() => {
    timer = undefined
    void send()
  }, delay)
  listenForPageHide()
}

/**
 * A pending write must not die with the page.
 *
 * The debounce is memory: reload or close the tab within the window and the edit is simply gone —
 * the words were never sent, and the next load adopts the server's older document over them. The
 * lease release uses the same signal for the same reason (see `lease.ts`): on `pagehide`, send what
 * is pending with `keepalive`, which is the browser's promise to finish the request after unload.
 * The persisted pending document is the second half of the promise: if the request arrives after
 * the next load's read, that load can still re-send the edit against the adopted revision.
 */
let pageHideListening = false

function listenForPageHide(): void {
  if (pageHideListening || typeof window === 'undefined') return
  pageHideListening = true
  window.addEventListener('pagehide', () => flushVocabularyWrite())
}

/** Send a pending write now, for the page going away. Exported for tests. */
export function flushVocabularyWrite(): void {
  if (timer !== undefined) {
    clearTimeout(timer)
    timer = undefined
  }
  rememberPending()
  void send({ keepalive: true })
}

/** Let a pending write go — what unmounting the watcher does, and what a test starts from. */
export function cancelVocabularyWrite(): void {
  if (timer !== undefined) clearTimeout(timer)
  timer = undefined
}

async function send(options: { keepalive?: boolean } = {}): Promise<void> {
  const rev = useVocabulary.getState().rev
  const user = useAuth.getState().user
  // With nobody signed in there is no server to keep the words on, and with no revision known (the
  // static demo, or before an instance has answered) the browser is the whole workspace.
  if (!user || rev === null) return
  if (inFlight) {
    scheduleVocabularyWrite()
    return
  }
  const document = vocabularyDocument()
  const signature = JSON.stringify(document)
  if (signature === lastSent) return

  inFlight = true
  try {
    const response = await fetch('/api/workspace/vocabulary', {
      method: 'PUT',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ rev, ...document }),
      ...(options.keepalive ? { keepalive: true } : {}),
    })

    if (response.status === 409) {
      // Somebody else wrote the words. Theirs are the workspace now: read them, rather than sending
      // ours over theirs. The local edit is dropped here — that is what "a refusal is not retried
      // blind" means — and the screen can say the words moved under it.
      lastSent = null
      clearPending()
      useVocabulary.setState({ rev: null, error: 'Somebody else changed the workspace’s words — reading theirs.' })
      await reflectAccount(user.id)
      return
    }

    if (!response.ok) {
      const answer = (await response.json().catch(() => null)) as
        | { error?: string; field?: string; fields?: string[] }
        | null
      // A refusal is not a lost edit: the state stays true, and the next change sends it again.
      // The field — singular for one bad row, plural for a list the role may not change — is what
      // lets the screen say it beside the control that made it.
      const field = answer?.field ?? answer?.fields?.[0]
      lastSent = null
      useVocabulary.setState({
        error: answer?.error ?? 'The workspace could not save this.',
        ...(field ? { field } : {}),
      })
      return
    }

    const answer = (await response.json()) as { rev: number }
    useVocabulary.setState({ rev: answer.rev, error: undefined, field: undefined })
    // Something landed while this write was in flight: the words are due again, and the revision is
    // the one just answered.
    lastSent = signature
    clearPending()
    if (vocabularyChanged()) scheduleVocabularyWrite()
  } catch {
    // A write that did not reach the server stays in this browser; the next change sends it again,
    // and the persisted pending document keeps it across a reload too.
    lastSent = null
    rememberPending()
  } finally {
    inFlight = false
  }
}

/**
 * Watch the words and keep them on the server. Mounted once, above the app.
 *
 * The lists are selected one by one rather than the whole store: a card moving does not touch
 * the vocabulary, and sending a document because a card moved would bump a revision for nothing.
 */
export function useVocabularySync(): void {
  const signedIn = useAuth((s) => Boolean(s.user))
  const rev = useVocabulary((s) => s.rev)
  const issueTypes = useStore((s) => s.issueTypes)
  const boardTemplates = useStore((s) => s.boardTemplates)
  const boardCategories = useStore((s) => s.boardCategories)
  const boardLabels = useStore((s) => s.boardLabels)
  const periods = useStore((s) => s.periods)
  const objectives = useStore((s) => s.objectives)
  const keyResults = useStore((s) => s.keyResults)

  // Remember an edit synchronously as the store changes, before React's effect debounce runs: a
  // reload can happen on the same tick as the click, and persistence must already be there.
  useEffect(() => {
    listenForPageHide()
    return useStore.subscribe((state, previous) => {
      if (
        state.issueTypes === previous.issueTypes &&
        state.boardTemplates === previous.boardTemplates &&
        state.boardCategories === previous.boardCategories &&
        state.boardLabels === previous.boardLabels &&
        state.periods === previous.periods &&
        state.objectives === previous.objectives &&
        state.keyResults === previous.keyResults
      ) {
        return
      }
      rememberPending()
    })
  }, [])

  useEffect(() => {
    if (!signedIn || rev === null) return
    // Adoption already recorded the document it read: nothing has changed since.
    if (!vocabularyChanged()) return
    scheduleVocabularyWrite()
  }, [signedIn, rev, issueTypes, boardTemplates, boardCategories, boardLabels, periods, objectives, keyResults])
}
