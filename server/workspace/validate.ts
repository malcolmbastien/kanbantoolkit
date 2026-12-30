/**
 * What the server will accept as an item.
 *
 * The client sends a whole card, so the server checks the whole card rather than trusting it: every
 * field is the type it claims to be, every string has a ceiling, and the lists have a length. What
 * comes back is *this* function's object, not the caller's, so nothing unlisted can reach a column.
 */

import type {
  Board,
  BoardCategory,
  BoardFlow,
  BoardLabel,
  BoardTemplate,
  ChecklistEntry,
  CriterionCheck,
  Edge,
  InitiativeCategory,
  Item,
  ItemLink,
  ItemLogEntry,
  ItemLogKind,
  IssueType,
  KeyResult,
  Lane,
  LaneKind,
  Objective,
  Period,
  Placement,
  Stage,
  TemplateFlow,
  TemplateLane,
  User,
} from '../../src/domain/types'
import { MAX_CRITERIA_CHECKS } from '../../src/domain/exitCriteria'
import { effectiveStage, isDiscoveryStage } from '../../src/domain/lanes'
import { safeExternalUrl } from '../../src/domain/externalLink'
import { isTypeIconKey } from '../../src/domain/typeIcons'
import { isFlowColor } from '../../src/domain/flows'
import { ensureGeneralCategory, GENERAL_CATEGORY_ID, GENERAL_CATEGORY_NAME } from '../../src/domain/boardOrganization'
import type { Vocabulary, Workspace } from './types'

const LIMITS = { id: 100, title: 300, description: 20_000, text: 2_000, list: 200, log: 2_000 } as const

const PRIORITIES = new Set(['urgent', 'high', 'medium', 'low'])
/** An ISO day, and nothing else: the shape a due date is stored and compared in. */
const DAY = /^\d{4}-\d{2}-\d{2}$/
const STAGES = new Set<Stage>(['backlog', 'notStarted', 'inProgress', 'done', 'ideas', 'explore', 'readyToCommit', 'committed'])
const KINDS = new Set<ItemLogKind>([
  'created',
  'moved',
  'edited',
  'linked',
  'unlinked',
  'blocked',
  'unblocked',
  'archived',
  'discarded',
  'cancelled',
  'unarchived',
  'noted',
  'limit',
])

function text(value: unknown, limit: number): string | undefined {
  return typeof value === 'string' ? value.slice(0, limit) : undefined
}

function requiredText(value: unknown, limit: number): string | undefined {
  const cleaned = text(value, limit)
  return cleaned && cleaned.trim() ? cleaned : undefined
}

function number(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined
}

function boolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined
}

function strings(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined
  return value.filter((entry): entry is string => typeof entry === 'string').slice(0, LIMITS.list).map((entry) => entry.slice(0, LIMITS.id))
}

function stage(value: unknown): Stage | undefined {
  return typeof value === 'string' && STAGES.has(value as Stage) ? (value as Stage) : undefined
}

function laneKind(value: unknown): LaneKind | undefined {
  return value === 'queue' || value === 'active' ? value : undefined
}

function checklist(value: unknown): ChecklistEntry[] | undefined {
  if (!Array.isArray(value)) return undefined
  return value
    .slice(0, LIMITS.list)
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return undefined
      const raw = entry as Record<string, unknown>
      const id = requiredText(raw.id, LIMITS.id)
      const line = text(raw.text, LIMITS.text)
      if (!id || line === undefined) return undefined
      const point: ChecklistEntry = { id, text: line, done: raw.done === true }
      const assigneeId = requiredText(raw.assigneeId, LIMITS.id)
      if (assigneeId !== undefined) point.assigneeId = assigneeId
      const dueDate = text(raw.dueDate, LIMITS.id)
      if (dueDate !== undefined && DAY.test(dueDate)) point.dueDate = dueDate
      const doneAt = number(raw.doneAt)
      if (doneAt !== undefined) point.doneAt = doneAt
      return point
    })
    .filter((entry): entry is ChecklistEntry => entry !== undefined)
}

