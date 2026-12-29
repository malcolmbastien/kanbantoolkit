import { describe, expect, it } from 'vitest'
import { Lightbulb, Rocket } from 'lucide-react'
import { boardViews, viewBarSplit, type BoardViewsInput } from '../components/boardViews'
import { placeFromQuery, urlQuery, viewOf, type ViewFlags } from './url'
import type { Board } from '../domain/types'

const team: Board = { id: 'b-team', name: 'Team', band: 'team', description: '' }
const program: Board = { id: 'b-program', name: 'Program', band: 'program', description: '' }
const portfolio: Board = { id: 'b-portfolio', name: 'Portfolio', band: 'portfolio', description: '' }

const flags: ViewFlags = {
  showBoards: false,
  showArchive: false,
  showDashboard: false,
  showMetrics: false,
  showPlanning: false,
  showWorkMap: false,
  showDiscovery: false,
  showEndToEnd: false,
  showTimeline: false,
  showSearch: false,
  showAdmin: false,
  showToday: false,
  showFiles: false,
}

const input = (board: Board): BoardViewsInput => ({
  board,
  showDashboard: false,
  showTimeline: false,
  showArchive: false,
  showSearch: false,
  showMetrics: false,
  showPlanning: false,
  showWorkMap: false,
  showDiscovery: false,
  showEndToEnd: false,
  showBoards: false,
  showToday: false,
  showFiles: false,
  showAdmin: false,
  onShowBoard: () => {},
  onShowDashboard: () => {},
  onShowTimeline: () => {},
  onShowPlanning: () => {},
  onShowWorkMap: () => {},
  onShowDiscovery: () => {},
  onShowEndToEnd: () => {},
  onShowMetrics: () => {},
  onShowArchive: () => {},
  onShowSearch: () => {},
})

describe('Discovery and Delivery views', () => {
  it('offers Discovery and Delivery on Team and Program boards, never on a Portfolio, and omits End-to-end from navigation', () => {
    for (const board of [team, program]) {
      const views = boardViews(input(board))
      expect(views.slice(0, 2).map((view) => [view.id, view.label])).toEqual([
        ['discovery', 'Discovery'],
        ['board', 'Delivery'],
      ])
      expect(views[0].icon).toBe(Lightbulb)
      expect(views[1].icon).toBe(Rocket)
      expect(views.some((view) => view.id === 'end-to-end')).toBe(false)
      const { bar, more } = viewBarSplit(views)
      expect(bar.some((view) => view.id === 'discovery')).toBe(true)
      expect(bar.some((view) => view.id === 'end-to-end')).toBe(false)
      expect(bar.length).toBeLessThanOrEqual(5)
      expect(more.length).toBeGreaterThan(0)
    }
    const portfolioViews = boardViews(input(portfolio)).map((view) => view.id)
    expect(portfolioViews).not.toContain('discovery')
    expect(portfolioViews).not.toContain('end-to-end')
    expect(portfolioViews).not.toContain('board')
  })

  it('round-trips the new view names, accepts delivery as the existing board view and reads the flags', () => {
    expect(viewOf({ ...flags, showDiscovery: true })).toBe('discovery')
    expect(viewOf({ ...flags, showEndToEnd: true })).toBe('end-to-end')
    expect(placeFromQuery('?board=b-team&view=discovery')).toMatchObject({ boardId: 'b-team', view: 'discovery' })
    expect(placeFromQuery('?board=b-team&view=end-to-end').view).toBe('end-to-end')
    expect(placeFromQuery('?board=b-team&view=delivery').view).toBe('board')
    expect(urlQuery({ boardId: 'b-team', view: 'discovery', itemId: null })).toBe('?board=b-team&view=discovery')
    expect(urlQuery({ boardId: 'b-team', view: 'end-to-end', itemId: null })).toBe('?board=b-team&view=end-to-end')
  })
})
