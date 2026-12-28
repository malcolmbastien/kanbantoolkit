import { describe, expect, it } from 'vitest'
import { defaultTimelineReading, parseTimelineSavedViews, sameTimelineReading, type TimelineSavedView } from './timelineSavedView'
import { EMPTY_TIMELINE_FILTERS } from './timelineFilter'

describe('saved timeline views', () => {
  const view: TimelineSavedView = {
    id: 'tv-1',
    name: 'Quarter plan',
    boardId: 'b-atlas',
    ...defaultTimelineReading(),
    scale: 'quarter',
    filters: { ...EMPTY_TIMELINE_FILTERS, ownerId: 'u-1', warningsOnly: true },
    grouping: 'board',
    sort: 'title',
    conflictsOnly: true,
    criticalPath: true,
    cascade: true,
    weekdays: true,
    colourBy: 'health',
    columns: ['dates', 'owner'],
    groupState: { 'init-billing': false, 'group:stage:s:done': true },
    manualOrder: ['st-a', 'st-b'],
  }

  it('round-trips valid views and fills defaults', () => {
    expect(parseTimelineSavedViews(JSON.stringify([view]))).toEqual([view])
    const minimal = {
      id: 'tv-2',
      name: ' Minimal ',
      boardId: 'b-atlas',
      scale: 'day',
      grouping: 'hierarchy',
      sort: 'start',
    }
    expect(parseTimelineSavedViews(JSON.stringify([minimal]))).toEqual([
      {
        ...defaultTimelineReading(),
        id: 'tv-2',
        name: 'Minimal',
        boardId: 'b-atlas',
      },
    ])
  })

  it('drops prototype keys from saved group state', () => {
    const raw = JSON.stringify([
      {
        ...view,
        groupState: { ['__proto__']: true, constructor: true, prototype: true, 'init-billing': false },
      },
    ])
    expect(raw).toContain('__proto__')
    const [parsed] = parseTimelineSavedViews(raw)
    expect(parsed.groupState).toEqual({ 'init-billing': false })
    expect(Object.getPrototypeOf(parsed.groupState)).toBe(Object.prototype)
  })

  it('skips corrupt entries instead of throwing', () => {
    expect(parseTimelineSavedViews('not json')).toEqual([])
    expect(parseTimelineSavedViews('{}')).toEqual([])
    expect(parseTimelineSavedViews(JSON.stringify([null, { id: 'x' }, { ...view, name: ' ' }, { ...view, scale: 'nope' }]))).toEqual([])
  })

  it('matches a reading by every chosen facet', () => {
    const { id: _id, name: _name, boardId: _boardId, ...reading } = view
    expect(sameTimelineReading(view, reading)).toBe(true)
    expect(sameTimelineReading(view, { ...reading, sort: 'start' })).toBe(false)
    expect(sameTimelineReading(view, { ...reading, colourBy: 'owner' })).toBe(false)
    expect(sameTimelineReading(view, { ...reading, conflictsOnly: false })).toBe(false)
    expect(sameTimelineReading(view, { ...reading, criticalPath: false })).toBe(false)
    expect(sameTimelineReading(view, { ...reading, cascade: false })).toBe(false)
    expect(sameTimelineReading(view, { ...reading, weekdays: false })).toBe(false)
    expect(sameTimelineReading(view, { ...reading, groupState: {} })).toBe(false)
    expect(sameTimelineReading(view, { ...reading, manualOrder: ['st-b', 'st-a'] })).toBe(false)
    expect(sameTimelineReading(view, { ...reading, filters: { ...reading.filters, hideDone: true } })).toBe(false)
    expect(sameTimelineReading(view, defaultTimelineReading())).toBe(false)
  })
})
