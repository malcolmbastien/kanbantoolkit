import { boardAttention } from './attention'
import { isPortfolio } from './board'
import { buildBoardModel } from './boardModel'
import type { Graph } from './derive'
import { boardDiscoverySummary } from './discoverySummary'
import { focusPeriod } from './periods'
import { periodPortfolioSummary, portfolioHeatmap } from './portfolio'
import type { Board, BoardFlow, IssueType, KeyResult, Objective, Period } from './types'

export type HomeReadingTone = 'neutral' | 'blocked' | 'waiting' | 'discovery' | 'success' | 'watch' | 'risk'

export interface HomeReadingCell {
  key: string
  label: string
  value: number
  tone: HomeReadingTone
}

export type HomeBoardReading =
  | { kind: 'work'; cells: HomeReadingCell[]; discovery: number; open: number }
  | { kind: 'portfolio'; cells: HomeReadingCell[] }

export interface HomeReadingsInput {
  boards: Board[]
  graph: Graph
  issueTypes: IssueType[]
  flows: BoardFlow[]
  objectives: Objective[]
  periods: Period[]
  keyResults: KeyResult[]
  now?: number
}

/**
 * One structured factual reading per board, shared by Workspace Home cards and List rows.
 *
 * Work boards always carry Open, Blocked, Waiting and Discovery (including zeroes); portfolios
 * always carry Objectives, On track, Watch, At risk and No coverage. Nothing summarizes a verdict:
 * the counts are the counts.
 */
export function homeBoardReadings(input: HomeReadingsInput): Map<string, HomeBoardReading> {
  const { boards, graph, issueTypes, flows, objectives, periods, keyResults } = input
  const now = input.now ?? Date.now()
  const model = buildBoardModel(graph)
  const found = new Map<string, HomeBoardReading>()
  for (const board of boards) {
    if (isPortfolio(board)) {
      const heatmap = portfolioHeatmap(objectives, periods, graph, now, keyResults, model)
      const focused = focusPeriod(periods, now)
      const summary = focused ? periodPortfolioSummary(heatmap.rows, focused.period.id) : heatmap.counts
      found.set(board.id, {
        kind: 'portfolio',
        cells: [
          { key: 'objectives', label: 'Objectives', value: summary.objectives, tone: 'neutral' },
          { key: 'onTrack', label: 'On track', value: summary.onTrack, tone: 'success' },
          { key: 'watch', label: 'Watch', value: summary.watch, tone: 'watch' },
          { key: 'atRisk', label: 'At risk', value: summary.atRisk, tone: 'risk' },
          { key: 'unserved', label: 'No coverage', value: summary.unserved, tone: 'waiting' },
        ],
      })
      continue
    }
    const attention = boardAttention(graph, board.id, issueTypes, flows, { boards, model, now })
    const discovery = boardDiscoverySummary(graph, board.id, issueTypes, flows)
    found.set(board.id, {
      kind: 'work',
      discovery: discovery.total,
      open: attention.rows.length,
      cells: [
        { key: 'open', label: 'Open', value: attention.rows.length, tone: 'neutral' },
        { key: 'blocked', label: 'Blocked', value: attention.counts.blocked, tone: 'blocked' },
        { key: 'waiting', label: 'Waiting', value: attention.counts.waiting, tone: 'waiting' },
        { key: 'discovery', label: 'Discovery', value: discovery.total, tone: 'discovery' },
      ],
    })
  }
  return found
}
