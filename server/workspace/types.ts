/**
 * The workspace, as the browser already stores it.
 *
 * `persistedSlice` in `src/store.ts` is the definition, and this mirrors it deliberately: the point
 * of the read is that the store can take the answer without a translation layer, so a field the
 * browser persists and a field the server returns are the same field. Type-only, so nothing from
 * the client reaches a server bundle.
 */

import type { SavedFilter } from '../../src/domain/filters'
import type { BoardRole } from '../../src/domain/roles'
import type {
  Board,
  BoardCategory,
  BoardFlow,
  BoardLabel,
  BoardTemplate,
  Edge,
  Item,
  ItemLink,
  IssueType,
  KeyResult,
  Lane,
  Objective,
  Period,
  Placement,
  User,
} from '../../src/domain/types'

export interface Workspace {
  /** Whose workspace this is. On the server it is the session, never the browser's pointer. */
  meUserId?: string
  users: User[]
  issueTypes: IssueType[]
  items: Item[]
  edges: Edge[]
  links: ItemLink[]
  objectives: Objective[]
  /** The windows objectives are committed for. */
  periods: Period[]
  keyResults: KeyResult[]
  boardTemplates: BoardTemplate[]
  boardCategories?: BoardCategory[]
  boardLabels?: BoardLabel[]
  savedFilters: SavedFilter[]
  /** Collapsed columns, remembered across reloads. */
  collapsedLanes: Record<string, boolean>
  /** The board this workspace opens on. */
  boardId: string
  boards: Board[]
  flows: BoardFlow[]
  lanes: Lane[]
  placements: Placement[]
  /** The caller's effective board role, for each board they may see. Never self-reported by a client. */
  boardRoles?: Record<string, BoardRole>
}

/**
 * The workspace's words: the lists the app authors as one document, apart from the board design.
 *
 * Types, templates, periods, objectives and key results are whole-list edits — a rename is a new
 * array, not a patch — so they travel together under one revision of their own. There is no
 * auto-archive age here: finished work is only ever filed when a person chooses.
 */
export interface Vocabulary {
  issueTypes: IssueType[]
  boardTemplates: BoardTemplate[]
  boardCategories?: BoardCategory[]
  boardLabels?: BoardLabel[]
  /** The windows objectives are committed for — a period is a record now, not a label. */
  periods: Period[]
  objectives: Objective[]
  keyResults: KeyResult[]
}

/** The one workspace's settings row. The workspace is a row like every other entity. */
export const WORKSPACE_ROW = 'workspace'
