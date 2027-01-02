/**
 * Writing a whole workspace.
 *
 * There is one writer, and it replaces the workspace rather than reconciling it: that is what the
 * first sign-in import needs, and what a test needs to put a known workspace in front of the read.
 * The incremental write path — a change with the revision it was based on — is task 118.3, and it
 * will sit beside this rather than replace it.
 *
 * Everything goes through one transaction, because a half-written workspace is worse than none.
 */

import { MAX_CRITERION_TEXT, MAX_EXIT_CRITERIA } from '../../src/domain/exitCriteria'
import { FLOW_DESCRIPTION_LIMIT, isFlowColor } from '../../src/domain/flows'
import { ensureGeneralCategory, GENERAL_CATEGORY_ID } from '../../src/domain/boardOrganization'
import { isTypeIconKey } from '../../src/domain/typeIcons'
import type { ExitCriterion, Item, Lane, Placement, ItemLogEntry } from '../../src/domain/types'
import { commitGuarded, failedAssertion, type Database, type Statement } from '../db'
import { requestFingerprint } from '../fingerprint'
import type { Workspace } from './types'
import type { Vocabulary } from './types'
import { WORKSPACE_ROW } from './types'

/** Children before parents, so a delete never trips a foreign key. */
const TABLES = [
  'workspace_structure',
  'board_activity',
  'attachments',
  'item_log',
  'item_checklist',
  'placements',
  'lanes',
  'board_flows',
  'board_initiative_categories',
  'board_tags',
  'board_members',
  'board_categories',
  'board_labels',
  'boards',
  'items',
  'edges',
  'links',
  'key_results',
  'objectives',
  'periods',
  'template_lanes',
  'template_flows',
  'template_initiative_categories',
  'board_templates',
  'people',
  'issue_types',
  'workspace',
] as const

type Row = Record<string, unknown>

/**
 * The tables that carry a `workspace_id` of their own.
 *
 * The children — a checklist, a log, a board's kinds and tags, a template's lanes — belong through
 * their parent, and are scoped by it: an item's checklist cannot be in a different workspace from
 * the item, so a second column would be a second thing to keep true.
 *
 * The settings row is absent for a different reason: its primary key *is* the workspace id, so it
 * carries the workspace as its identity rather than as a second column saying the same thing.
 */
const SCOPED = new Set([
  'workspace_structure',
  'board_activity',
  'board_members',
  'people',
  'issue_types',
  'boards',
  'board_categories',
  'board_labels',
  'board_flows',
  'lanes',
  'items',
  'item_log',
  'attachments',
  'placements',
  'edges',
  'links',
  'objectives',
  'periods',
  'key_results',
  'board_templates',
])

/**
 * How a table that carries no `workspace_id` of its own is cleared: through the parent the scope
 * already names, or — for the settings row — by its own primary key, which is the workspace.
 */
const CHILD_DELETE: Record<string, string> = {
  workspace: 'DELETE FROM workspace WHERE id = ?1',
  item_checklist: 'DELETE FROM item_checklist WHERE item_id IN (SELECT id FROM items WHERE workspace_id = ?1)',
  item_log: 'DELETE FROM item_log WHERE item_id IN (SELECT id FROM items WHERE workspace_id = ?1)',
  board_initiative_categories:
    'DELETE FROM board_initiative_categories WHERE board_id IN (SELECT id FROM boards WHERE workspace_id = ?1)',
  board_tags: 'DELETE FROM board_tags WHERE board_id IN (SELECT id FROM boards WHERE workspace_id = ?1)',
  template_lanes:
    'DELETE FROM template_lanes WHERE template_id IN (SELECT id FROM board_templates WHERE workspace_id = ?1)',
  template_flows:
    'DELETE FROM template_flows WHERE template_id IN (SELECT id FROM board_templates WHERE workspace_id = ?1)',
  template_initiative_categories:
    'DELETE FROM template_initiative_categories WHERE template_id IN (SELECT id FROM board_templates WHERE workspace_id = ?1)',
}

const value = <T>(input: T | undefined | null): T | null => input ?? null
const flag = (input: boolean | undefined): number | null => (input === undefined ? null : input ? 1 : 0)
const json = (input: unknown): string | null => (input === undefined ? null : JSON.stringify(input))

