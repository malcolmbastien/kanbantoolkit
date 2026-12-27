import { portfolioHeatmap, type PortfolioRisk, type PortfolioRow } from './portfolio'
import { periodsInOrder } from './periods'
import type { Graph } from './derive'
import type { KeyResult, Objective, Period } from './types'

/** Where a portfolio search found the words. */
export type PortfolioSearchField = 'objective' | 'keyResult' | 'description' | 'period' | 'initiative'

export interface PortfolioSearchMatch {
  field: PortfolioSearchField
  before: string
  matched: string
  after: string
}

export interface PortfolioSearchHit {
  row: PortfolioRow
  /** Absent when no query is active. */
  match?: PortfolioSearchMatch
  /** The row's order in the unfiltered portfolio reading, breaking relevance ties. */
  index: number
}

export interface PortfolioSearchInput {
  objectives: Objective[]
  periods: Period[]
  keyResults: KeyResult[]
  graph: Graph
  query: string
  /** A single period to read, or absent for every period. */
  periodId?: string
  /** A health level to read, or absent for every health. */
  health?: PortfolioRisk
  now?: number
}

export interface PortfolioHealthCounts {
  all: number
  byRisk: Record<PortfolioRisk, number>
}

export interface PortfolioPeriodCounts {
  all: number
  byId: Record<string, number>
}

export interface PortfolioSearchFacets {
  period: PortfolioPeriodCounts
  health: PortfolioHealthCounts
}

const FIELD_ORDER: Record<PortfolioSearchField, number> = {
  objective: 0,
  keyResult: 1,
  description: 2,
  period: 3,
  initiative: 4,
}

export const PORTFOLIO_SEARCH_FIELD_LABEL: Record<PortfolioSearchField, string> = {
  objective: 'Objective',
  keyResult: 'Key result',
  description: 'Description',
  period: 'Period',
  initiative: 'Initiative',
}

const RISKS: PortfolioRisk[] = ['unserved', 'atRisk', 'watch', 'onTrack']

function snippetOf(text: string, query: string): { before: string; matched: string; after: string } | undefined {
  if (!query) return undefined
  const at = text.toLowerCase().indexOf(query.toLowerCase())
  if (at < 0) return undefined
  const start = Math.max(0, at - 32)
  const end = Math.min(text.length, at + query.length + 48)
  return {
    before: `${start > 0 ? '…' : ''}${text.slice(start, at)}`,
    matched: text.slice(at, at + query.length),
    after: `${text.slice(at + query.length, end)}${end < text.length ? '…' : ''}`,
  }
}

function matchRow(row: PortfolioRow, query: string): PortfolioSearchMatch | undefined {
  if (!query) return undefined
  const objective = snippetOf(row.objective.title, query)
  if (objective) return { field: 'objective', ...objective }
  for (const keyResult of row.keyResults) {
    const match = snippetOf(keyResult.title, query)
    if (match) return { field: 'keyResult', ...match }
  }
  if (row.objective.description) {
    const match = snippetOf(row.objective.description, query)
    if (match) return { field: 'description', ...match }
  }
  if (row.period) {
    const match = snippetOf(row.period.name, query)
    if (match) return { field: 'period', ...match }
  }
  for (const initiative of row.serving) {
    const match = snippetOf(initiative.title, query)
    if (match) return { field: 'initiative', ...match }
  }
  return undefined
}

/**
 * Search the objectives a portfolio board manages: objective titles and descriptions, key result
 * statements, their period names and the initiatives attributed to them. Results stay in the
 * portfolio's own reading order (period, then order, then title) with title matches ahead of
 * key-result, description, period and initiative matches when a query is active.
 */
export function searchPortfolio(input: PortfolioSearchInput): PortfolioSearchHit[] {
  const query = input.query.trim()
  const readings = portfolioHeatmap(
    input.objectives,
    input.periods,
    input.graph,
    input.now ?? Date.now(),
    input.keyResults,
  ).rows
  const hits: PortfolioSearchHit[] = []
  for (const [index, row] of readings.entries()) {
    const match = matchRow(row, query)
    if (query && !match) continue
    if (input.periodId && row.objective.periodId !== input.periodId) continue
    if (input.health && row.risk !== input.health) continue
    hits.push({ row, ...(match ? { match } : {}), index })
  }
  if (query) {
    hits.sort(
      (a, b) =>
        FIELD_ORDER[a.match!.field] - FIELD_ORDER[b.match!.field] || a.index - b.index,
    )
  }
  return hits
}

/** Counts for the period and health filters under the query and the other active filter. */
export function portfolioSearchFacets(input: PortfolioSearchInput): PortfolioSearchFacets {
  const ignorePeriod = searchPortfolio({ ...input, periodId: undefined })
  const ignoreHealth = searchPortfolio({ ...input, health: undefined })
  const byId: Record<string, number> = {}
  for (const period of periodsInOrder(input.periods)) byId[period.id] = 0
  for (const hit of ignorePeriod) byId[hit.row.objective.periodId] = (byId[hit.row.objective.periodId] ?? 0) + 1

  const byRisk = Object.fromEntries(RISKS.map((risk) => [risk, 0])) as Record<PortfolioRisk, number>
  for (const hit of ignoreHealth) byRisk[hit.row.risk] += 1

  return {
    period: { all: ignorePeriod.length, byId },
    health: { all: ignoreHealth.length, byRisk },
  }
}
