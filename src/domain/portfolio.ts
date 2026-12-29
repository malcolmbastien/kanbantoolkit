import { objectiveRollup, progressLeaves, type Graph, type Rollup } from './derive'
import { buildBoardModel, type BoardModel } from './boardModel'
import { initiativeHealth, isOwnHealthFlag, type HealthFlag, type HealthLevel, type InitiativeHealth } from './health'
import { periodRank, periodsInOrder } from './periods'
import type { Item, KeyResult, Objective, Period, Stage } from './types'

/**
 * The portfolio's objective readings: one row per objective, where the risk is concentrated.
 *
 * The strategy map answers "what serves what"; a leadership review also asks "where is it going
 * wrong, and which window is it in". This module answers the second question from the same data —
 * the attribution edges, the work below the serving initiatives and the health rules — and stores
 * nothing. A row's coverage is the initiatives that serve it, its progress is the same
 * `objectiveRollup` the objective card shows, its health is the worst of the initiatives that
 * serve it, and its window is the **period** it is committed for. An objective has no target date
 * of its own: it is due when its period ends, and the period is the record that says so.
 *
 * The ranking is a reading, not a new status: unserved work has no answer at all, an at-risk
 * initiative is a stop somebody can see, and "watch" is the quiet signal that something has not
 * moved.
 */

export type PortfolioRisk = 'unserved' | 'atRisk' | 'watch' | 'onTrack'

export interface PortfolioFlagCause {
  initiativeId: string
  initiativeTitle: string
  /** The rule's own badge for this initiative, e.g. `1 blocked`. */
  label: string
  /** Why this initiative raised it, in the rule's words. */
  why: string
}

export interface PortfolioFlag {
  flag: HealthFlag
  tone: 'risk' | 'watch'
  /** How many serving initiatives raise it. The rule is the same on every initiative. */
  initiatives: number
  /** Each serving initiative that raised it, so the card can name the work behind the risk. */
  causes: PortfolioFlagCause[]
}

export interface PortfolioHealth {
  /** `none` is an objective nothing serves: not healthy, not yet a health reading at all. */
  level: HealthLevel | 'none'
  risk: number
  watch: number
  flags: PortfolioFlag[]
}

export interface PortfolioRow {
  objective: Objective
  /** The objective's own key results — statements of what it means, in authored order. */
  keyResults: KeyResult[]
  /** The window it is committed for. Absent only when the period id is stale. */
  period?: Period
  /** The initiatives attributed to this objective — wherever their board sits. */
  serving: Item[]
  coverageGap: boolean
  /** The objective's completeness, from the same rollup an initiative uses. */
  rollup?: Rollup
  health: PortfolioHealth
  risk: PortfolioRisk
}

export interface PortfolioCounts {
  objectives: number
  unserved: number
  atRisk: number
  watch: number
  onTrack: number
}

export interface PortfolioHeatmap {
  rows: PortfolioRow[]
  /** The periods the rows belong to, in reading order. */
  periods: Period[]
  counts: PortfolioCounts
}

/** One period's high-level summary: objective work, key results and the health of the commitment. */
export interface PeriodPortfolioSummary extends PortfolioCounts {
  keyResults: number
  /** Distinct serving initiatives attributed across the period's objectives. */
  initiatives: number
}