function add(statements: Statement[], table: string, row: Row, workspaceId: string): void {
  const scoped = SCOPED.has(table) ? { ...row, workspace_id: workspaceId } : row
  const columns = Object.keys(scoped)
  statements.push({
    sql: `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${columns.map((_, index) => `?${index + 1}`).join(', ')})`,
    params: Object.values(scoped),
  })
}

/**
 * A cell's exit criteria, as the JSON column it is stored in.
 *
 * A lane reaches the server unchecked field by field, so this is where they are made safe: keep the
 * entries that have an id (once each) and a text, cut to their ceilings. Both write sites use it.
 */
export function laneExtras(lane: Partial<Lane>): { exitCriteria: string | null } {
  const seen = new Set<string>()
  const criteria: ExitCriterion[] = []
  for (const entry of Array.isArray(lane.exitCriteria) ? (lane.exitCriteria as unknown[]) : []) {
    if (!entry || typeof entry !== 'object') continue
    const { id, text } = entry as Record<string, unknown>
    if (typeof id !== 'string' || !id.trim() || id.length > 100 || typeof text !== 'string' || seen.has(id)) continue
    seen.add(id)
    criteria.push({ id, text: text.slice(0, MAX_CRITERION_TEXT) })
  }
  return { exitCriteria: criteria.length > 0 ? JSON.stringify(criteria.slice(0, MAX_EXIT_CRITERIA)) : null }
}

/** An item's own columns, as the row they are stored in. */
function itemRow(item: Item): Row {
  return {
    id: item.id,
    title: item.title,
    description: value(item.description),
    type_id: item.typeId,
    created_by_id: value(item.createdById),
    initiative_category_id: value(item.initiativeCategoryId),
    tag_ids: json(item.tagIds),
    assignees: json(item.assignees),
    criteria_checks: json(item.criteriaChecks),
    priority: value(item.priority),
    target_start_date: value(item.targetStartDate),
    target_end_date: value(item.targetEndDate),
    due_date: value(item.dueDate),
    external_label: value(item.externalLabel),
    external_url: value(item.externalUrl),
    created_at: item.createdAt,
    updated_at: value(item.updatedAt),
    rev: value(item.rev),
    resolved_at: item.resolvedAt === undefined ? null : item.resolvedAt,
    last_move_reason: value(item.lastMoveReason),
    blocked: flag(item.blocked),
    blocked_reason: value(item.blockedReason),
    archived: flag(item.archived),
    archived_at: value(item.archivedAt),
    discarded: flag(item.discarded),
  }
}

/**
 * The item row and its checklist, plus the history.
 *
 * `appendHistory` is the save path: the row is updated in place and only entries whose id is not
 * stored yet are inserted, so a card's history grows by what happened rather than by its whole
 * length on every write. The whole-workspace write starts from empty tables and uses a plain insert.
 */
function addItem(statements: Statement[], item: Item, workspaceId: string, appendHistory = false): void {
  add(statements, 'items', itemRow(item), workspaceId)
  addChecklist(statements, item, workspaceId)
  addItemHistory(statements, item, workspaceId, appendHistory)
}

/** The card's checklist, as a whole set — small, and always written with the card. */
function addChecklist(statements: Statement[], item: Item, workspaceId: string): void {
  for (const [position, entry] of (item.checklist ?? []).entries()) {
    add(statements, 'item_checklist', {
      item_id: item.id,
      id: entry.id,
      text: entry.text,
      done: entry.done ? 1 : 0,
      assignee_id: value(entry.assigneeId),
      due_date: value(entry.dueDate),
      done_at: value(entry.doneAt),
      position,
    }, workspaceId)
  }
}

/** One history row, as it is stored. Shared by the workspace write, a save and an append. */
function historyRow(itemId: string, entry: ItemLogEntry, workspaceId: string): Row {
  return {
    item_id: itemId,
    id: entry.id,
    at: entry.at,
    kind: entry.kind,
    by_user: value(entry.by),
    via: value(entry.via),
    note: value(entry.note),
    mentions: json(entry.mentions),
    from_lane_id: value(entry.fromLaneId),
    to_lane_id: value(entry.toLaneId),
    from_stage: value(entry.fromStage),
    to_stage: value(entry.toStage),
    to_lane_kind: value(entry.toLaneKind),
    board_id: value(entry.boardId),
    workspace_id: workspaceId,
  }
}