/**
 * A card's ticks: one per criterion (the first stays), each with an id, a time and optionally who
 * and why. Entries that are not ticks are dropped first and the ceiling is applied to what is left,
 * so a long list of junk cannot push a real tick out.
 */
function criteriaChecks(value: unknown): CriterionCheck[] | undefined {
  if (!Array.isArray(value)) return undefined
  const seen = new Set<string>()
  const checks: CriterionCheck[] = []
  for (const entry of value) {
    if (!entry || typeof entry !== 'object') continue
    const raw = entry as Record<string, unknown>
    const criterionId = typeof raw.criterionId === 'string' ? raw.criterionId : undefined
    const at = number(raw.at)
    if (!criterionId?.trim() || criterionId.length > LIMITS.id || at === undefined || seen.has(criterionId)) continue
    seen.add(criterionId)
    const check: CriterionCheck = { criterionId, at }
    const by = text(raw.by, LIMITS.id)
    if (by !== undefined) check.by = by
    const note = text(raw.note, LIMITS.text)
    if (note !== undefined) check.note = note
    checks.push(check)
  }
  return checks.slice(0, MAX_CRITERIA_CHECKS)
}

function log(value: unknown): ItemLogEntry[] | undefined {
  if (!Array.isArray(value)) return undefined
  return value
    .slice(0, LIMITS.log)
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return undefined
      const raw = entry as Record<string, unknown>
      const id = requiredText(raw.id, LIMITS.id)
      const at = number(raw.at)
      const kind = text(raw.kind, 20)
      if (!id || at === undefined || !kind || !KINDS.has(kind as ItemLogKind)) return undefined

      const line: ItemLogEntry = { id, at, kind: kind as ItemLogKind }
      const by = text(raw.by, LIMITS.id)
      if (by !== undefined) line.by = by
      const via = text(raw.via, LIMITS.id)
      if (via !== undefined) line.via = via
      const note = text(raw.note, LIMITS.text)
      if (note !== undefined) line.note = note
      const mentions = strings(raw.mentions)
      // A note with no names is written without the field, so old and new entries have one shape.
      if (mentions !== undefined && mentions.length > 0) line.mentions = [...new Set(mentions)]
      const fromLaneId = text(raw.fromLaneId, LIMITS.id)
      if (fromLaneId !== undefined) line.fromLaneId = fromLaneId
      const toLaneId = text(raw.toLaneId, LIMITS.id)
      if (toLaneId !== undefined) line.toLaneId = toLaneId
      const fromStage = stage(raw.fromStage)
      if (fromStage !== undefined) line.fromStage = fromStage
      const toStage = stage(raw.toStage)
      if (toStage !== undefined) line.toStage = toStage
      const toLaneKind = laneKind(raw.toLaneKind)
      if (toLaneKind !== undefined) line.toLaneKind = toLaneKind
      const boardId = text(raw.boardId, LIMITS.id)
      if (boardId !== undefined) line.boardId = boardId
      return line
    })
    .filter((entry): entry is ItemLogEntry => entry !== undefined)
}