/** One objective's row, from the initiatives that serve it. */
function rowOf(
  objective: Objective,
  periods: Period[],
  graph: Graph,
  now: number,
  attributed: Set<string>,
  itemById: Map<string, Item>,
  model: BoardModel,
  keyResults: KeyResult[],
): PortfolioRow {
  // The work an objective is committed for may live on any board: a mapped initiative names the
  // outcome, wherever the team or programme that carries it sits.
  const serving = [...attributed]
    .map((id) => itemById.get(id))
    .filter((item): item is Item => item !== undefined && !item.archived)
  // An objective nothing serves has no percentage: its coverage and its progress must answer the
  // same question.
  const rollup = serving.length > 0 ? objectiveRollup(objective.id, graph) : undefined

  // Health is the serving initiatives', never the objective's own: an objective has no status
  // field and no work of its own. The same flag raised by three initiatives is one rule with a
  // count, not three rows.
  const flags = new Map<HealthFlag, PortfolioFlag>()
  let risk = 0
  let watch = 0
  for (const initiative of serving) {
    const health = initiativeHealth(initiative.id, graph, now, model)
    for (const flag of health.flags) {
      if (flag.tone === 'risk') risk++
      else watch++
      const cause: PortfolioFlagCause = {
        initiativeId: initiative.id,
        initiativeTitle: initiative.title,
        label: flag.label,
        why: flag.why,
      }
      const seen = flags.get(flag.flag)
      if (seen) {
        seen.initiatives++
        seen.causes.push(cause)
      } else {
        flags.set(flag.flag, { flag: flag.flag, tone: flag.tone, initiatives: 1, causes: [cause] })
      }
    }
  }
  const level: PortfolioHealth['level'] =
    serving.length === 0 ? 'none' : risk > 0 ? 'atRisk' : watch > 0 ? 'watch' : 'healthy'

  const riskRank: PortfolioRisk =
    serving.length === 0 ? 'unserved' : level === 'atRisk' ? 'atRisk' : level === 'watch' ? 'watch' : 'onTrack'

  const period = periods.find((candidate) => candidate.id === objective.periodId)

  return {
    objective,
    keyResults,
    ...(period ? { period } : {}),
    serving,
    coverageGap: serving.length === 0,
    ...(rollup ? { rollup } : {}),
    health: {
      level,
      risk,
      watch,
      flags: [...flags.values()].sort((a, b) => (a.tone === b.tone ? a.flag.localeCompare(b.flag) : a.tone === 'risk' ? -1 : 1)),
    },
    risk: riskRank,
  }
}

/**
 * Every objective's row, grouped by period in reading order.
 *
 * An objective is read from the initiatives mapped to it — anywhere in the workspace, not only the
 * ones placed on a portfolio board. An objective nothing serves is a coverage gap, not a row with 0%.
 */
export function portfolioHeatmap(
  objectives: Objective[],
  periods: Period[],
  graph: Graph,
  now = Date.now(),
  keyResults: KeyResult[] = [],
  model: BoardModel = buildBoardModel(graph),
): PortfolioHeatmap {
  // One pass over the attribution edges, key results and items, so a portfolio of many objectives
  // does not rescan the whole workspace once per row.
  const attributedByObjective = new Map<string, Set<string>>()
  for (const edge of graph.edges) {
    if (edge.kind !== 'attribution') continue
    const ids = attributedByObjective.get(edge.from)
    if (ids) ids.add(edge.to)
    else attributedByObjective.set(edge.from, new Set([edge.to]))
  }
  const itemById = new Map(graph.items.map((item) => [item.id, item] as const))
  const keyResultsByObjective = new Map<string, KeyResult[]>()
  for (const keyResult of keyResults) {
    const list = keyResultsByObjective.get(keyResult.objectiveId)
    if (list) list.push(keyResult)
    else keyResultsByObjective.set(keyResult.objectiveId, [keyResult])
  }

  const rows = objectives
    .map((objective) =>
      rowOf(
        objective,
        periods,
        graph,
        now,
        attributedByObjective.get(objective.id) ?? new Set(),
        itemById,
        model,
        keyResultsByObjective.get(objective.id) ?? [],
      ),
    )
    .sort(
      (a, b) =>
        periodRank(periods, a.objective.periodId) - periodRank(periods, b.objective.periodId) ||
        (a.objective.order ?? 0) - (b.objective.order ?? 0) ||
        a.objective.title.localeCompare(b.objective.title),
    )

  const read = periodsInOrder(periods).filter((period) =>
    rows.some((row) => row.objective.periodId === period.id),
  )
  const counts: PortfolioCounts = {
    objectives: rows.length,
    unserved: rows.filter((row) => row.risk === 'unserved').length,
    atRisk: rows.filter((row) => row.risk === 'atRisk').length,
    watch: rows.filter((row) => row.risk === 'watch').length,
    onTrack: rows.filter((row) => row.risk === 'onTrack').length,
  }
  return { rows, periods: read, counts }
}