/** An append: the entry is added only if its id is not stored yet. */
function historyStatement(itemId: string, entry: ItemLogEntry, workspaceId: string): Statement {
  const scoped = historyRow(itemId, entry, workspaceId)
  const columns = Object.keys(scoped)
  return {
    // scoped by its item: the log belongs to the card, which belongs to the workspace.
    sql: `INSERT OR IGNORE INTO item_log (${columns.join(', ')}) VALUES (${columns.map((_, index) => `?${index + 1}`).join(', ')})`,
    params: Object.values(scoped),
  }
}

/** The card's history: whole on a workspace write, only the unseen entries on a save. */
function addItemHistory(statements: Statement[], item: Item, workspaceId: string, append = false): void {
  for (const entry of item.log ?? []) {
    if (append) statements.push(historyStatement(item.id, entry, workspaceId))
    else add(statements, 'item_log', historyRow(item.id, entry, workspaceId), workspaceId)
  }
}

/**
 * Append entries to one card's history, without taking a revision.
 *
 * A move is arrangement: it changes where the card sits and what its log says, but not the card's
 * content version — a revision that changed on every drag would make a card somebody is editing
 * impossible to rearrange. The entry is still a fact, so it is written here rather than lost with
 * the browser that made it. Ids make the call idempotent: a retry appends nothing twice.
 */
export async function appendHistory(
  db: Database,
  itemId: string,
  entries: ItemLogEntry[],
  workspaceId: string,
  extra: Statement[] = [],
): Promise<void> {
  if (!entries.length && !extra.length) return
  const statements = entries.map((entry) => historyStatement(itemId, entry, workspaceId))
  if (entries.length) {
    // A history append is still a change to the card's clock: a move or a note updates the card
    // even though its content revision stays where it is.
    const at = Math.max(...entries.map((entry) => entry.at))
    statements.push({
      sql: 'UPDATE items SET updated_at = MAX(COALESCE(updated_at, 0), ?1) WHERE id = ?2 AND workspace_id = ?3',
      params: [at, itemId, workspaceId],
    })
  }
  statements.push(...extra)
  await db.batch(statements)
}

/**
 * The item's conditional claim: insert it when absent, or update it only while the row belongs to
 * this workspace and still carries the revision the caller read. A stale claim changes no row;
 * `commitGuarded` then rolls the whole unit back before checklist, edge, history or feed writes.
 */
function itemClaim(item: Item, workspaceId: string, baseRev: number): Statement {
  const row = itemRow(item)
  const columns = Object.keys(row)
  const updates = columns.filter((column) => column !== 'id')
  return {
    sql: `INSERT INTO items (${columns.join(', ')}, workspace_id)
          VALUES (${columns.map((_, index) => `?${index + 1}`).join(', ')}, ?${columns.length + 1})
          ON CONFLICT (id) DO UPDATE SET
            ${updates.map((column) => `${column} = excluded.${column}`).join(',\n            ')}
          WHERE items.workspace_id = excluded.workspace_id
            AND COALESCE(items.rev, 0) = ?${columns.length + 2}`,
    params: [...Object.values(row), workspaceId, baseRev],
  }
}

export interface ItemWriteOptions {
  /** The revision the caller read; a creation is based on 0. */
  baseRev: number
  key?: string
  /** Canonical request identity the key claimed; required whenever `key` is set. */
  fingerprint?: string
  audit?: Statement
  /** `undefined` leaves the parent alone; `null` detaches; a string replaces it. */
  parentId?: string | null
  /** Other statements that must land in the same unit, such as a dependency link. */
  extra?: Statement[]
}

/**
 * One item, saved whole, at a known revision.
 *
 * Direct callers in tests use this convenience form, where the item's own revision is the claim.
 * The HTTP and API paths call `writeItemAndPlacements` with the base revision the person read.
 */
