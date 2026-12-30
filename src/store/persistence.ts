/**
 * What this browser keeps, and whether it changed.
 *
 * The persisted slice is the workspace and this browser's own reading of it: a saved filter, a
 * collapsed column, a favourite board. View state — a selection, a filter, a multi-select — is not
 * here, because it is where a person is rather than a fact about the work.
 *
 * `persistedEqual` is the gate `persist` calls on every `set`: every value in the slice is
 * immutable, so reference equality is the cheap and correct test, and a selection change does not
 * re-serialize the workspace.
 */

import { createJSONStorage, type PersistStorage } from 'zustand/middleware'
import type { Store } from '../store'
import { repository } from './backend'

/** The key the workspace lives under. Named once: the boot check reads it before the store does. */
export const PERSIST_KEY = 'kanbantoolkit-state-v3'

/**
 * The slice of state written to localStorage. View-only state (selection, filters, multi-select,
 * boundary focus, a pending confirm) is excluded. Saved filter sets are the deliberate exception:
 * the named sets are a user's data, not a view. While editing, the pre-edit (draft) design
 * substitutes the live one so a reload reverts unsaved layout changes.
 */
export function persistedSlice(s: Store): Partial<Store> {
  const design = s.draft ?? { boards: s.boards, flows: s.flows, lanes: s.lanes, placements: s.placements, boardId: s.boardId }
  return {
    // Whose browser this is: My work reads it, like the users directory it points into.
    meUserId: s.meUserId,
    users: s.users,
    issueTypes: s.issueTypes,
    items: s.items,
    edges: s.edges,
    links: s.links,
    objectives: s.objectives,
    /** The windows objectives are committed for: workspace data, so it rides in the vocabulary. */
    periods: s.periods,
    keyResults: s.keyResults,
    boardTemplates: s.boardTemplates,
    boardCategories: s.boardCategories,
    boardLabels: s.boardLabels,
    boardActivity: s.boardActivity,
    savedFilters: s.savedFilters,
    // The board's own density: this browser's choice, per board, not a fact about the workspace.
    boardDetail: s.boardDetail,
    boardSort: s.boardSort,
    boardGrouping: s.boardGrouping,
    boardDensity: s.boardDensity,
    // The demo's watch list and cursor — this browser's, like a saved filter, and replaced by the
    // account's answer on an instance.
    watchedItemIds: s.watchedItemIds,
    watchStartedAt: s.watchStartedAt,
    inboxReadAt: s.inboxReadAt,
    // Collapsed columns are remembered across reloads.
    collapsedLanes: s.collapsedLanes,
    // The home's shortcuts: this browser's, and only this browser's.
    favouriteBoardIds: s.favouriteBoardIds,
    recentBoards: s.recentBoards,
    boardId: design.boardId,
    boards: design.boards,
    flows: design.flows,
    lanes: design.lanes,
    placements: design.placements,
  }
}

/**
 * The keys a workspace file carries — exactly what `persistedSlice` writes. An import copies only
 * these, so an unknown key in a file (a view flag, a widget hanging off state) can never leak into
 * the store.
 */
export const WORKSPACE_KEYS = [
  'meUserId',
  'users',
  'issueTypes',
  'items',
  'edges',
  'links',
  'objectives',
  'periods',
  'keyResults',
  'boardTemplates',
  'boardCategories',
  'boardLabels',
  'boardActivity',
  'savedFilters',
  'boardDetail',
  'boardSort',
  'boardGrouping',
  'boardDensity',
  'watchedItemIds',
  'watchStartedAt',
  'inboxReadAt',
  'collapsedLanes',
  'favouriteBoardIds',
  'recentBoards',
  'boardId',
  'boards',
  'flows',
  'lanes',
  'placements',
] as const

/** Whether two persisted slices are the same workspace. */
export function persistedEqual(a: Partial<Store>, b: Partial<Store>): boolean {
  return WORKSPACE_KEYS.every((key) => Object.is((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key]))
}

const jsonStorage = createJSONStorage<Partial<Store>>(() => repository.storage)
let lastPersisted: Partial<Store> | undefined

/**
 * Storage that skips a write when the workspace did not change. `persist` calls `setItem` for every
 * `set`, including a selection; the gate is what keeps a click from serializing thousands of cards.
 */
export const gatedStorage: PersistStorage<Partial<Store>> | undefined = jsonStorage && {
  getItem: jsonStorage.getItem,
  setItem: (name, value) => {
    if (lastPersisted && persistedEqual(lastPersisted, value.state)) return
    lastPersisted = value.state
    return jsonStorage.setItem(name, value)
  },
  removeItem: (name) => {
    lastPersisted = undefined
    return jsonStorage.removeItem(name)
  },
}