/**
 * The high-level summary of one period: what is committed for it and how the commitment is
 * reading today. Every number comes from the same rows the rail and focused objective cards draw,
 * so the period summary cannot tell a different story.
 */
export function periodPortfolioSummary(rows: PortfolioRow[], periodId: string): PeriodPortfolioSummary {
  const own = rows.filter((row) => row.objective.periodId === periodId)
  const initiatives = new Set<string>()
  for (const row of own) for (const item of row.serving) initiatives.add(item.id)
  return {
    objectives: own.length,
    unserved: own.filter((row) => row.risk === 'unserved').length,
    atRisk: own.filter((row) => row.risk === 'atRisk').length,
    watch: own.filter((row) => row.risk === 'watch').length,
    onTrack: own.filter((row) => row.risk === 'onTrack').length,
    keyResults: own.reduce((count, row) => count + row.keyResults.length, 0),
    initiatives: initiatives.size,
  }
}

/** The order the focused objective's mapped initiatives read in: active first, delivered last. */
export const OBJECTIVE_INITIATIVE_STAGES: Stage[] = ['inProgress', 'committed', 'notStarted', 'backlog', 'done']

/** The row's single derived reading in the mapped-initiative list. */
export type ObjectiveInitiativeState = 'rolledUp' | 'completed' | 'unassigned' | 'scheduled' | 'backlog' | 'onSchedule'

export type ObjectiveInitiativeTone = 'risk' | 'watch' | 'done' | 'healthy' | 'muted'

/**
 * One mapped initiative, read as its own row rather than filed under a status group. The row
 * carries the initiative's stage badge, its derived state and the health warnings beneath it;
 * expanding the row shows the health rules behind the state.
 */
export interface ObjectiveInitiativeRow {
  item: Item
  rollup: Rollup
  health: InitiativeHealth
  /** The initiative's derived stage — also the badge on its row. */
  stage: Stage
  /** Number of warning findings the expanded rollup shows: specific warning issues plus general findings. */
  warningCount: number
  state: ObjectiveInitiativeState
  tone: ObjectiveInitiativeTone
  /** Latest resolved leaf when the initiative is delivered; absent when the date is unknown. */
  completedAt?: number
}

const pluralWarning = (n: number) => (n === 1 ? '' : 's')

function completedAtOf(item: Item, graph: Graph): number | undefined {
  if (typeof item.resolvedAt === 'number') return item.resolvedAt
  const resolved = progressLeaves(item.id, graph)
    .map((leaf) => leaf.resolvedAt)
    .filter((at): at is number => typeof at === 'number')
  return resolved.length > 0 ? Math.max(...resolved) : undefined
}

/**
 * The selected objective's mapped initiatives, one row each, in stage reading order while keeping
 * their mapped order inside a stage. No status groups are formed: the status is a badge on the
 * initiative's own row, and its rolled-up findings are what expanding the row reveals.
 */
export function objectiveInitiativeRows(
  serving: Item[],
  graph: Graph,
  now = Date.now(),
  model: BoardModel = buildBoardModel(graph),
): ObjectiveInitiativeRow[] {
  const rows = serving.flatMap((item) => {
    const rollup = model.rollup.get(item.id)
    if (!rollup) return []
    const health = initiativeHealth(item.id, graph, now, model)
    const warningReading = initiativeWarningReading(health, model.itemsById)
    const warningCount = warningReading.own.length + warningReading.issues.length + warningReading.general.length
    const hasOwner = (item.assignees ?? []).length > 0
    const stage = rollup.bucket
    let state: ObjectiveInitiativeState
    let tone: ObjectiveInitiativeTone
    if (warningCount > 0) {
      state = 'rolledUp'
      tone = health.level === 'atRisk' ? 'risk' : 'watch'
    } else if (stage === 'done') {
      state = 'completed'
      tone = 'done'
    } else if (!hasOwner) {
      state = 'unassigned'
      tone = 'muted'
    } else if (stage === 'committed' || stage === 'notStarted') {
      state = 'scheduled'
      tone = 'muted'
    } else if (stage === 'backlog') {
      state = 'backlog'
      tone = 'muted'
    } else {
      state = 'onSchedule'
      tone = 'healthy'
    }
    const completedAt = stage === 'done' ? completedAtOf(item, graph) : undefined
    return [
      {
        item,
        rollup,
        health,
        stage,
        warningCount,
        state,
        tone,
        ...(completedAt !== undefined ? { completedAt } : {}),
      },
    ]
  })
  const rank = (stage: Stage) => {
    const index = OBJECTIVE_INITIATIVE_STAGES.indexOf(stage)
    return index < 0 ? OBJECTIVE_INITIATIVE_STAGES.length : index
  }
  return rows.sort((a, b) => rank(a.stage) - rank(b.stage))
}