export async function writeItem(
  db: Database,
  item: Item,
  workspaceId: string,
  key?: string,
  baseRev = item.rev ?? 0,
): Promise<boolean> {
  const fingerprint = key ? await requestFingerprint('item.write', { workspaceId, item }) : undefined
  return writeItemAndPlacements(db, item, [], workspaceId, {
    baseRev,
    ...(key && fingerprint ? { key, fingerprint } : {}),
  })
}

/**
 * An item and everything that changes with it, as one guarded unit.
 *
 * The revision claim is the first statement: absent cards are inserted, existing cards are updated
 * only when their stored revision still equals `baseRev`. A refused claim rolls back the unit, so
 * checklist, history, parent edge, placement, change-feed, idempotency and audit writes cannot land
 * separately or after a lost update. The caller decides how to answer `false` (usually 409).
 *
 * Placements are upserted by id, so the same writer serves a new placement and the renumbering of
 * every card in the lane it landed in. The item row is never deleted and reinserted: its history is
 * append-only and a delete would cascade through its placements and log.
 */
export async function writeItemAndPlacements(
  db: Database,
  item: Item,
  placements: Placement[],
  workspaceId: string,
  options: ItemWriteOptions,
): Promise<boolean> {
  if (options.key && !options.fingerprint) throw new Error('a keyed item write requires a request fingerprint')
  const statements: Statement[] = []

  if (options.key && options.fingerprint) {
    // Claim the key immediately after the revision claim and before any dependent write. A key
    // already present changes no row, the assertion aborts, and the whole unit rolls back so the
    // caller can answer the replay or the conflicting payload.
    statements.push({
      sql: `INSERT OR IGNORE INTO applied_writes (key, item_id, rev, fingerprint)
            VALUES (?1, ?2, ?3, ?4)`,
      params: [options.key, item.id, item.rev ?? 0, options.fingerprint],
    })
    statements.push(failedAssertion('changes() = 0'))
  }

  if (options.parentId !== undefined) {
    statements.push({
      sql: "DELETE FROM edges WHERE kind = 'decomposition' AND to_id = ?1 AND workspace_id = ?2",
      params: [item.id, workspaceId],
    })
    if (options.parentId) {
      statements.push({
        sql: 'INSERT INTO edges (id, kind, from_id, to_id, workspace_id) VALUES (?1, ?2, ?3, ?4, ?5)',
        params: [crypto.randomUUID(), 'decomposition', options.parentId, item.id, workspaceId],
      })
    }
  }

  // The checklist is a small whole-set replacement; the history is append-only, so only entries
  // that are not stored yet are inserted.
  statements.push({ sql: 'DELETE FROM item_checklist WHERE item_id = ?1', params: [item.id] })
  addChecklist(statements, item, workspaceId)
  addItemHistory(statements, item, workspaceId, true)

  // The trail shares the transaction, as every other access change does: a write that landed must
  // be explainable, and one that failed must not leave a claim that it happened.
  if (options.audit) statements.push(options.audit)

  for (const placement of placements) {
    statements.push({
      sql: `INSERT INTO placements (id, board_id, item_id, lane_id, lane_entered_at, rank, workspace_id)
            VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
            ON CONFLICT (id) DO UPDATE SET
              lane_id = excluded.lane_id,
              lane_entered_at = excluded.lane_entered_at,
              rank = excluded.rank`,
      params: [
        placement.id,
        placement.boardId,
        placement.itemId,
        placement.laneId,
        value(placement.laneEnteredAt),
        value(placement.rank),
        workspaceId,
      ],
    })
  }

  // The feed a second device reads. Written with the change, so a change that landed is a change
  // that is announced, and a batch that failed announced nothing.
  statements.push({ sql: 'INSERT INTO changes (item_id, rev, workspace_id) VALUES (?1, ?2, ?3)', params: [item.id, item.rev ?? 0, workspaceId] })

  if (options.key) {
    // Keep the one-day retention promise without touching the newly claimed key.
    statements.push({ sql: "DELETE FROM applied_writes WHERE at < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-1 day')" })
  }

  if (options.extra?.length) statements.push(...options.extra)

  return commitGuarded(db, itemClaim(item, workspaceId, options.baseRev), statements)
}