export function parseItem(input: unknown): Item | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const raw = input as Record<string, unknown>

  const id = requiredText(raw.id, LIMITS.id)
  const title = requiredText(raw.title, LIMITS.title)
  const typeId = requiredText(raw.typeId, LIMITS.id)
  const createdAt = number(raw.createdAt)
  if (!id || !title || !typeId || createdAt === undefined) return null

  const item: Item = { id, title, typeId, createdAt }

  const description = text(raw.description, LIMITS.description)
  if (description !== undefined) item.description = description
  const createdById = text(raw.createdById, LIMITS.id)
  if (createdById !== undefined) item.createdById = createdById
  const initiativeCategoryId = text(raw.initiativeCategoryId, LIMITS.id)
  if (initiativeCategoryId !== undefined) item.initiativeCategoryId = initiativeCategoryId
  const tagIds = strings(raw.tagIds)
  if (tagIds !== undefined) item.tagIds = tagIds
  const assignees = strings(raw.assignees)
  if (assignees !== undefined) item.assignees = assignees
  const priority = text(raw.priority, 20)
  if (priority !== undefined && PRIORITIES.has(priority)) item.priority = priority as Item['priority']
  const targetStartDate = text(raw.targetStartDate, 10)
  if (targetStartDate !== undefined) item.targetStartDate = targetStartDate
  const targetEndDate = text(raw.targetEndDate, 10)
  if (targetEndDate !== undefined) item.targetEndDate = targetEndDate
  // A day, or nothing: an imported promise that is not a date is dropped rather than stored as
  // something no reader can compare (the target dates keep their looser rule, so an old file is
  // not rejected for them).
  const dueDate = text(raw.dueDate, 10)
  if (dueDate !== undefined && DAY.test(dueDate)) item.dueDate = dueDate
  // A link is an address a browser may follow, and a label that belongs to one: an address with no
  // label is still a link (the chip shows the host), and a label with no address is not.
  const externalUrl = safeExternalUrl(typeof raw.externalUrl === 'string' ? raw.externalUrl.slice(0, 2000) : undefined)
  if (externalUrl !== undefined) {
    item.externalUrl = externalUrl
    const externalLabel = text(raw.externalLabel, LIMITS.title)?.trim()
    if (externalLabel) item.externalLabel = externalLabel
  }
  const rev = number(raw.rev)
  if (rev !== undefined) item.rev = rev
  const updatedAt = number(raw.updatedAt)
  if (updatedAt !== undefined) item.updatedAt = updatedAt
  if (raw.resolvedAt === null) item.resolvedAt = null
  else if (number(raw.resolvedAt) !== undefined) item.resolvedAt = number(raw.resolvedAt)
  const lastMoveReason = text(raw.lastMoveReason, LIMITS.text)
  if (lastMoveReason !== undefined) item.lastMoveReason = lastMoveReason
  const blocked = boolean(raw.blocked)
  if (blocked !== undefined) item.blocked = blocked
  const blockedReason = text(raw.blockedReason, LIMITS.text)
  if (blockedReason !== undefined) item.blockedReason = blockedReason
  const archived = boolean(raw.archived)
  if (archived !== undefined) item.archived = archived
  const archivedAt = number(raw.archivedAt)
  if (archivedAt !== undefined) item.archivedAt = archivedAt
  const discarded = boolean(raw.discarded)
  if (discarded !== undefined) item.discarded = discarded
  const entries = checklist(raw.checklist)
  if (entries?.length) item.checklist = entries
  const checks = criteriaChecks(raw.criteriaChecks)
  if (checks?.length) item.criteriaChecks = checks
  const history = log(raw.log)
  if (history?.length) item.log = history

  return item
}

/**
 * The entries a history append carries.
 *
 * An append says what happened and nothing else, so every entry must be one this server can store:
 * unlike an import, a malformed entry is refused rather than dropped, because the caller would
 * otherwise believe it landed. The ceiling is the same one an item's log has.
 */
export function parseHistory(value: unknown): ItemLogEntry[] | undefined {
  if (!Array.isArray(value) || value.length === 0 || value.length > LIMITS.log) return undefined
  const entries = log(value)
  return entries?.length === value.length ? entries : undefined
}

/**
 * A whole workspace, as the browser hands it over.
 *
 * The rules are the ones the item parser already keeps, applied at the top: every list is a list,
 * every row is an object with an id, and each list has a ceiling. What the writer then does is read
 * each column defensively, so a row that survives this cannot make a statement fail. An item the
 * item parser refuses is dropped rather than failing the import — the person's boards and cards are
 * worth keeping even if one of them is not shaped as this version expects.
 *
 * A lane names its flow, so a workspace that has lanes must name their flows too. An older file is
 * migrated by the browser before it is sent (the store's own migrate), and a payload that arrives
 * without them is refused rather than half-read: inventing a tree here would put a card in a flow
 * its own file never mentioned.
 */
