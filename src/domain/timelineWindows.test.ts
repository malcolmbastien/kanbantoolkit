import { describe, expect, it } from 'vitest'
import { createFixture } from './fixture'
import { childWindowsOf } from './timelineWindows'
import type { Graph } from './derive'
import type { Item } from './types'

const fixture = createFixture()
const graphOf = (items: Item[] = fixture.items): Graph => ({
  items,
  edges: fixture.edges,
  links: fixture.links,
  placements: fixture.placements,
  lanes: fixture.lanes,
})

describe('child windows for the timeline roll-up', () => {
  it('reads the earliest and latest dated descendant', () => {
    const windows = childWindowsOf(graphOf())
    expect(windows.get('init-activation')).toEqual({ start: '2026-10-01', end: '2027-03-31' })
    expect(windows.get('init-growth')).toEqual({ start: '2026-10-01', end: '2027-03-31' })
  })

  it('does not invent a window for an item with no dated descendants', () => {
    const windows = childWindowsOf(graphOf())
    expect(windows.get('init-signup')).toBeUndefined()
    expect(windows.get('st-signup-design')).toBeUndefined()
  })

  it('includes a descendant’s due date as one of its dated days', () => {
    const items = fixture.items.map((item) =>
      item.id === 'st-signup-design' ? { ...item, dueDate: '2026-12-20' } : item,
    )
    const windows = childWindowsOf(graphOf(items))
    expect(windows.get('init-signup')).toEqual({ start: '2026-12-20', end: '2026-12-20' })
  })

  it('skips an archived branch whole', () => {
    const items = fixture.items.map((item) =>
      item.id === 'init-platform' ? { ...item, archived: true, archivedAt: 1 } : item,
    )
    const windows = childWindowsOf(graphOf(items))
    // Platform's March end is gone; onboarding's December finish is what remains.
    expect(windows.get('init-growth')).toEqual({ start: '2026-10-01', end: '2026-12-15' })
  })

  it('rolls a nested child’s window up into its parent', () => {
    const windows = childWindowsOf(graphOf())
    // Gateway is below Platform, so Activation sees its February end through both.
    expect(windows.get('init-platform')).toEqual({ start: '2027-02-28', end: '2027-02-28' })
    expect(windows.get('init-activation')?.end).toBe('2027-03-31')
  })
})