/** Whether this change has already been applied, so a retry can be answered instead of redone. */
export async function alreadyApplied(db: Database, key: string): Promise<boolean> {
  return Boolean(await db.get('SELECT 1 AS applied FROM applied_writes WHERE key = ?1', [key]))
}

/** The item and fingerprint a keyed change claimed, so a retry can be compared before replayed. */
export async function appliedItemOf(
  db: Database,
  key: string,
): Promise<{ itemId: string; rev: number; fingerprint: string | null } | undefined> {
  const row = await db.get<{ item_id: string; rev: number; fingerprint: string | null }>(
    'SELECT item_id, rev, fingerprint FROM applied_writes WHERE key = ?1',
    [key],
  )
  return row ? { itemId: row.item_id, rev: row.rev, fingerprint: row.fingerprint } : undefined
}

/** Types, templates, periods, objectives and key results, as rows — shared by the import and the document. */
function addVocabulary(statements: Statement[], vocabulary: Vocabulary, workspaceId: string): void {
  for (const type of vocabulary.issueTypes) {
    add(statements, 'issue_types', { id: type.id, name: type.name, color: type.color, icon: value(type.icon) }, workspaceId)
  }
  for (const [position, category] of ensureGeneralCategory(vocabulary.boardCategories ?? []).entries()) {
    add(statements, 'board_categories', { id: category.id, name: category.name, position }, workspaceId)
  }
  for (const [position, label] of (vocabulary.boardLabels ?? []).entries()) {
    add(statements, 'board_labels', { id: label.id, name: label.name, color: label.color, position }, workspaceId)
  }

  for (const template of vocabulary.boardTemplates) {
    add(statements, 'board_templates', {
      id: template.id,
      name: template.name,
      band: template.band,
      default_card_type_id: value(template.defaultCardTypeId),
      wip_enforcement: value(template.wipEnforcement),
    }, workspaceId)
    for (const [position, category] of (template.initiativeCategories ?? []).entries()) {
      add(statements, 'template_initiative_categories', {
        template_id: template.id,
        id: category.id,
        name: category.name,
        color: category.color,
        icon: value(isTypeIconKey(category.icon) ? category.icon : undefined),
        position,
      }, workspaceId)
    }
    for (const flow of template.flows ?? []) {
      add(statements, 'template_flows', {
        template_id: template.id,
        key: flow.key,
        kind: flow.kind,
        name: flow.name,
        color: value(isFlowColor(flow.color) ? flow.color : undefined),
        icon: value(isTypeIconKey(flow.icon) ? flow.icon : undefined),
        position: flow.order,
      }, workspaceId)
    }
    for (const lane of template.lanes) {
      add(statements, 'template_lanes', {
        template_id: template.id,
        key: lane.key,
        flow_key: lane.flowKey,
        parent_key: value(lane.parentKey),
        position: lane.order,
        name: lane.name,
        orientation: value(lane.orientation),
        stage: value(lane.stage),
        wip_limit: value(lane.wipLimit),
        description: value(lane.description),
        kind: value(lane.kind),
      }, workspaceId)
    }
  }

  for (const period of vocabulary.periods) {
    add(statements, 'periods', {
      id: period.id,
      name: period.name,
      start: value(period.start),
      end: value(period.end),
    }, workspaceId)
  }

  for (const [index, objective] of vocabulary.objectives.entries()) {
    add(statements, 'objectives', {
      id: objective.id,
      title: objective.title,
      description: value(objective.description),
      period_id: value(objective.periodId),
      // The document's own order is the fallback for a client written before objectives could be
      // reordered; a number on the objective is the reader's order and wins.
      position: objective.order ?? index,
    }, workspaceId)
  }

  for (const result of vocabulary.keyResults) {
    add(statements, 'key_results', { id: result.id, objective_id: result.objectiveId, title: result.title }, workspaceId)
  }
}

/**
 * Replace the workspace's vocabulary, in one guarded transaction, and keep its revision honest.
 *
 * The document is the whole truth about these lists: a row the sender did not send is gone, the way
 * a board's design does not keep a lane it was not told about. The sender says which revision it
 * worked from; the claim changes `vocabulary_rev` only when that revision still holds, and a
 * refused claim rolls back every list change with it. `false` means the caller should reread and
 * answer the conflict.
 */
