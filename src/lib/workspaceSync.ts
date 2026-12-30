/**
 * What this browser and the account agree about the workspace.
 *
 * Two directions, and they are not the same question:
 *
 * - **Down**: if the account has a workspace, this is the one to show. It arrives through the file
 *   import's own action, so validation and whitelisting are the same code, and it replaces rather
 *   than merges — a half-merged workspace is worse than either half.
 * - **Up**: if the account has nothing and this browser has boards, the person is offered a copy
 *   once. Offered, never taken: the browser's workspace is the one they have been working in.
 *
 * Neither direction runs over edits that have not been sent. The queue is the record of work
 * accepted here, and adopting a server workspace on top of it would write over exactly that.
 */

import { create } from 'zustand'
import { PERSIST_VERSION, useStore } from '@/store'
import { noteStructureRev } from './structure'
import { noteVocabularyRev, pendingVocabularyDocument, scheduleVocabularyWrite, vocabularyChanged } from './vocabularySync'
import { useAuth } from './auth'
import type { VocabularyDocument } from './vocabularySync'
import { isDemoWorkspace } from './demo'
import { personFor } from './identity'
import { queue } from './queue'

/**
 * What this client can render.
 *
 * Deliberately its own number rather than the server's: this one says what the app understands, the
 * server's says what it produces, and the disagreement between them is the thing worth refusing.
 */
export const WORKSPACE_SCHEMA = 1

interface WorkspaceSync {
  /** Whether the offer to copy this workspace up is on screen. */
  offer: boolean
  busy: boolean
  error?: string
}

export const useWorkspaceSync = create<WorkspaceSync>(() => ({ offer: false, busy: false }))

const ASKED = 'kanbantoolkit-import-asked:'

function asked(userId: string): boolean {
  try {
    return localStorage.getItem(ASKED + userId) === '1'
  } catch {
    return false
  }
}

/** The vocabulary a workspace answer carries, in the document's own shape. */
function spokenBy(body: Record<string, unknown>): VocabularyDocument {
  const list = <T>(key: string): T[] => (Array.isArray(body[key]) ? (body[key] as T[]) : [])
  return {
    issueTypes: list('issueTypes'),
    boardTemplates: list('boardTemplates'),
    boardCategories: list('boardCategories'),
    boardLabels: list('boardLabels'),
    periods: list('periods'),
    objectives: list('objectives'),
    keyResults: list('keyResults'),
  }
}

function remember(userId: string): void {
  try {
    localStorage.setItem(ASKED + userId, '1')
  } catch {
    // A full disk only means the question is asked again.
  }
}

export type AccountLoad = 'adopted' | 'offered' | 'held' | 'empty' | 'mismatch' | 'gone' | 'failed'

/**
 * Settle what this browser should be showing, given the account.
 *
 * Returns what it decided, so a caller — and a test — can see the choice rather than infer it from
 * the screen.
 */
