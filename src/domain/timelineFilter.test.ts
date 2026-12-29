import { describe, expect, it } from 'vitest'
import { TIMELINE_NO_CATEGORY } from './timelineViewConfig'
import { EMPTY_TIMELINE_FILTERS, filterTimelineGroups, timelineEntryCount, timelineFacetCounts, timelineFiltersActive, timelineGroupInputs } from './timelineFilter'
import type { TimelineEntry, TimelineGroupInput } from './timelineLayout'

const entry = (id: string, patch: Partial<TimelineEntry> = {}): TimelineEntry => ({
  id,
  title: id,
  bucket: 'notStarted',
  ...patch,
})

const groups: TimelineGroupInput[] = [
  {
    root: entry('a', { title: 'Activation', boardName: 'Team Atlas', assignees: ['u-1'], warningCount: 1 }),
    children: [
      entry('a1', { title: 'Signup card', boardName: 'Team Atlas', assignees: ['u-2'], bucket: 'inProgress' }),
      entry('a2', { title: 'Billing card', boardName: 'Team Nova', assignees: ['u-1'], bucket: 'done' }),
    ],
  },
  {
    root: entry('b', { title: 'Retention', boardName: 'Team Nova' }),
    children: [],
  },
]

describe('timeline filters', () => {
  it('is inactive only when every facet is empty', () => {
    expect(timelineFiltersActive(EMPTY_TIMELINE_FILTERS)).toBe(false)
    expect(timelineFiltersActive({ ...EMPTY_TIMELINE_FILTERS, query: 'a' })).toBe(true)
    expect(timelineFiltersActive({ ...EMPTY_TIMELINE_FILTERS, warningsOnly: true })).toBe(true)
    expect(filterTimelineGroups(groups, EMPTY_TIMELINE_FILTERS)).toBe(groups)
  })

  it('filters by query across title, board, type and stage', () => {
    expect(filterTimelineGroups(groups, { ...EMPTY_TIMELINE_FILTERS, query: 'signup' })).toEqual([
      { root: groups[0].root, children: [groups[0].children[0]] },
    ])
    expect(filterTimelineGroups(groups, { ...EMPTY_TIMELINE_FILTERS, query: 'team nova' })).toEqual([
      { root: groups[0].root, children: [groups[0].children[1]] },
      groups[1],
    ])
    expect(filterTimelineGroups(groups, { ...EMPTY_TIMELINE_FILTERS, query: 'done' })).toEqual([
      { root: groups[0].root, children: [groups[0].children[1]] },
    ])
  })

  it('filters by owner, stage, board, priority, warnings and completed', () => {
    expect(filterTimelineGroups(groups, { ...EMPTY_TIMELINE_FILTERS, ownerId: 'u-1' })[0].children).toEqual([
      groups[0].children[1],
    ])
    expect(filterTimelineGroups(groups, { ...EMPTY_TIMELINE_FILTERS, stage: 'done' })[0].children).toEqual([
      groups[0].children[1],
    ])
    expect(filterTimelineGroups(groups, { ...EMPTY_TIMELINE_FILTERS, boardName: 'Team Nova' })[0].children).toEqual([
      groups[0].children[1],
    ])
    expect(filterTimelineGroups(groups, { ...EMPTY_TIMELINE_FILTERS, warningsOnly: true })).toEqual([
      { root: groups[0].root, children: [] },
    ])
    expect(filterTimelineGroups(groups, { ...EMPTY_TIMELINE_FILTERS, hideDone: true })[0].children).toEqual([
      groups[0].children[0],
    ])
  })

  it('filters cards by type, initiatives by category, and entries by tags', () => {
    const typed: TimelineGroupInput[] = [
      {
        root: entry('a', { title: 'Activation', itemKind: 'initiative', categoryId: 'category-bet' }),
        children: [
          entry('a1', { title: 'Signup card', itemKind: 'card', typeId: 't-story', tagIds: ['tag-security'] }),
          entry('a2', { title: 'Billing bug', itemKind: 'card', typeId: 't-bug', tagIds: ['tag-billing'] }),
        ],
      },
      {
        root: entry('b', { title: 'Retention', itemKind: 'initiative' }),
        children: [entry('b1', { title: 'Churn story', itemKind: 'card', typeId: 't-story', tagIds: ['tag-security'] })],
      },
    ]
    expect(timelineFiltersActive({ ...EMPTY_TIMELINE_FILTERS, typeId: 't-bug' })).toBe(true)
    expect(timelineFiltersActive({ ...EMPTY_TIMELINE_FILTERS, categoryId: 'category-bet' })).toBe(true)
    expect(filterTimelineGroups(typed, { ...EMPTY_TIMELINE_FILTERS, typeId: 't-bug' })).toEqual([
      { root: typed[0].root, children: [typed[0].children[1]] },
    ])
    expect(filterTimelineGroups(typed, { ...EMPTY_TIMELINE_FILTERS, categoryId: 'category-bet' })).toEqual([
      { root: typed[0].root, children: typed[0].children },
    ])
    expect(filterTimelineGroups(typed, { ...EMPTY_TIMELINE_FILTERS, categoryId: TIMELINE_NO_CATEGORY })).toEqual([
      { root: typed[1].root, children: typed[1].children },
    ])
    expect(filterTimelineGroups(typed, { ...EMPTY_TIMELINE_FILTERS, tagId: 'tag-security' })).toEqual([
      { root: typed[0].root, children: [typed[0].children[0]] },
      { root: typed[1].root, children: typed[1].children },
    ])
    const counts = timelineFacetCounts(typed, EMPTY_TIMELINE_FILTERS)
    expect(counts.type).toEqual({ 't-story': 2, 't-bug': 1 })
    expect(counts.category).toEqual({ 'category-bet': 1, [TIMELINE_NO_CATEGORY]: 1 })
    expect(counts.tag).toEqual({ 'tag-security': 2, 'tag-billing': 1 })
  })

  it('drops swimlanes with no matches and counts entries', () => {
    expect(filterTimelineGroups(groups, { ...EMPTY_TIMELINE_FILTERS, query: 'nothing' })).toEqual([])
    expect(timelineEntryCount(groups)).toBe(4)
  })

  it('keeps an archived-descendant count on a swimlane through filtering and sorting', () => {
    const withArchived: TimelineGroupInput[] = [{ ...groups[0], archived: 1 }, groups[1]]
    expect(filterTimelineGroups(withArchived, { ...EMPTY_TIMELINE_FILTERS, ownerId: 'u-2' })[0].archived).toBe(1)
    expect(timelineGroupInputs(withArchived, EMPTY_TIMELINE_FILTERS, 'hierarchy', 'title', () => undefined)[0].archived).toBe(1)
  })
})