export async function writeVocabulary(
  db: Database,
  workspaceId: string,
  vocabulary: Vocabulary,
  rev: number,
): Promise<boolean> {
  const claim: Statement = {
    sql: `INSERT INTO workspace (id, vocabulary_rev) VALUES (?1, ?2)
          ON CONFLICT (id) DO UPDATE SET vocabulary_rev = excluded.vocabulary_rev
          WHERE COALESCE(workspace.vocabulary_rev, 0) = ?3`,
    params: [workspaceId, rev + 1, rev],
  }
  const statements: Statement[] = [
    // Children before parents, and only this workspace's rows.
    { sql: 'DELETE FROM template_lanes WHERE template_id IN (SELECT id FROM board_templates WHERE workspace_id = ?1)', params: [workspaceId] },
    { sql: 'DELETE FROM template_flows WHERE template_id IN (SELECT id FROM board_templates WHERE workspace_id = ?1)', params: [workspaceId] },
    { sql: 'DELETE FROM template_initiative_categories WHERE template_id IN (SELECT id FROM board_templates WHERE workspace_id = ?1)', params: [workspaceId] },
    { sql: 'DELETE FROM board_templates WHERE workspace_id = ?1', params: [workspaceId] },
    { sql: 'DELETE FROM issue_types WHERE workspace_id = ?1', params: [workspaceId] },
    { sql: 'DELETE FROM board_categories WHERE workspace_id = ?1', params: [workspaceId] },
    { sql: 'DELETE FROM board_labels WHERE workspace_id = ?1', params: [workspaceId] },
    { sql: 'DELETE FROM objectives WHERE workspace_id = ?1', params: [workspaceId] },
    { sql: 'DELETE FROM periods WHERE workspace_id = ?1', params: [workspaceId] },
    { sql: 'DELETE FROM key_results WHERE workspace_id = ?1', params: [workspaceId] },
  ]
  addVocabulary(statements, vocabulary, workspaceId)
  // A board whose category was removed falls back to General in the same unit.
  statements.push({
    sql: `UPDATE boards SET board_category_id = 'general' WHERE workspace_id = ?1
             AND (board_category_id IS NULL OR board_category_id = ''
                  OR board_category_id NOT IN (SELECT id FROM board_categories WHERE workspace_id = ?1))`,
    params: [workspaceId],
  })
  return commitGuarded(db, claim, statements)
}