/** The plain-language reading on a mapped initiative's row, before any date formatting. */
export function objectiveInitiativeStatus(row: ObjectiveInitiativeRow): string {
  switch (row.state) {
    case 'rolledUp':
      return `${row.warningCount} warning${pluralWarning(row.warningCount)}`
    case 'completed':
      return 'Completed'
    case 'unassigned':
      return 'Unassigned'
    case 'scheduled':
      return 'Scheduled'
    case 'backlog':
      return 'In backlog'
    case 'onSchedule':
      return 'On schedule'
  }
}

/** One warning label attached to a specific issue; its `why` is the rule's own sentence. */
export interface InitiativeIssueWarning {
  flag: HealthFlag
  label: string
  why: string
  tone: 'risk' | 'watch'
}

/** A specific issue named by one or more health rules. */
export interface InitiativeWarningIssue {
  item: Item
  warnings: InitiativeIssueWarning[]
}

/**
 * An expanded initiative's findings, split by what they are about: warnings on the initiative
 * itself, specific connected issues a reader can open, and findings about the whole subtree that
 * name no one issue.
 */
export interface InitiativeWarningReading {
  /** Warnings on the initiative itself — its own dates or blocker. */
  own: InitiativeIssueWarning[]
  /** Specific connected issues named by one or more work-below health rules. */
  issues: InitiativeWarningIssue[]
  /** Subtree-level findings that name no particular issue, such as stale work below. */
  general: InitiativeIssueWarning[]
}

const ISSUE_WARNING_LABELS: Partial<Record<HealthFlag, string>> = {
  blocked: 'Blocked',
  waiting: 'Waiting',
  cancelled: 'Cancelled',
  unowned: 'Unowned',
  lateStart: 'Late start',
  overdue: 'Overdue',
  dueBeforeTarget: 'Due before target',
  uncommitted: 'In backlog',
  outlasted: 'Ends later',
}

/**
 * The findings behind an initiative's health reading, split into the initiative's own warnings,
 * the specific connected issues they name, and subtree findings that name no issue. A rule that
 * names items keeps its items in the order the rule found them; an issue named by more than one
 * rule is one row with every warning label. The initiative's own rules stay in `own` even when
 * they name dependent cards, so they never read as warnings on the work below.
 */
export function initiativeWarningReading(
  health: InitiativeHealth,
  itemsById: ReadonlyMap<string, Item>,
): InitiativeWarningReading {
  const own: InitiativeIssueWarning[] = []
  const issues: InitiativeWarningIssue[] = []
  const byIssue = new Map<string, InitiativeWarningIssue>()
  const general: InitiativeIssueWarning[] = []
  for (const flag of health.flags) {
    const warning: InitiativeIssueWarning = {
      flag: flag.flag,
      label: ISSUE_WARNING_LABELS[flag.flag] ?? flag.label,
      why: flag.why,
      tone: flag.tone,
    }
    if (isOwnHealthFlag(flag.flag)) {
      own.push(warning)
      continue
    }
    const named = (flag.items ?? [])
      .map((id) => itemsById.get(id))
      .filter((item): item is Item => item !== undefined)
    if (named.length === 0) {
      general.push(warning)
      continue
    }
    for (const item of named) {
      let entry = byIssue.get(item.id)
      if (!entry) {
        entry = { item, warnings: [] }
        byIssue.set(item.id, entry)
        issues.push(entry)
      }
      if (!entry.warnings.some((existing) => existing.flag === warning.flag)) entry.warnings.push(warning)
    }
  }
  return { own, issues, general }
}