export function parseWorkspace(input: unknown): Workspace | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const raw = input as Record<string, unknown>

  const isRow = (row: unknown) =>
    Boolean(row) && typeof row === 'object' && typeof (row as Record<string, unknown>).id === 'string'

  const rows = <T>(value: unknown, limit: number): T[] =>
    Array.isArray(value) ? (value.filter(isRow).slice(0, limit) as T[]) : []

  const items = (Array.isArray(raw.items) ? raw.items.slice(0, 5_000) : [])
    .map(parseItem)
    .filter((item): item is Item => item !== null)

  const boards = rows<Board>(raw.boards, 200)
  if (!boards.length) return null
  const lanes = rows<Lane>(raw.lanes, 2_000)
  const flows = rows<BoardFlow>(raw.flows, 1_000).map((flow) => {
    const next = { ...flow }
    if (!isFlowColor(next.color)) delete next.color
    if (!isTypeIconKey(next.icon)) delete next.icon
    return next
  })
  if (flows.some((flow) => flow.kind !== 'cards' && flow.kind !== 'initiatives' && flow.kind !== 'discovery')) return null
  if (lanes.length > 0 && flows.length === 0) return null

  const placements = rows<Placement>(raw.placements, 20_000)
  const discovery = new Set(
    placements
      .filter((placement) => isDiscoveryStage(effectiveStage(lanes, placement.laneId)))
      .map((placement) => placement.itemId),
  )
  const rawCategories = rows<BoardCategory>(raw.boardCategories, 100)
    .filter(
      (category) =>
        typeof category.id === 'string' &&
        typeof category.name === 'string' &&
        category.name.trim().length > 0 &&
        category.name.trim().toLowerCase() !== 'unfiled' &&
        category.id !== 'unfiled' &&
        category.id !== 'general' &&
        category.name.trim().toLowerCase() !== 'general',
    )
    .map((category) => ({ id: category.id, name: category.name.trim().slice(0, LIMITS.title) }))
  const boardCategories = ensureGeneralCategory(rawCategories)
  const liveCategoryIds = new Set(boardCategories.map((category) => category.id))
  const boardsWithCategory = boards.map((board) => ({
    ...board,
    boardCategoryId:
      board.boardCategoryId && liveCategoryIds.has(board.boardCategoryId)
        ? board.boardCategoryId
        : GENERAL_CATEGORY_ID,
  }))
  return {
    users: rows<User>(raw.users, 2_000),
    issueTypes: rows<IssueType>(raw.issueTypes, 500),
    items,
    edges: rows<Edge>(raw.edges, 20_000),
    links: rows<ItemLink>(raw.links, 20_000).filter((link) => !discovery.has(link.from) && !discovery.has(link.to)),
    periods: rows<Period>(raw.periods, 500),
    objectives: rows<Objective>(raw.objectives, 2_000),
    keyResults: rows<KeyResult>(raw.keyResults, 5_000),
    boardTemplates: rows<BoardTemplate>(raw.boardTemplates, 200),
    boardCategories: boardCategories,
    boardLabels: rows<BoardLabel>(raw.boardLabels, 200)
      .filter((label) => typeof label.id === 'string' && typeof label.name === 'string' && label.name.trim().length > 0)
      .map((label) => ({
        id: label.id,
        name: label.name.trim().slice(0, LIMITS.title),
        color: typeof label.color === 'string' && label.color.trim() ? label.color.trim().slice(0, 30) : '#64748b',
      })),
    savedFilters: Array.isArray(raw.savedFilters) ? raw.savedFilters.slice(0, 200) : [],
    collapsedLanes:
      raw.collapsedLanes && typeof raw.collapsedLanes === 'object' && !Array.isArray(raw.collapsedLanes)
        ? (raw.collapsedLanes as Record<string, boolean>)
        : {},
    boardId: typeof raw.boardId === 'string' ? raw.boardId : boards[0].id,
    boards: boardsWithCategory,
    flows,
    lanes,
    placements,
  }
}