export async function writeWorkspace(
  db: Database,
  workspace: Workspace,
  workspaceId: string,
  audit?: Statement,
): Promise<void> {
  const generalCategories = ensureGeneralCategory(workspace.boardCategories ?? [])
  const categoryIds = new Set(generalCategories.map((category) => category.id))
  workspace = {
    ...workspace,
    boardCategories: generalCategories,
    boards: workspace.boards.map((board) => ({
      ...board,
      boardCategoryId:
        board.boardCategoryId && categoryIds.has(board.boardCategoryId) ? board.boardCategoryId : GENERAL_CATEGORY_ID,
    })),
  }
  // Only this workspace's rows: the import replaces one workspace, and another workspace's work is
  // not this transaction's to remove.
  const statements: Statement[] = TABLES.map((table) =>
    SCOPED.has(table)
      ? { sql: `DELETE FROM ${table} WHERE workspace_id = ?1`, params: [workspaceId] }
      : { sql: CHILD_DELETE[table], params: [workspaceId] },
  )

  for (const user of workspace.users) {
    add(statements, 'people', { id: user.id, name: user.name, avatar_url: value(user.avatarUrl) }, workspaceId)
  }

  workspace.boards.forEach((board, index) => {
    add(statements, 'boards', {
      id: board.id,
      name: board.name,
      band: board.band,
      description: board.description ?? '',
      archived: flag(board.archived),
      archived_at: value(board.archivedAt),
      linked_workflows: json(board.band === 'portfolio' ? undefined : board.linkedWorkflows),
      default_card_type_id: value(board.defaultCardTypeId),
      default_drop_lane_id: value(board.defaultDropLaneId),
      wip_enforcement: value(board.wipEnforcement),
      board_category_id: value(board.boardCategoryId),
      label_ids: json(board.labelIds),
      position: index,
    }, workspaceId)
    for (const [position, category] of (board.initiativeCategories ?? []).entries()) {
      add(statements, 'board_initiative_categories', {
        board_id: board.id,
        id: category.id,
        name: category.name,
        color: category.color,
        icon: value(isTypeIconKey(category.icon) ? category.icon : undefined),
        position,
      }, workspaceId)
    }
    for (const [position, tag] of (board.tags ?? []).entries()) {
      add(statements, 'board_tags', {
        board_id: board.id,
        id: tag.id,
        name: tag.name,
        color: tag.color,
        icon: value(isTypeIconKey(tag.icon) ? tag.icon : undefined),
        position,
      }, workspaceId)
    }
  })

  // A board's flows go in before its lanes: a lane names its flow, and a foreign key does not wait.
  for (const flow of workspace.flows ?? []) {
    add(statements, 'board_flows', {
      id: flow.id,
      board_id: flow.boardId,
      kind: flow.kind,
      name: flow.name,
      description: value(flow.description?.trim().slice(0, FLOW_DESCRIPTION_LIMIT)),
      color: value(isFlowColor(flow.color) ? flow.color : undefined),
      icon: value(isTypeIconKey(flow.icon) ? flow.icon : undefined),
      position: flow.order,
    }, workspaceId)
  }

  // The tree is built flat and wired afterwards, because a lane in the array can be a grandchild of
  // one that comes later — and a foreign key does not care about the order an array happened to use.
  for (const lane of workspace.lanes) {
    const extras = laneExtras(lane)
    add(statements, 'lanes', {
      id: lane.id,
      board_id: lane.boardId,
      parent_id: null,
      position: lane.order,
      name: lane.name,
      flow_id: lane.flowId,
      orientation: value(lane.orientation),
      stage: value(lane.stage),
      wip_limit: value(lane.wipLimit),
      description: value(lane.description),
      kind: value(lane.kind),
      exit_criteria: extras.exitCriteria,
    }, workspaceId)
  }
  for (const lane of workspace.lanes) {
    if (lane.parentId) {
      statements.push({
      sql: 'UPDATE lanes SET parent_id = ?1 WHERE id = ?2 AND workspace_id = ?3',
      params: [lane.parentId, lane.id, workspaceId],
    })
    }
  }

  for (const item of workspace.items) {
    addItem(statements, item, workspaceId)
    statements.push({ sql: 'INSERT INTO changes (item_id, rev, workspace_id) VALUES (?1, ?2, ?3)', params: [item.id, item.rev ?? 0, workspaceId] })
  }

  for (const placement of workspace.placements) {
    add(statements, 'placements', {
      id: placement.id,
      board_id: placement.boardId,
      item_id: placement.itemId,
      lane_id: placement.laneId,
      lane_entered_at: value(placement.laneEnteredAt),
      rank: value(placement.rank),
    }, workspaceId)
  }

  for (const edge of workspace.edges) {
    add(statements, 'edges', { id: edge.id, kind: edge.kind, from_id: edge.from, to_id: edge.to }, workspaceId)
  }

  for (const link of workspace.links) {
    add(statements, 'links', { id: link.id, from_id: link.from, to_id: link.to, reason: value(link.reason) }, workspaceId)
  }

  // An imported design is the first one this workspace has: the revision says so, and a client that
  // adopts it knows which design its next write is based on.
  statements.push({
    sql: 'INSERT INTO workspace_structure (workspace_id, rev) VALUES (?1, 1) ON CONFLICT (workspace_id) DO UPDATE SET rev = 1',
    params: [workspaceId],
  })

  // The words a workspace owns — its types, templates and objectives — go in through the same
  // writer the vocabulary route uses, so one document has one shape.
  addVocabulary(statements, workspace, workspaceId)

  add(statements, 'workspace', {
    id: WORKSPACE_ROW,
    board_id: workspace.boardId || null,
    saved_filters: json(workspace.savedFilters),
    collapsed_lanes: json(workspace.collapsedLanes),
  }, workspaceId)

  // The import and the record of it are one transaction: an import nobody can explain is not one.
  if (audit) statements.push(audit)
  await db.batch(statements)
}