describe('timeline grouping and sorting', () => {
  it('sorts children within hierarchy groups by the chosen sort', () => {
    const grouped = timelineGroupInputs(groups, EMPTY_TIMELINE_FILTERS, 'hierarchy', 'title', () => undefined)
    expect(grouped[0].children.map((entry) => entry.id)).toEqual(['a2', 'a1'])
  })

  it('groups by board, owner, stage and priority with synthetic headings', () => {
    const byBoard = timelineGroupInputs(groups, EMPTY_TIMELINE_FILTERS, 'board', 'title', () => undefined)
    expect(byBoard.map((group) => group.root.title)).toEqual(['Team Atlas', 'Team Nova'])
    expect(byBoard[0].children.map((entry) => entry.id)).toEqual(['a', 'a1'])

    const byOwner = timelineGroupInputs(groups, EMPTY_TIMELINE_FILTERS, 'owner', 'title', (id) => (id === 'u-1' ? 'Maya Blake' : 'Diego Santos'))
    expect(byOwner.map((group) => group.root.title)).toEqual(['Diego Santos', 'Maya Blake', 'Unassigned'])

    const byStage = timelineGroupInputs(groups, EMPTY_TIMELINE_FILTERS, 'stage', 'title', () => undefined)
    expect(byStage.map((group) => group.root.title)).toEqual(['Not Started', 'In Progress', 'Done'])

    const byPriority = timelineGroupInputs(groups, EMPTY_TIMELINE_FILTERS, 'priority', 'title', () => undefined)
    expect(byPriority.map((group) => group.root.title)).toEqual(['No priority'])
  })

  it('filters before grouping so only matching entries make their group', () => {
    const filtered = timelineGroupInputs(groups, { ...EMPTY_TIMELINE_FILTERS, ownerId: 'u-2' }, 'board', 'title', () => undefined)
    expect(filtered.map((group) => [group.root.title, group.children.map((entry) => entry.id)])).toEqual([
      ['Team Atlas', ['a1']],
    ])
  })
})


describe('timeline facet counts', () => {
  it('counts each choice under every other active filter, ignoring its own field', () => {
    const counts = timelineFacetCounts(groups, { ...EMPTY_TIMELINE_FILTERS, ownerId: 'u-1' })
    // Owner counts ignore the owner filter, so all owners in the data are counted.
    expect(counts.owner).toMatchObject({ 'u-1': 2, 'u-2': 1, '': 1 })
    // Board/stage counts respect the owner filter.
    expect(counts.board).toMatchObject({ 'Team Atlas': 1, 'Team Nova': 1 })
    expect(counts.board['Team Nova']).toBe(1)
    expect(counts.stage).toMatchObject({ notStarted: 1, done: 1 })
    expect(counts.priority).toMatchObject({ none: 2 })
  })
})


describe('timeline manual order', () => {
  it('orders children by the saved manual order and keeps unknown entries stable', () => {
    const grouped = timelineGroupInputs(groups, EMPTY_TIMELINE_FILTERS, 'hierarchy', 'manual', () => undefined, [
      'a2',
      'unknown',
      'a1',
    ])
    expect(grouped[0].children.map((entry) => entry.id)).toEqual(['a2', 'a1'])
    const alphabetical = timelineGroupInputs(groups, EMPTY_TIMELINE_FILTERS, 'board', 'manual', () => undefined, [
      'a2',
      'a1',
    ])
    expect(alphabetical[0].children.map((entry) => entry.id)).toEqual(['a1', 'a'])
    expect(alphabetical[1].children.map((entry) => entry.id)).toEqual(['a2', 'b'])
  })
})