/* ------------------------------------------------------------------ *
 * The workspace's words — types, templates, objectives, key results
 * ------------------------------------------------------------------ */

/** The ceilings a vocabulary document may not exceed — the workspace parser's own. */
export const VOCABULARY_LIMITS = {
  issueTypes: 500,
  boardTemplates: 200,
  boardCategories: 100,
  boardLabels: 200,
  periods: 500,
  objectives: 2_000,
  keyResults: 5_000,
} as const

const rowId = (row: unknown): string | undefined =>
  row && typeof row === 'object' && typeof (row as Record<string, unknown>).id === 'string'
    ? (row as Record<string, unknown>).id as string
    : undefined

/**
 * Rows of one list, strictly: a list, under its ceiling, every row with a unique id.
 *
 * Stricter than the import's rows because this is a *replacement*: a duplicate id or an over-long
 * list would silently delete rows the sender never saw, and a write that drops work is worse than
 * one that refuses it.
 */
function vocabularyRows(value: unknown, limit: number): Record<string, unknown>[] | null {
  if (!Array.isArray(value) || value.length > limit) return null
  const seen = new Set<string>()
  const rows: Record<string, unknown>[] = []
  for (const row of value) {
    const id = rowId(row)
    if (!id || id.length > LIMITS.id || seen.has(id)) return null
    seen.add(id)
    rows.push(row as Record<string, unknown>)
  }
  return rows
}

/** One issue type: a label, a colour, and its icon when it carries one. */
const canonicalIssueType = (t: IssueType): IssueType => ({
  id: t.id,
  name: t.name,
  color: t.color,
  ...(isTypeIconKey(t.icon) ? { icon: t.icon } : {}),
})

const parseIssueType = (raw: Record<string, unknown>): IssueType | null => {
  const id = requiredText(raw.id, LIMITS.id)
  const name = requiredText(raw.name, LIMITS.title)
  if (!id || !name) return null
  // An icon key outside the curated set is dropped, like a missing colour is defaulted: one
  // unknown glyph must not make a whole workspace unreadable. A known key is kept as sent.
  return { id, name, color: text(raw.color, 20) || '#64748b', ...(isTypeIconKey(raw.icon) ? { icon: raw.icon } : {}) }
}

/**
 * One template: its flows and their keyed lanes.
 *
 * A team template keeps its cards flows and the initiatives flow above them; a program template is
 * its initiatives flow alone. Refused rather than repaired when a lane names
 * a flow the template does not have, when a flow is neither kind, or when a parent names a lane that
 * is not there: a template is what a board is made from, and one that cannot be made from is not a
 * design.
 */
