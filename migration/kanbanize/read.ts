import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type {
  KzBoard,
  KzCard,
  KzCardState,
  KzCardType,
  KzChecklistItem,
  KzColumn,
  KzComment,
  KzExport,
  KzLane,
  KzLink,
  KzLinkType,
  KzManifestEntry,
  KzStructure,
  KzTag,
  KzUser,
  KzWorkflow,
  KzWorkflowType,
} from './types.ts'

type Raw = Record<string, unknown>

const LINK_TYPES: readonly string[] = ['child', 'parent', 'relative', 'predecessor', 'successor']

// ---- small readers over untyped JSON ---------------------------------------------------------
// Each says what it expected when the file is not shaped that way, so a broken export fails with a
// path rather than with `undefined is not a function` somewhere downstream.

function isRaw(value: unknown): value is Raw {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readJson(path: string): unknown {
  let text: string
  try {
    text = readFileSync(path, 'utf8')
  } catch (cause) {
    throw new Error(`Cannot read ${path}: ${cause instanceof Error ? cause.message : String(cause)}`)
  }
  try {
    return JSON.parse(text)
  } catch (cause) {
    throw new Error(`Cannot parse ${path}: ${cause instanceof Error ? cause.message : String(cause)}`)
  }
}

/** The export wraps most files in `{ "data": ... }`. */
function unwrap(value: unknown): unknown {
  return isRaw(value) && 'data' in value ? value.data : value
}

function rawList(value: unknown, where: string): Raw[] {
  if (!Array.isArray(value) || !value.every(isRaw)) throw new Error(`Expected a list of objects in ${where}`)
  return value
}

function rawObject(value: unknown, where: string): Raw {
  if (!isRaw(value)) throw new Error(`Expected an object in ${where}`)
  return value
}

function num(raw: Raw, key: string, where: string): number {
  const value = raw[key]
  if (typeof value !== 'number') throw new Error(`Expected a number for "${key}" in ${where}`)
  return value
}

function str(raw: Raw, key: string, where: string): string {
  const value = raw[key]
  if (typeof value !== 'string') throw new Error(`Expected a string for "${key}" in ${where}`)
  return value
}

const strOr = (raw: Raw, key: string, fallback: string): string => (typeof raw[key] === 'string' ? raw[key] : fallback)
const numOrNull = (raw: Raw, key: string): number | null => (typeof raw[key] === 'number' ? raw[key] : null)
const strOrNull = (raw: Raw, key: string): string | null => (typeof raw[key] === 'string' ? raw[key] : null)
/** A `0` in a parent or limit field means "none". */
const idOrNull = (raw: Raw, key: string): number | null => {
  const value = numOrNull(raw, key)
  return value ? value : null
}
const numList = (value: unknown): number[] => (Array.isArray(value) ? value.filter((v): v is number => typeof v === 'number') : [])
const objList = (value: unknown): Raw[] => (Array.isArray(value) ? value.filter(isRaw) : [])

/** Position in an order list; what the list does not name comes after everything it does. */
const rankIn = (order: number[], id: number): number => {
  const i = order.indexOf(id)
  return i < 0 ? Number.MAX_SAFE_INTEGER : i
}

/** `{ "<key>": [id, ...] }` with the order of the lists kept (`section_columns`, `child_columns`). */
function idLists(value: unknown, where: string): Record<number, number[]> {
  if (value === undefined) return {}
  const out: Record<number, number[]> = {}
  for (const [key, list] of Object.entries(rawObject(value, where))) {
    if (!Array.isArray(list) || !list.every((v) => typeof v === 'number')) throw new Error(`Expected a list of ids for "${key}" in ${where}`)
    out[Number(key)] = list
  }
  return out
}

/** `{ "<id>": {...} }` becomes a list that carries the id; ordered by id so the result is stable. */
function entries(value: unknown, where: string): Array<[number, Raw]> {
  if (value === undefined) return []
  const map = rawObject(value, where)
  return Object.entries(map)
    .map(([key, entry]): [number, Raw] => [Number(key), rawObject(entry, `${where}.${key}`)])
    .sort((a, b) => a[0] - b[0])
}

// ---- reference data ----------------------------------------------------------------------------

function readBoards(path: string): KzBoard[] {
  return rawList(unwrap(readJson(path)), path).map((b) => ({
    id: num(b, 'board_id', path),
    workspaceId: num(b, 'workspace_id', path),
    name: str(b, 'name', path),
    description: strOr(b, 'description', ''),
    isArchived: b.is_archived === 1,
  }))
}

function readUsers(path: string): KzUser[] {
  return rawList(unwrap(readJson(path)), path).map((u) => ({
    id: num(u, 'user_id', path),
    username: str(u, 'username', path),
    realName: strOr(u, 'realname', ''),
    avatar: strOrNull(u, 'avatar'),
  }))
}

function readCardTypes(path: string): KzCardType[] {
  return rawList(unwrap(readJson(path)), path).map((t) => ({
    id: num(t, 'type_id', path),
    name: str(t, 'name', path),
    description: strOr(t, 'description', ''),
    color: strOr(t, 'color', ''),
    isEnabled: t.is_enabled === 1,
  }))
}

function readTags(path: string): KzTag[] {
  return rawList(unwrap(readJson(path)), path).map((t) => ({
    id: num(t, 'tag_id', path),
    label: str(t, 'label', path),
    color: strOr(t, 'color', ''),
    isEnabled: t.is_enabled === 1,
  }))
}

function readStructure(path: string): KzStructure {
  const s = rawObject(unwrap(readJson(path)), path)
  const workflowOrder = numList(s.workflow_order)
  const workflowRank = (id: number) => rankIn(workflowOrder, id)
  const workflows: KzWorkflow[] = entries(s.workflows, `${path} workflows`)
    .map(([id, w]): KzWorkflow => {
      const where = `${path} workflow ${id}`
      const type = num(w, 'type', where)
      if (type !== 0 && type !== 1 && type !== 2) throw new Error(`Unknown workflow type ${type} in ${where}`)
      return {
        id,
        type: type as KzWorkflowType,
        position: numOrNull(w, 'position') ?? 0,
        isEnabled: w.is_enabled === 1,
        name: str(w, 'name', where),
        description: strOr(w, 'description', ''),
        topLaneIds: numList(w.top_lanes),
        bottomLaneIds: numList(w.bottom_lanes),
        topColumnIds: numList(w.top_columns),
        bottomColumnIds: numList(w.bottom_columns),
        sectionColumnIds: idLists(w.section_columns, `${where} section_columns`),
      }
    })
    .sort((a, b) => workflowRank(a.id) - workflowRank(b.id) || a.position - b.position || a.id - b.id)
  const byWorkflow = new Map(workflows.map((w) => [w.id, w]))
  const laneRank = (workflowId: number, id: number) => rankIn(byWorkflow.get(workflowId)?.topLaneIds ?? [], id)
  const lanes: KzLane[] = entries(s.lanes, `${path} lanes`).map(([id, l]) => ({
    id,
    workflowId: num(l, 'workflow_id', `${path} lane ${id}`),
    parentLaneId: idOrNull(l, 'parent_lane_id'),
    name: strOr(l, 'name', ''),
    description: strOr(l, 'description', ''),
    color: strOr(l, 'color', ''),
  }))
  lanes.sort(
    (a, b) =>
      workflowRank(a.workflowId) - workflowRank(b.workflowId) || laneRank(a.workflowId, a.id) - laneRank(b.workflowId, b.id) || a.id - b.id,
  )
  const columns: KzColumn[] = entries(s.columns, `${path} columns`).map(([id, c]) => ({
    id,
    workflowId: num(c, 'workflow_id', `${path} column ${id}`),
    section: num(c, 'section', `${path} column ${id}`),
    parentColumnId: idOrNull(c, 'parent_column_id'),
    name: strOr(c, 'name', ''),
    description: strOr(c, 'description', ''),
    color: strOr(c, 'color', ''),
    limit: idOrNull(c, 'limit'),
    cardsPerRow: numOrNull(c, 'cards_per_row') ?? 1,
    flowType: numOrNull(c, 'flow_type') ?? 1,
    checklistItemIds: numList(c.checklist_items),
  }))
  const columnRank = (c: KzColumn) => rankIn(byWorkflow.get(c.workflowId)?.sectionColumnIds[c.section] ?? [], c.id)
  columns.sort((a, b) => workflowRank(a.workflowId) - workflowRank(b.workflowId) || a.section - b.section || columnRank(a) - columnRank(b) || a.id - b.id)
  const checklistItems: KzChecklistItem[] = entries(s.column_checklist_items, `${path} column_checklist_items`).map(([id, item]) => ({
    id,
    columnId: num(item, 'column_id', `${path} checklist item ${id}`),
    text: strOr(item, 'text', ''),
    position: numOrNull(item, 'position') ?? 0,
  }))
  // `cell_limits` is { column id: { lane id: limit } }.
  const cellLimits = entries(s.cell_limits, `${path} cell_limits`).flatMap(([columnId, perLane]) =>
    Object.entries(perLane)
      .filter((pair): pair is [string, number] => typeof pair[1] === 'number')
      .map(([laneId, limit]) => ({ columnId, laneId: Number(laneId), limit })),
  )
  const mergedAreas = entries(s.merged_areas, `${path} merged_areas`).map(([id, m]) => ({
    id,
    primaryColumnId: num(m, 'primary_column_id', `${path} merged area ${id}`),
    limit: idOrNull(m, 'limit'),
    laneIds: numList(m.lane_ids),
    columnIds: numList(m.column_ids),
  }))
  return {
    boardId: num(s, 'board_id', path),
    name: strOr(s, 'name', ''),
    description: strOr(s, 'description', ''),
    isArchived: s.is_archived === 1,
    workflowOrder,
    workflows,
    lanes,
    columns,
    checklistItems,
    childColumnIds: idLists(s.child_columns, `${path} child_columns`),
    cellLimits,
    laneSectionLimitCount: isRaw(s.lane_section_limits) ? Object.keys(s.lane_section_limits).length : 0,
    mergedAreas,
    allowExceeding: s.allow_exceeding === 1,
  }
}

// ---- cards -------------------------------------------------------------------------------------

/** Files like `cards_archiviert_p1.json`, in page order (`p10` after `p2`). Missing ones are not an error. */
function pageFiles(dir: string, prefix: string): Array<{ path: string; page: number }> {
  if (!existsSync(dir)) return []
  const pattern = new RegExp(`^${prefix}_p(\\d+)\\.json$`)
  return readdirSync(dir)
    .map((name) => ({ name, page: pattern.exec(name)?.[1] }))
    .filter((f): f is { name: string; page: string } => f.page !== undefined)
    .map((f) => ({ path: join(dir, f.name), page: Number(f.page) }))
    .sort((a, b) => a.page - b.page)
}

/** `all_pages` of a page file; a missing `pagination` counts as one page. */
function allPages(page: Raw): number {
  const pagination = isRaw(page.pagination) ? page.pagination : {}
  return numOrNull(pagination, 'all_pages') ?? 1
}

/**
 * The cards of every page file of one kind, page by page with the file they are in. The files must be exactly the pages 1 to `all_pages`:
 * a page that is missing, or a file beyond the last page, fails with the name rather than leaving
 * cards out without a word.
 */
function readCardPages(dir: string, prefix: string): { path: string; cards: Raw[] }[] {
  const files = pageFiles(dir, prefix)
  const pages: { path: string; cards: Raw[] }[] = []
  let expected: number | undefined
  for (const { path, page: n } of files) {
    const page = rawObject(unwrap(readJson(path)), path)
    const all = allPages(page)
    if (expected !== undefined && all !== expected) throw new Error(`${path} says ${all} pages, the other ${prefix} files say ${expected}`)
    expected = all
    pages.push({ path, cards: rawList(page.data, `${path} data`) })
    if (n > all) throw new Error(`${path} is page ${n}, but the export has only ${all} pages of ${prefix}`)
  }
  if (expected !== undefined) {
    const found = new Set(files.map((f) => f.page))
    for (let page = 1; page <= expected; page++) {
      if (!found.has(page)) throw new Error(`Page ${page} of ${expected} is missing: ${join(dir, `${prefix}_p${page}.json`)}`)
    }
  }
  return pages
}

/**
 * The single card file is one card, bare or wrapped in `data`, or a one-element list of it. Whatever
 * a file holds beyond that is the file's own business: it overlays the list entry key by key, except
 * a `null` priority, which means "not set here" and leaves the list's value.
 */
function readSingleCard(path: string): Raw | undefined {
  if (!existsSync(path)) return undefined
  const value = unwrap(readJson(path))
  return rawObject(Array.isArray(value) ? value[0] : value, path)
}

function toLink(raw: Raw, where: string): KzLink {
  const type = raw.link_type
  if (typeof raw.card_id !== 'number') throw new Error(`Expected a number for "card_id" of a link in ${where}`)
  if (typeof type !== 'string' || !LINK_TYPES.includes(type)) throw new Error(`Unknown link_type ${JSON.stringify(type)} in ${where}`)
  return { cardId: raw.card_id, type: type as KzLinkType }
}

function toCard(merged: Raw, state: KzCardState, where: string): KzCard {
  const id = num(merged, 'card_id', where)
  const here = `${where} card ${id}`
  const shelved = state !== 'live'
  const block = isRaw(merged.block_reason) ? merged.block_reason : {}
  const details = isRaw(merged.initiative_details) ? merged.initiative_details : {}
  const reporter = isRaw(merged.reporter) ? merged.reporter : {}
  const blockComment = typeof block.comment === 'string' && block.comment !== '' ? block.comment : null
  return {
    id,
    customId: strOrNull(merged, 'custom_id'),
    boardId: num(merged, 'board_id', here),
    workflowId: num(merged, 'workflow_id', here),
    title: str(merged, 'title', here),
    description: strOr(merged, 'description', ''),
    state,
    columnId: num(merged, shelved ? 'last_column_id' : 'column_id', here),
    laneId: num(merged, shelved ? 'last_lane_id' : 'lane_id', here),
    section: shelved ? null : numOrNull(merged, 'section'),
    position: shelved ? null : numOrNull(merged, 'position'),
    ownerUserId: numOrNull(merged, 'owner_user_id'),
    coOwnerIds: numList(merged.co_owner_ids),
    reporterUserId: numOrNull(reporter, 'value'),
    typeId: numOrNull(merged, 'type_id'),
    color: strOr(merged, 'color', ''),
    priority: numOrNull(merged, 'priority'),
    deadline: strOrNull(merged, 'deadline'),
    isBlocked: merged.is_blocked === 1,
    blockComment: merged.is_blocked === 1 ? blockComment : null,
    tagIds: numList(merged.tag_ids),
    stickers: objList(merged.stickers).map((s) => ({ id: num(s, 'id', here), stickerId: num(s, 'sticker_id', here) })),
    subtasks: objList(merged.subtasks).map((t) => ({
      id: num(t, 'subtask_id', here),
      description: strOr(t, 'description', ''),
      ownerUserId: numOrNull(t, 'owner_user_id'),
      finishedAt: strOrNull(t, 'finished_at'),
      deadline: strOrNull(t, 'deadline'),
      createdAt: strOr(t, 'created_at', ''),
      position: numOrNull(t, 'position') ?? 0,
    })),
    linkedCards: objList(merged.linked_cards).map((l) => toLink(l, here)),
    checkedCriteria: objList(merged.checked_column_checklist_items).map((c) => ({
      itemId: num(c, 'item_id', here),
      comment: strOr(c, 'comment', ''),
      checkedAt: strOr(c, 'checked_at', ''),
    })),
    attachments: objList(merged.attachments).map((a) => ({
      id: num(a, 'id', here),
      fileName: strOr(a, 'file_name', ''),
      link: strOr(a, 'link', ''),
    })),
    plannedStartDate: strOrNull(details, 'planned_start_date'),
    plannedEndDate: strOrNull(details, 'planned_end_date'),
    times: {
      createdAt: strOr(merged, 'created_at', ''),
      lastModified: strOr(merged, 'last_modified', ''),
      inCurrentPositionSince: strOr(merged, 'in_current_position_since', ''),
      firstRequestTime: strOrNull(merged, 'first_request_time'),
      firstStartTime: strOrNull(merged, 'first_start_time'),
      firstEndTime: strOrNull(merged, 'first_end_time'),
      lastRequestTime: strOrNull(merged, 'last_request_time'),
      lastStartTime: strOrNull(merged, 'last_start_time'),
      lastEndTime: strOrNull(merged, 'last_end_time'),
    },
    archivedAt: strOrNull(merged, 'archived_at'),
    discardedAt: strOrNull(merged, 'discarded_at'),
    discardComment: strOrNull(merged, 'discard_comment'),
    revision: numOrNull(merged, 'revision'),
    commentCount: numOrNull(merged, 'comment_count') ?? 0,
  }
}

function overlay(base: Raw, single: Raw | undefined): Raw {
  if (!single) return base
  const merged: Raw = { ...base, ...single }
  if (single.priority === null || single.priority === undefined) merged.priority = base.priority
  return merged
}

// ---- comments ----------------------------------------------------------------------------------

function toComment(raw: Raw, where: string): KzComment {
  // The comment file names the author `value`, the card list's `last_comment` names it `user_id`.
  const author = isRaw(raw.author) ? raw.author : {}
  return {
    id: num(raw, 'comment_id', where),
    type: strOr(raw, 'type', ''),
    text: strOr(raw, 'text', ''),
    authorUserId: numOrNull(author, 'value') ?? numOrNull(author, 'user_id'),
    createdAt: strOr(raw, 'created_at', ''),
    lastModified: strOr(raw, 'last_modified', ''),
  }
}

function readComments(dir: string, cards: Raw[]): Map<number, KzComment[]> {
  const comments = new Map<number, KzComment[]>()
  for (const card of cards) {
    const id = card.card_id as number
    const path = join(dir, 'comments', `${id}.json`)
    if (existsSync(path)) {
      comments.set(id, rawList(unwrap(readJson(path)), path).map((c) => toComment(c, path)))
    } else if (isRaw(card.last_comment)) {
      comments.set(id, [toComment(card.last_comment, `last_comment of card ${id}`)])
    } else {
      comments.set(id, [])
    }
  }
  return comments
}

// ---- attachments -------------------------------------------------------------------------------

function readManifest(path: string): KzManifestEntry[] {
  if (!existsSync(path)) return []
  return rawList(readJson(path), path).map((e) => ({
    cardId: num(e, 'card_id', path),
    attachmentId: num(e, 'attachment_id', path),
    source: strOr(e, 'quelle', ''),
    fileName: strOr(e, 'dateiname', ''),
    path: strOrNull(e, 'pfad'),
    bytes: numOrNull(e, 'bytes'),
    sha256: strOrNull(e, 'sha256'),
    contentType: strOrNull(e, 'content_type'),
    error: strOrNull(e, 'fehler'),
  }))
}

// ---- entry point -------------------------------------------------------------------------------

/**
 * Reads a Kanbanize export folder (`rohdaten/` and `anhaenge/` below `dir`) into one unified value.
 * `cards_full.json` is the list of live cards; the single files `cards/<id>.json` are laid over every
 * card that has one (they carry tags, co-owners, links, stickers and ticked criteria). A file that is
 * missing or malformed fails with its path.
 */
export function readExport(dir: string): KzExport {
  const raw = join(dir, 'rohdaten')
  const boards = readBoards(join(raw, 'boards.json'))
  const users = readUsers(join(raw, 'users.json'))
  const cardTypes = readCardTypes(join(raw, 'cardTypes.json'))
  const tags = readTags(join(raw, 'tags.json'))

  const structures = new Map<number, KzStructure>()
  const structureDir = join(raw, 'boards')
  for (const name of existsSync(structureDir) ? readdirSync(structureDir).sort() : []) {
    if (!/^structure_\d+\.json$/.test(name)) continue
    const structure = readStructure(join(structureDir, name))
    structures.set(structure.boardId, structure)
  }

  const fullPath = join(raw, 'cards_full.json')
  const fullPage = rawObject(unwrap(readJson(fullPath)), fullPath)
  if (allPages(fullPage) > 1) {
    throw new Error(`${fullPath} has ${allPages(fullPage)} pages, but the live cards are in this one file only: the live cards are incomplete`)
  }
  const sources: Array<{ state: KzCardState; pages: { path: string; cards: Raw[] }[]; where: string }> = [
    { state: 'live', pages: [{ path: fullPath, cards: rawList(fullPage.data, `${fullPath} data`) }], where: fullPath },
    { state: 'archived', pages: readCardPages(raw, 'cards_archiviert'), where: 'cards_archiviert' },
    { state: 'discarded', pages: readCardPages(raw, 'cards_verworfen'), where: 'cards_verworfen' },
  ]

  const listEntries: Raw[] = []
  const cards: KzCard[] = []
  // A card is in one place of the export: live, archived or discarded, on one page. Found twice, the
  // export is not one moment's state, and which entry counts would be a guess.
  const seen = new Map<number, string>()
  for (const { state, pages, where } of sources) {
    for (const { path, cards: list } of pages) {
      for (const entry of list) {
        const single = readSingleCard(join(raw, 'cards', `${entry.card_id}.json`))
        const card = toCard(overlay(entry, single), state, where)
        const before = seen.get(card.id)
        if (before !== undefined) throw new Error(`Card ${card.id} is in the export twice: ${before} and ${path}`)
        seen.set(card.id, path)
        listEntries.push(entry)
        cards.push(card)
      }
    }
  }

  return {
    boards,
    structures,
    users,
    cardTypes,
    tags,
    cards,
    comments: readComments(raw, listEntries),
    attachments: readManifest(join(dir, 'anhaenge', 'manifest.json')),
  }
}
