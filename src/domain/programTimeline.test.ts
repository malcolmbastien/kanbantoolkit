import { describe, expect, it } from 'vitest'
import { createFixture } from './fixture'
import { programTimelineGroups, timelineGroupsFor } from './programTimeline'
import type { Graph } from './derive'
import type { Item } from './types'

const fixture = createFixture()
const graphOf = (items: Item[] = fixture.items, edges = fixture.edges): Graph => ({
  items,
  edges,
  links: fixture.links,
  placements: fixture.placements,
  lanes: fixture.lanes,
})
const bucket = () => 'notStarted' as const

describe('program timeline swimlanes', () => {
  it('heads each lane with the highest initiative placed on the board', () => {
    const groups = programTimelineGroups(graphOf(), fixture.boards, 'b-lob', fixture.issueTypes, bucket)
    expect(groups).toHaveLength(1)
    const [group] = groups
    expect(group.root.id).toBe('init-activation')
    expect(group.root.depth).toBe(0)
    expect(group.root.itemKind).toBe('initiative')
    // Every placed initiative is in this one lane; nothing is drawn twice.
    const ids = [group.root.id, ...group.children.map((child) => child.id)]
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids).toContain('init-growth')
  })

  it('walks the decomposition below the heading, not the board’s placements', () => {
    const [group] = programTimelineGroups(graphOf(), fixture.boards, 'b-lob', fixture.issueTypes, bucket)
    const byId = new Map(group.children.map((child) => [child.id, child]))
    // The value-stream and team work lives on other boards, and is still the plan below this one.
    expect(byId.get('init-growth')!.depth).toBe(1)
    expect(byId.get('init-onboarding')!.depth).toBe(2)
    expect(byId.get('init-signup')!.depth).toBe(3)
    expect(byId.get('st-signup-design')!.depth).toBe(4)
    expect(byId.get('st-signup-design')!.itemKind).toBe('card')
    expect(byId.get('st-signup-design')!.boardName).toBe('Team Atlas')
    expect(byId.get('init-onboarding')!.boardName).toBe('Growth value stream')
    // A parent is drawn above its own children.
    expect(byId.get('init-signup')!.depth).toBeGreaterThan(byId.get('init-onboarding')!.depth!)
  })

  it('orders siblings by their earliest date, then by title', () => {
    const [group] = programTimelineGroups(graphOf(), fixture.boards, 'b-lob', fixture.issueTypes, bucket)
    const ids = group.children.map((child) => child.id)
    // Welcome ends on 15 November, signup on 30 November.
    expect(ids.indexOf('init-welcome')).toBeLessThan(ids.indexOf('init-signup'))
    // Both start on 1 October; onboarding ends first, so it comes before platform.
    expect(ids.indexOf('init-onboarding')).toBeLessThan(ids.indexOf('init-platform'))
  })

  it('lets an initiative whose parent lives elsewhere head its own lane', () => {
    const groups = programTimelineGroups(graphOf(), fixture.boards, 'b-portfolio', fixture.issueTypes, bucket)
    // On this board the parents of Onboarding and Platform are not placed, so both are roots here.
    expect(groups.map((group) => group.root.id).sort()).toEqual([
      'init-explore',
      'init-onboarding',
      'init-platform',
    ])
  })

  it('never draws a repeated edge twice', () => {
    const edges = [
      ...fixture.edges,
      { id: 'dup-1', kind: 'decomposition' as const, from: 'init-growth', to: 'init-onboarding' },
      { id: 'dup-2', kind: 'decomposition' as const, from: 'init-activation', to: 'init-growth' },
    ]
    const [group] = programTimelineGroups(graphOf(fixture.items, edges), fixture.boards, 'b-lob', fixture.issueTypes, bucket)
    const ids = [group.root.id, ...group.children.map((child) => child.id)]
    expect(ids.filter((id) => id === 'init-onboarding')).toHaveLength(1)
    expect(ids.filter((id) => id === 'init-growth')).toHaveLength(1)
  })

  it('skips archived work', () => {
    const items = fixture.items.map((item) =>
      item.id === 'st-signup-design' ? { ...item, archived: true, archivedAt: 1 } : item,
    )
    const [group] = programTimelineGroups(graphOf(items), fixture.boards, 'b-lob', fixture.issueTypes, bucket)
    expect(group.children.map((child) => child.id)).not.toContain('st-signup-design')
    // The omitted child is still counted so the heading reconciles with the drawer's breakdown.
    expect(group.archived).toBe(1)
  })

  it('carries a due date and a card type into the lane', () => {
    const items = fixture.items.map((item) =>
      item.id === 'st-signup-design' ? { ...item, dueDate: '2026-11-20' } : item,
    )
    const [group] = programTimelineGroups(graphOf(items), fixture.boards, 'b-lob', fixture.issueTypes, bucket)
    const card = group.children.find((child) => child.id === 'st-signup-design')!
    expect(card.dueDate).toBe('2026-11-20')
    expect(card.typeName).toBe('User Story')
  })

  it('carries the derived bucket in, never a setting', () => {
    const [group] = programTimelineGroups(
      graphOf(),
      fixture.boards,
      'b-lob',
      fixture.issueTypes,
      (id) => (id === 'init-activation' ? 'inProgress' : 'backlog'),
    )
    expect(group.root.bucket).toBe('inProgress')
    expect(group.children.every((child) => child.bucket === 'backlog')).toBe(true)
  })

  it('groups any chosen population, so a Team or Portfolio timeline can expand its own initiatives', () => {
    const growth = fixture.items.find((item) => item.id === 'init-growth')!
    const groups = timelineGroupsFor(graphOf(), fixture.boards, fixture.issueTypes, [growth], bucket)
    expect(groups).toHaveLength(1)
    expect(groups[0].root.id).toBe('init-growth')
    expect(groups[0].children.map((child) => child.id)).toContain('init-signup')
  })

  it('has nothing to group on a board with no placed initiatives', () => {
    expect(programTimelineGroups(graphOf(), fixture.boards, 'b-strategy', fixture.issueTypes, bucket)).toEqual([])
  })
})