const parseTemplate = (raw: Record<string, unknown>): BoardTemplate | null => {
  const id = requiredText(raw.id, LIMITS.id)
  const name = requiredText(raw.name, LIMITS.title)
  const band = raw.band === 'program' || raw.band === 'portfolio' ? raw.band : 'team'
  const flowsRaw = raw.flows
  if (!id || !name || !Array.isArray(flowsRaw) || flowsRaw.length === 0 || flowsRaw.length > 100) return null
  const flows: TemplateFlow[] = []
  for (const value of flowsRaw) {
    if (!value || typeof value !== 'object') return null
    const flow = value as Record<string, unknown>
    const key = requiredText(flow.key, LIMITS.id)
    const flowName = requiredText(flow.name, LIMITS.title)
    // Templates describe delivery flows only: a team's cards and the organisation's initiatives.
    // The discovery flow is board infrastructure and never part of a template.
    if (!key || !flowName || (flow.kind !== 'cards' && flow.kind !== 'initiatives')) return null
    flows.push({
      key,
      kind: flow.kind,
      name: flowName,
      ...(isFlowColor(flow.color) ? { color: flow.color } : {}),
      ...(isTypeIconKey(flow.icon) ? { icon: flow.icon } : {}),
      order: number(flow.order) ?? 0,
    })
  }
  if (new Set(flows.map((f) => f.key)).size !== flows.length) return null
  // A board has exactly one initiatives flow, so a template cannot name two.
  if (flows.filter((f) => f.kind === 'initiatives').length > 1) return null

  const lanesRaw = raw.lanes
  if (!Array.isArray(lanesRaw) || lanesRaw.length > 500) return null
  const lanes: TemplateLane[] = []
  for (const value of lanesRaw) {
    if (!value || typeof value !== 'object') return null
    const lane = value as Record<string, unknown>
    const key = requiredText(lane.key, LIMITS.id)
    const flowKey = requiredText(lane.flowKey, LIMITS.id)
    if (!key || !flowKey || !flows.some((f) => f.key === flowKey)) return null
    const parentKey = lane.parentKey === null || lane.parentKey === undefined ? null : requiredText(lane.parentKey, LIMITS.id)
    if (parentKey === undefined) return null
    lanes.push({
      key,
      flowKey,
      parentKey,
      order: number(lane.order) ?? 0,
      name: text(lane.name, LIMITS.title) ?? '',
      ...(typeof lane.orientation === 'string' ? { orientation: lane.orientation as TemplateLane['orientation'] } : {}),
      ...(typeof lane.stage === 'string' ? { stage: lane.stage as Stage } : {}),
      ...(number(lane.wipLimit) !== undefined ? { wipLimit: number(lane.wipLimit) } : {}),
      ...(text(lane.description, LIMITS.text) ? { description: text(lane.description, LIMITS.text) } : {}),
      ...(laneKind(lane.kind) !== undefined ? { kind: laneKind(lane.kind) } : {}),
    })
  }
  const laneKeys = new Set(lanes.map((l) => l.key))
  if (laneKeys.size !== lanes.length) return null
  if (lanes.some((l) => l.parentKey !== null && !laneKeys.has(l.parentKey))) return null

  // A template's initiative categories are a board's own labels, carried with the design. None is
  // the absence of a category, so it is not an entry here — the same rule a board's own list keeps.
  const initiativeCategories: InitiativeCategory[] = []
  if (raw.initiativeCategories !== undefined) {
    if (!Array.isArray(raw.initiativeCategories) || raw.initiativeCategories.length > 100) return null
    const seen = new Set<string>()
    for (const value of raw.initiativeCategories) {
      if (!value || typeof value !== 'object') return null
      const category = value as Record<string, unknown>
      const categoryId = requiredText(category.id, LIMITS.id)
      const categoryName = requiredText(category.name, LIMITS.title)
      if (!categoryId || !categoryName || seen.has(categoryId) || /^none$/i.test(categoryName)) return null
      seen.add(categoryId)
      initiativeCategories.push({
        id: categoryId,
        name: categoryName,
        color: text(category.color, 20) || '#64748b',
        ...(isTypeIconKey(category.icon) ? { icon: category.icon } : {}),
      })
    }
  }

  return {
    id,
    name,
    band,
    flows,
    lanes,
    ...(initiativeCategories.length ? { initiativeCategories } : {}),
    ...(requiredText(raw.defaultCardTypeId, LIMITS.id) ? { defaultCardTypeId: requiredText(raw.defaultCardTypeId, LIMITS.id) } : {}),
    ...(raw.wipEnforcement === 'justify' || raw.wipEnforcement === 'block' || raw.wipEnforcement === 'visualize'
      ? { wipEnforcement: raw.wipEnforcement }
      : {}),
  }
}

const parsePeriod = (raw: Record<string, unknown>): Period | null => {
  const id = requiredText(raw.id, LIMITS.id)
  const name = requiredText(raw.name, 40)
  if (!id || !name) return null
  const start = text(raw.start, 10)
  const end = text(raw.end, 10)
  return {
    id,
    name,
    ...(start ? { start } : {}),
    ...(end ? { end } : {}),
  }
}

