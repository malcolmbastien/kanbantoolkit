import { describe, expect, it } from 'vitest'
import { boardViews, viewBarSplit, type BoardViewsInput } from './boardViews'
import type { Board, BoardBand } from '@/domain/types'

const noop = () => {}
const input = (band: BoardBand, patch: Partial<BoardViewsInput> = {}): BoardViewsInput => ({
  board: { id: 'b', name: 'B', band } as Board,
  showDashboard: false,
  showTimeline: false,
  showArchive: false,
  showSearch: false,
  showMetrics: false,
  showBoards: false,
  showAdmin: false,
  onShowBoard: noop,
  onShowDashboard: noop,
  onShowTimeline: noop,
  onShowMetrics: noop,
  onShowArchive: noop,
  onShowSearch: noop,
  ...patch,
})

const ids = (views: { id: string }[]) => views.map((view) => view.id)

describe('boardViews', () => {
  it('a team board offers every view, in the wide bar’s order', () => {
    expect(ids(boardViews(input('team')))).toEqual(['board', 'dashboard', 'timeline', 'flow', 'archive', 'search'])
  })

  it('a programme has no cards flow, so no Flow', () => {
    expect(ids(boardViews(input('program')))).toEqual(['board', 'dashboard', 'timeline', 'archive', 'search'])
  })

  it('a portfolio is read through its map and offers Search alone', () => {
    expect(ids(boardViews(input('portfolio')))).toEqual(['search'])
  })

  it('marks the current view, and the board when nothing sits over it', () => {
    expect(boardViews(input('team')).filter((v) => v.active).map((v) => v.id)).toEqual(['board'])
    expect(boardViews(input('team', { showTimeline: true })).filter((v) => v.active).map((v) => v.id)).toEqual(['timeline'])
    // The workspace home is not a board, so no view of one is current there.
    expect(boardViews(input('team', { showBoards: true })).filter((v) => v.active)).toEqual([])
  })
})

describe('viewBarSplit', () => {
  it('keeps five in the bar and puts Archive under More', () => {
    const { bar, more } = viewBarSplit(boardViews(input('team')))
    expect(ids(bar)).toEqual(['board', 'dashboard', 'timeline', 'flow', 'search'])
    expect(ids(more)).toEqual(['archive'])
  })

  it('a programme’s bar holds four', () => {
    const { bar, more } = viewBarSplit(boardViews(input('program')))
    expect(ids(bar)).toEqual(['board', 'dashboard', 'timeline', 'search'])
    expect(ids(more)).toEqual(['archive'])
  })

  it('a bar of one is no bar: its view goes under More', () => {
    const { bar, more } = viewBarSplit(boardViews(input('portfolio')))
    expect(bar).toEqual([])
    expect(ids(more)).toEqual(['search'])
  })

  it('a sixth view would go under More, after Archive', () => {
    const views = boardViews(input('team'))
    const extra = { ...views[1], id: 'search' as const, label: 'Extra' }
    const { bar, more } = viewBarSplit([...views, extra])
    expect(bar).toHaveLength(5)
    expect(more.map((v) => v.label)).toEqual(['Archive', 'Extra'])
  })
})
