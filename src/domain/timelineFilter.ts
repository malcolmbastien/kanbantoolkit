import { STAGE_LABELS } from './lanes'
import type { RollupBucket } from './derive'
import type { TimelineEntry, TimelineGroupInput } from './timelineLayout'
import type { Item } from './types'
import { TIMELINE_NO_CATEGORY, timelineFiltersActive, type TimelineFilters, type TimelineGrouping, type TimelineSort } from './timelineViewConfig'

export * from './timelineViewConfig'

/** Does one entry satisfy every active filter? */
export function timelineEntryMatches(entry: TimelineEntry, filters: TimelineFilters): boolean {
  if (filters.ownerId && !(entry.assignees ?? []).includes(filters.ownerId)) return false
  if (filters.stage && entry.bucket !== filters.stage) return false
  if (filters.boardName && entry.boardName !== filters.boardName) return false
  if (filters.priority && entry.priority !== filters.priority) return false
  if (filters.typeId && entry.itemKind === 'card' && entry.typeId !== filters.typeId) return false
  if (
    filters.categoryId &&
    entry.itemKind === 'initiative' &&
    (entry.categoryId ?? TIMELINE_NO_CATEGORY) !== filters.categoryId
  ) {
    return false
  }
  if (filters.tagId && !(entry.tagIds ?? []).includes(filters.tagId)) return false
  if (filters.warningsOnly && !(entry.warningCount && entry.warningCount > 0)) return false
  if (filters.hideDone && entry.bucket === 'done') return false
  const query = filters.query.trim().toLowerCase()
  if (query) {
    const haystack = [
      entry.title,
      entry.description ?? '',
      entry.boardName ?? '',
      entry.typeName ?? '',
      STAGE_LABELS[entry.bucket],
    ]
      .join(' ')
      .toLowerCase()
    if (!haystack.includes(query)) return false
  }
  return true
}

/**
 * Filter the timeline's swimlane inputs. A matching descendant keeps its swimlane heading as
 * context; non-matching descendants disappear. With no active filter the groups are returned
 * untouched.
 */
export function filterTimelineGroups(groups: TimelineGroupInput[], filters: TimelineFilters): TimelineGroupInput[] {
  if (!timelineFiltersActive(filters)) return groups
  const out: TimelineGroupInput[] = []
  for (const group of groups) {
    const rootMatches = timelineEntryMatches(group.root, filters)
    const children = group.children.filter((child) => timelineEntryMatches(child, filters))
    if (filters.categoryId && !rootMatches) continue
    if (filters.typeId && !children.some((child) => child.itemKind === 'card')) continue
    if (!rootMatches && children.length === 0) continue
    out.push({ ...group, root: group.root, children })
  }
  return out
}

/** Decorate timeline entries with the item fields the filters read. */
export function decorateTimelineEntries(
  groups: TimelineGroupInput[],
  itemsById: ReadonlyMap<string, Item>,
  warningCountOf?: (item: Item) => number,
  warningToneOf?: (item: Item) => 'risk' | 'watch' | undefined,
): TimelineGroupInput[] {
  const decorate = (entry: TimelineEntry): TimelineEntry => {
    const item = itemsById.get(entry.id)
    if (!item) return entry
    return {
      ...entry,
      ...(item.description ? { description: item.description } : {}),
      ...(item.assignees ? { assignees: item.assignees } : {}),
      ...(item.priority ? { priority: item.priority } : {}),
      ...(item.typeId ? { typeId: item.typeId } : {}),
      ...(item.initiativeCategoryId ? { categoryId: item.initiativeCategoryId } : {}),
      ...(item.tagIds?.length ? { tagIds: item.tagIds } : {}),
      ...(warningCountOf ? { warningCount: warningCountOf(item) } : {}),
      ...(warningToneOf && warningToneOf(item) ? { warningTone: warningToneOf(item) } : {}),
    }
  }
  return groups.map((group) => ({
    ...group,
    root: decorate(group.root),
    children: group.children.map(decorate),
  }))
}

/** Count every entry in a group list, headings included. */
export function timelineEntryCount(groups: TimelineGroupInput[]): number {
  return groups.reduce((count, group) => count + 1 + group.children.length, 0)
}


const PRIORITY_RANK: Record<string, number> = { urgent: 0, high: 1, medium: 2, low: 3, none: 4 }
const STAGE_ORDER: RollupBucket[] = ['backlog', 'notStarted', 'committed', 'inProgress', 'done']

const dateKey = (entry: TimelineEntry, sort: TimelineSort): string => {
  const dates = [entry.targetStartDate, entry.targetEndDate, entry.dueDate].filter(Boolean) as string[]
  if (dates.length === 0) return '\uffff'
  if (sort === 'end') return entry.targetEndDate ?? entry.targetStartDate ?? entry.dueDate ?? '\uffff'
  return entry.targetStartDate ?? entry.targetEndDate ?? entry.dueDate ?? '\uffff'
}

export function sortTimelineEntries(
  entries: TimelineEntry[],
  sort: TimelineSort,
  manualOrder: readonly string[] = [],
): TimelineEntry[] {
  if (sort === 'manual') {
    const rank = new Map(manualOrder.map((id, index) => [id, index] as const))
    return entries
      .map((entry, index) => ({ entry, index }))
      .sort(
        (a, b) =>
          (rank.get(a.entry.id) ?? Number.MAX_SAFE_INTEGER) -
            (rank.get(b.entry.id) ?? Number.MAX_SAFE_INTEGER) || a.index - b.index,
      )
      .map(({ entry }) => entry)
  }
  return [...entries].sort((a, b) => {
    if (sort === 'title') return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
    if (sort === 'priority') {
      const rank = PRIORITY_RANK[a.priority ?? 'none'] - PRIORITY_RANK[b.priority ?? 'none']
      return rank || a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
    }
    return dateKey(a, sort).localeCompare(dateKey(b, sort)) || a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
  })
}