const parseObjective = (raw: Record<string, unknown>): Objective | null => {
  const id = requiredText(raw.id, LIMITS.id)
  const title = requiredText(raw.title, LIMITS.title)
  if (!id || !title) return null
  const description = text(raw.description, LIMITS.text)
  const order = number(raw.order)
  return {
    id,
    title,
    ...(description ? { description } : {}),
    periodId: text(raw.periodId, LIMITS.id) ?? '',
    ...(order !== undefined ? { order } : {}),
  }
}

const parseKeyResult = (raw: Record<string, unknown>): KeyResult | null => {
  const id = requiredText(raw.id, LIMITS.id)
  const objectiveId = requiredText(raw.objectiveId, LIMITS.id)
  const title = requiredText(raw.title, LIMITS.title)
  return id && objectiveId && title ? { id, objectiveId, title } : null
}

/** A template as comparison sees it: fields in a fixed order, lists sorted by key. */
export function canonicalTemplate(template: BoardTemplate): BoardTemplate {
  return {
    id: template.id,
    name: template.name,
    band: template.band,
    flows: [...template.flows]
      .map((f) => ({
        key: f.key,
        kind: f.kind,
        name: f.name,
        ...(isFlowColor(f.color) ? { color: f.color } : {}),
        ...(isTypeIconKey(f.icon) ? { icon: f.icon } : {}),
        order: f.order,
      }))
      .sort((a, b) => a.key.localeCompare(b.key)),
    lanes: [...template.lanes]
      .map((l) => ({
        key: l.key,
        flowKey: l.flowKey,
        parentKey: l.parentKey,
        order: l.order,
        name: l.name,
        ...(l.orientation ? { orientation: l.orientation } : {}),
        ...(l.stage ? { stage: l.stage } : {}),
        ...(l.wipLimit !== undefined ? { wipLimit: l.wipLimit } : {}),
        ...(l.description ? { description: l.description } : {}),
        ...(l.kind ? { kind: l.kind } : {}),
      }))
      .sort((a, b) => a.key.localeCompare(b.key)),
    ...(template.initiativeCategories?.length
      ? {
          initiativeCategories: template.initiativeCategories.map((category) => ({
            id: category.id,
            name: category.name,
            color: category.color,
            ...(isTypeIconKey(category.icon) ? { icon: category.icon } : {}),
          })),
        }
      : {}),
    ...(template.defaultCardTypeId ? { defaultCardTypeId: template.defaultCardTypeId } : {}),
    ...(template.wipEnforcement ? { wipEnforcement: template.wipEnforcement } : {}),
  }
}

export const canonicalPeriod = (period: Period): Period => ({
  id: period.id,
  name: period.name,
  ...(period.start ? { start: period.start } : {}),
  ...(period.end ? { end: period.end } : {}),
})

export const canonicalObjective = (objective: Objective): Objective => ({
  id: objective.id,
  title: objective.title,
  ...(objective.description ? { description: objective.description } : {}),
  periodId: objective.periodId,
  ...(objective.order !== undefined ? { order: objective.order } : {}),
})

export const canonicalKeyResult = (result: KeyResult): KeyResult => ({
  id: result.id,
  objectiveId: result.objectiveId,
  title: result.title,
})

export const canonicalBoardCategory = (category: BoardCategory): BoardCategory => ({
  id: category.id,
  name: category.name,
})

export const canonicalBoardLabel = (label: BoardLabel): BoardLabel => ({
  id: label.id,
  name: label.name,
  color: label.color,
})

/**
 * The workspace's words, as the app writes them.
 *
 * The same discipline as the board design: the document is the whole truth about these lists, so a
 * row the sender did not send is gone — which is why a malformed list is refused rather than
 * filtered, and why the parse returns canonical objects a comparison can trust.
 */
