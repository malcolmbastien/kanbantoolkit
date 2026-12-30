import type { Board, BoardBand, BoardCategory, BoardLabel } from './types'

/** The virtual category for boards with no category (or a stale one). Never stored. */
export const UNFILED_CATEGORY = 'unfiled'
export const UNFILED_CATEGORY_NAME = 'Uncategorized'

export interface BoardOrganizationFilters {
  band?: BoardBand | 'all'
  /** `all` or omitted means all categories; `unfiled` means the virtual category. */
  categoryId?: string
  /** Labels are conjunctive: a board must carry every chosen label. */
  labelIds?: string[]
  showArchived?: boolean
}

/** The category a board resolves to: its live category id, else Unfiled. */
export function boardCategoryIdOf(board: Board, categories: readonly BoardCategory[]): string {
  const id = board.boardCategoryId
  return id && categories.some((category) => category.id === id) ? id : UNFILED_CATEGORY
}

export function boardCategoryName(id: string, categories: readonly BoardCategory[]): string {
  if (id === UNFILED_CATEGORY) return UNFILED_CATEGORY_NAME
  return categories.find((category) => category.id === id)?.name ?? UNFILED_CATEGORY_NAME
}

/** Unfiled first, then workspace categories in their stored order. */
export function boardCategoryChoices(categories: readonly BoardCategory[]): Array<{ id: string; name: string }> {
  return [{ id: UNFILED_CATEGORY, name: UNFILED_CATEGORY_NAME }, ...categories]
}

/** A board's live label ids, deduped and in the board's order. */
export function boardLabelIdsOf(board: Board, labels: readonly BoardLabel[]): string[] {
  const live = new Set(labels.map((label) => label.id))
  const seen = new Set<string>()
  const out: string[] = []
  for (const id of board.labelIds ?? []) {
    if (!live.has(id) || seen.has(id)) continue
    seen.add(id)
    out.push(id)
  }
  return out
}

/** Labels prune duplicate and unknown ids, preserving the workspace definition order. */
export function pruneBoardLabelIds(ids: readonly string[] | undefined, labels: readonly BoardLabel[]): string[] {
  const live = new Set(labels.map((label) => label.id))
  return [...new Set(ids ?? [])].filter((id) => live.has(id))
}

export function sameCategoryName(
  name: string,
  categories: readonly BoardCategory[],
  excludeId?: string,
): boolean {
  const key = name.trim().toLowerCase()
  return categories.some((category) => category.id !== excludeId && category.name.trim().toLowerCase() === key)
}

export function sameLabelName(name: string, labels: readonly BoardLabel[], excludeId?: string): boolean {
  const key = name.trim().toLowerCase()
  return labels.some((label) => label.id !== excludeId && label.name.trim().toLowerCase() === key)
}

/** Boards for the home reading: archived visibility, kind, one category and conjunctive labels. */
export function filterHomeBoards(
  boards: readonly Board[],
  categories: readonly BoardCategory[],
  labels: readonly BoardLabel[],
  filters: BoardOrganizationFilters = {},
): Board[] {
  const band = filters.band ?? 'all'
  const category = filters.categoryId ?? 'all'
  const liveLabels = new Set(labels.map((label) => label.id))
  const wantedLabels = [...new Set(filters.labelIds ?? [])].filter((id) => liveLabels.has(id))
  return boards
    .filter((board) => (filters.showArchived ? true : !board.archived))
    .filter((board) => band === 'all' || board.band === band)
    .filter((board) => category === 'all' || boardCategoryIdOf(board, categories) === category)
    .filter((board) => {
      if (wantedLabels.length === 0) return true
      const held = new Set(boardLabelIdsOf(board, labels))
      return wantedLabels.every((id) => held.has(id))
    })
    .sort((a, b) => a.name.localeCompare(b.name))
}