/** The label and stable key an entry contributes when grouping by a field other than hierarchy. */
function groupKeyOf(entry: TimelineEntry, grouping: Exclude<TimelineGrouping, 'hierarchy'>): { key: string; label: string; order: number } {
  if (grouping === 'board') {
    return { key: `b:${entry.boardName ?? ''}`, label: entry.boardName ?? 'No board', order: 0 }
  }
  if (grouping === 'owner') {
    const id = entry.assignees?.[0] ?? ''
    return { key: `o:${id}`, label: id ? `owner:${id}` : 'Unassigned', order: id ? 0 : 1 }
  }
  if (grouping === 'stage') {
    return { key: `s:${entry.bucket}`, label: STAGE_LABELS[entry.bucket], order: STAGE_ORDER.indexOf(entry.bucket) }
  }
  const priority = entry.priority ?? 'none'
  const label = priority === 'none' ? 'No priority' : priority.charAt(0).toUpperCase() + priority.slice(1)
  return { key: `p:${priority}`, label, order: PRIORITY_RANK[priority] ?? 4 }
}

const OWNER_PREFIX = 'owner:'

/**
 * Produce the timeline's swimlane groups for a chosen grouping and sort. Hierarchy keeps the
 * decomposition and sorts children within each lane; every other grouping flattens the filtered
 * entries into labelled synthetic groups (the primary assignee represents an owner).
 */
export function timelineGroupInputs(
  groups: TimelineGroupInput[],
  filters: TimelineFilters,
  grouping: TimelineGrouping,
  sort: TimelineSort,
  ownerNameOf: (id: string) => string | undefined,
  manualOrder: readonly string[] = [],
): TimelineGroupInput[] {
  if (grouping === 'hierarchy') {
    const filtered = filterTimelineGroups(groups, filters)
    return filtered.map((group) => ({
      ...group,
      root: group.root,
      children: sortTimelineEntries(group.children, sort, manualOrder),
    }))
  }

  const entries: TimelineEntry[] = []
  for (const group of groups) {
    for (const entry of [group.root, ...group.children]) {
      if (timelineEntryMatches(entry, filters)) entries.push(entry)
    }
  }
  const buckets = new Map<string, { label: string; order: number; entries: TimelineEntry[] }>()
  for (const entry of entries) {
    const info = groupKeyOf(entry, grouping)
    const label = info.label.startsWith(OWNER_PREFIX)
      ? (ownerNameOf(info.label.slice(OWNER_PREFIX.length)) ?? 'Former member')
      : info.label
    const bucket = buckets.get(info.key)
    if (bucket) bucket.entries.push(entry)
    else buckets.set(info.key, { label, order: info.order, entries: [entry] })
  }
  return [...buckets.entries()]
    .sort((a, b) => a[1].order - b[1].order || a[1].label.localeCompare(b[1].label, undefined, { sensitivity: 'base' }))
    .map(([key, bucket]) => ({
      root: {
        id: `group:${grouping}:${key}`,
        title: bucket.label,
        bucket: 'committed',
        depth: 0,
        itemKind: 'initiative',
        isGroup: true,
      } satisfies TimelineEntry,
      children: sortTimelineEntries(bucket.entries, sort, manualOrder).map((entry) => ({ ...entry, depth: 1 })),
    }))
}


export interface TimelineFacetCounts {
  board: Record<string, number>
  owner: Record<string, number>
  stage: Record<string, number>
  priority: Record<string, number>
  type: Record<string, number>
  category: Record<string, number>
  tag: Record<string, number>
}

const entriesOf = (groups: TimelineGroupInput[]): TimelineEntry[] =>
  groups.flatMap((group) => [group.root, ...group.children]).filter((entry) => !entry.isGroup)

/**
 * Count the entries each choice of a timeline filter would match under every other active filter.
 * The field named by `ignore` is cleared for its own counts, the same way a facet count reads.
 */
export function timelineFacetCounts(groups: TimelineGroupInput[], filters: TimelineFilters): TimelineFacetCounts {
  const out: TimelineFacetCounts = { board: {}, owner: {}, stage: {}, priority: {}, type: {}, category: {}, tag: {} }
  const all = entriesOf(groups)
  const bump = (bucket: Record<string, number>, key: string) => {
    bucket[key] = (bucket[key] ?? 0) + 1
  }
  for (const entry of all) {
    const matches = (patch: Partial<TimelineFilters>) => timelineEntryMatches(entry, { ...filters, ...patch })
    if (matches({ boardName: null })) bump(out.board, entry.boardName ?? '')
    if (matches({ ownerId: null })) {
      for (const owner of new Set(entry.assignees?.length ? entry.assignees : [''])) bump(out.owner, owner)
    }
    if (matches({ stage: null })) bump(out.stage, entry.bucket)
    if (matches({ priority: null })) bump(out.priority, entry.priority ?? 'none')
    if (entry.itemKind === 'card' && matches({ typeId: null })) bump(out.type, entry.typeId ?? '')
    if (entry.itemKind === 'initiative' && matches({ categoryId: null })) bump(out.category, entry.categoryId ?? TIMELINE_NO_CATEGORY)
    if (matches({ tagId: null })) {
      for (const tagId of new Set(entry.tagIds ?? [])) bump(out.tag, tagId)
    }
  }
  return out
}