export function parseVocabulary(input: unknown): Vocabulary | null {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return null
  const raw = input as Record<string, unknown>

  const issueTypesRaw = vocabularyRows(raw.issueTypes, VOCABULARY_LIMITS.issueTypes)
  const templatesRaw = vocabularyRows(raw.boardTemplates, VOCABULARY_LIMITS.boardTemplates)
  const categoriesRaw = vocabularyRows(raw.boardCategories ?? [], VOCABULARY_LIMITS.boardCategories)
  const labelsRaw = vocabularyRows(raw.boardLabels ?? [], VOCABULARY_LIMITS.boardLabels)
  const periodsRaw = vocabularyRows(raw.periods, VOCABULARY_LIMITS.periods)
  const objectivesRaw = vocabularyRows(raw.objectives, VOCABULARY_LIMITS.objectives)
  const keyResultsRaw = vocabularyRows(raw.keyResults, VOCABULARY_LIMITS.keyResults)
  if (!issueTypesRaw || !templatesRaw || !categoriesRaw || !labelsRaw || !periodsRaw || !objectivesRaw || !keyResultsRaw) return null

  const issueTypes = issueTypesRaw.map(parseIssueType)
  const boardTemplates = templatesRaw.map(parseTemplate)
  const periods = periodsRaw.map(parsePeriod)
  const objectives = objectivesRaw.map(parseObjective)
  const keyResults = keyResultsRaw.map(parseKeyResult)
  if (issueTypes.some((t) => t === null) || boardTemplates.some((t) => t === null)) return null
  if (periods.some((p) => p === null) || objectives.some((o) => o === null) || keyResults.some((k) => k === null)) return null
  const boardCategories: BoardCategory[] = []
  for (const row of categoriesRaw) {
    const id = requiredText(row.id, LIMITS.id)
    const name = requiredText(row.name, LIMITS.title)
    if (!id || !name || id === 'unfiled' || name.toLowerCase() === 'unfiled') return null
    if (id === GENERAL_CATEGORY_ID) {
      if (name.toLowerCase() !== GENERAL_CATEGORY_NAME.toLowerCase()) return null
      boardCategories.push({ id, name: GENERAL_CATEGORY_NAME })
      continue
    }
    if (name.toLowerCase() === GENERAL_CATEGORY_NAME.toLowerCase()) return null
    boardCategories.push({ id, name })
  }
  if (!boardCategories.some((category) => category.id === GENERAL_CATEGORY_ID)) return null
  const boardLabels: BoardLabel[] = []
  for (const row of labelsRaw) {
    const id = requiredText(row.id, LIMITS.id)
    const name = requiredText(row.name, LIMITS.title)
    if (!id || !name) return null
    boardLabels.push({ id, name, color: text(row.color, 20) || '#64748b' })
  }

  return {
    issueTypes: (issueTypes as IssueType[]).map(canonicalIssueType),
    boardTemplates: (boardTemplates as BoardTemplate[]).map(canonicalTemplate),
    boardCategories: ensureGeneralCategory(boardCategories).map(canonicalBoardCategory),
    boardLabels: boardLabels.map(canonicalBoardLabel),
    periods: (periods as Period[]).map(canonicalPeriod),
    objectives: (objectives as Objective[]).map(canonicalObjective),
    keyResults: (keyResults as KeyResult[]).map(canonicalKeyResult),
  }
}

/** A key result whose objective is not in the document would point at nothing. */
export function vocabularyObjectivesKnown(vocabulary: Vocabulary): boolean {
  const ids = new Set(vocabulary.objectives.map((o) => o.id))
  return vocabulary.keyResults.every((k) => ids.has(k.objectiveId))
}

/** An objective committed for a period the document does not carry would point at nothing. */
export function vocabularyPeriodsKnown(vocabulary: Vocabulary): boolean {
  const ids = new Set(vocabulary.periods.map((p) => p.id))
  return vocabulary.objectives.every((o) => o.periodId === '' || ids.has(o.periodId))
}