export async function reflectAccount(userId: string): Promise<AccountLoad> {
  if (queue.size() > 0) return 'held'

  // Words this browser has edited but the server has not been told about yet. Adoption replaces
  // the store wholesale, so they are captured before the import and put back on top of it (below):
  // overwriting them would lose the edit before its debounced write ever fires, and the next write
  // would then send the server's older words back over the server.
  const pendingWords = () => pendingVocabularyDocument(userId)

  let body: Record<string, unknown>
  try {
    const response = await fetch('/api/workspace', { headers: { accept: 'application/json' } })
    if (response.status === 404) {
      // The account is not in this instance's workspace: the workspace was deleted, or this person
      // was removed from it. There is no second one to join by asking — an administrator invites
      // somebody in — so the notice says where they stand and nothing more.
      useWorkspaceSync.setState({
        offer: false,
        error: 'This account is not in this instance’s workspace — it was removed, or the workspace was deleted. What you see is this browser’s own copy.',
      })
      return 'gone'
    }
    if (!response.ok) return 'failed'
    body = (await response.json()) as Record<string, unknown>
  } catch {
    return 'failed'
  }

  if (body.schema !== WORKSPACE_SCHEMA) {
    useWorkspaceSync.setState({
      offer: false,
      error: 'This account’s workspace is a shape this version of the app cannot read.',
    })
    return 'mismatch'
  }

  const rev = typeof body.structureRev === 'number' ? body.structureRev : null
  // The words have their own revision, read from the same answer: two documents, two counters.
  const vocabularyRev = typeof body.vocabularyRev === 'number' ? body.vocabularyRev : null
  const boards = Array.isArray(body.boards) ? body.boards : []
  if (boards.length === 0) {
    // An account whose workspace is empty is a workspace with nothing in it — a fresh instance — and
    // that is what it shows. The one exception is a browser that holds a *real* workspace from
    // before the account existed: that one is offered a copy rather than replaced by emptiness.
    const local = useStore.getState()
    const localDemo = isDemoWorkspace({ boards: local.boards, flows: local.flows, lanes: local.lanes, items: local.items, placements: local.placements })
    if (local.boards.length > 0 && !localDemo && !asked(userId)) {
      useWorkspaceSync.setState({ offer: true, error: undefined })
      // The browser's design and words are being offered, not adopted: record the *server's* empty
      // documents as the ones already sent, so a board or a type made while the offer stands still
      // reaches the account, and so a reload does not leave them behind as “already synced”.
      noteStructureRev(rev, {
        boards: Array.isArray(body.boards) ? body.boards : [],
        flows: Array.isArray(body.flows) ? body.flows : [],
        lanes: Array.isArray(body.lanes) ? body.lanes : [],
        placements: Array.isArray(body.placements) ? body.placements : [],
      })
      noteVocabularyRev(vocabularyRev, spokenBy(body))
      return 'offered'
    }
    // The account's workspace is empty, and empty is what it shows — its people included, because
    // the roster is where an assignee and an author point.
    const editedWords = pendingWords()
    useStore.getState().importWorkspace({ ...body }, PERSIST_VERSION, { allowEmpty: true })
    const account = useAuth.getState().user
    useStore.getState().setUser(personFor(account, useStore.getState().users)?.id)
    noteStructureRev(rev)
    // What the server said it holds, which on a fresh instance is no words at all. The app's own
    // vocabulary then differs, and the watcher sends it — a new workspace needs its issue types
    // before a parent can be recognised, or a card could not be put under an initiative.
    noteVocabularyRev(vocabularyRev, spokenBy(body))
    // Words edited while the read was in flight come back on top of the adoption, based on the
    // revision just read: the watcher then sends them, and nothing typed in the meantime is lost.
    if (editedWords && JSON.stringify(editedWords) !== JSON.stringify(spokenBy(body))) {
      useStore.setState({
        issueTypes: editedWords.issueTypes,
        boardTemplates: editedWords.boardTemplates,
        boardCategories: editedWords.boardCategories,
        boardLabels: editedWords.boardLabels,
        periods: editedWords.periods,
        objectives: editedWords.objectives,
        keyResults: editedWords.keyResults,
      })
      scheduleVocabularyWrite()
    }
    // A fresh instance keeps no words of its own, and the app merges its built-in types in so a
    // card can be made at all. Those types are a change the server has not heard yet: send them,
    // or a parent cannot be recognised as an initiative on the instance.
    if (vocabularyRev !== null && vocabularyChanged()) scheduleVocabularyWrite()
    useWorkspaceSync.setState({ offer: false, error: undefined })
    return 'empty'
  }

  // The account's workspace is the one to show. `schema` and `meUserId` are the server's, not the
  // workspace's: the browser decides who its person is, and the import's whitelist is what decides
  // which keys the store may take.
  const { schema: _schema, meUserId: _me, structureRev: _rev, vocabularyRev: _vocabularyRev, ...slice } = body
  const editedWords = pendingWords()
  useStore.getState().importWorkspace(slice, PERSIST_VERSION)

  // One rule for which person an account is here — the same one "My work" and the author of a
  // change read, so the three cannot disagree about who just adopted this workspace.
  const account = useAuth.getState().user
  useStore.getState().setUser(personFor(account, useStore.getState().users)?.id)

  // The design just read is the one the next design write is based on, and the words just read are
  // the ones the next vocabulary write is based on.
  noteStructureRev(rev)
  noteVocabularyRev(vocabularyRev, spokenBy(body))
  // As on a fresh instance: words edited while the read was in flight go back on top of the
  // adoption, so the debounced write sends them against the revision just read.
  if (editedWords && JSON.stringify(editedWords) !== JSON.stringify(spokenBy(body))) {
    useStore.setState({
      issueTypes: editedWords.issueTypes,
      boardTemplates: editedWords.boardTemplates,
      boardCategories: editedWords.boardCategories,
      boardLabels: editedWords.boardLabels,
      periods: editedWords.periods,
      objectives: editedWords.objectives,
      keyResults: editedWords.keyResults,
    })
    scheduleVocabularyWrite()
  }
  useWorkspaceSync.setState({ offer: false, error: undefined })
  return 'adopted'
}

/** Copy the browser's workspace to the account. `false` means it stayed where it was. */
export async function copyToAccount(userId: string, workspace: Record<string, unknown>): Promise<boolean> {
  useWorkspaceSync.setState({ busy: true, error: undefined })

  try {
    const response = await fetch('/api/workspace/import', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(workspace),
    })

    if (!response.ok) {
      const message =
        response.status === 409
          ? 'This workspace already has boards to import into.'
          : response.status === 403
            ? 'You are not a member of this workspace.'
            : 'The workspace could not be copied.'
      useWorkspaceSync.setState({ busy: false, error: message })
      return false
    }

    const answer = (await response.json().catch(() => null)) as { structureRev?: number; vocabularyRev?: number } | null
    // The copy created the design and the words, so their revisions are where this browser's next
    // writes start. An import replaces the vocabulary, so its revision begins again at zero.
    if (typeof answer?.structureRev === 'number') noteStructureRev(answer.structureRev)
    noteVocabularyRev(typeof answer?.vocabularyRev === 'number' ? answer.vocabularyRev : null)
    remember(userId)
    useWorkspaceSync.setState({ busy: false, offer: false })
    return true
  } catch {
    useWorkspaceSync.setState({ busy: false, error: 'The server could not be reached.' })
    return false
  }
}

/** Not now. Asked once, per account. */
export function declineImport(userId: string): void {
  remember(userId)
  useWorkspaceSync.setState({ offer: false })
}
