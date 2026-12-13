import { NONE_TYPE_ID, initiativeTypeId } from '../../src/domain/board.ts'
import { MAX_CRITERIA_CHECKS } from '../../src/domain/exitCriteria.ts'
import type { ChecklistEntry, CriterionCheck, InitiativeType, Item, ItemLogEntry, Placement, Stage } from '../../src/domain/types.ts'
import { convertToMarkdown, convertToText } from './html.ts'
import { count, flag, warn, type Report } from './report.ts'
import { editorRoundTrip } from './roundtrip.ts'
import type { Structure } from './structure.ts'
import type { KzCard, KzComment, KzExport } from './types.ts'

/**
 * Kanbanize cards as the Toolkit's items and placements: fields, Markdown descriptions, subtasks as a
 * checklist, ticked column criteria, a history synthesised from what the export knows, and the
 * archived or discarded state.
 *
 * The limits are the server's (`server/workspace/validate.ts`): whatever its parser would cut or drop
 * is already cut here, and the report says so, so `parseItem(item)` gives the item back unchanged.
 * Only ids and numbers go into the report, never a title or a text.
 */

export interface CardsResult {
  items: Item[]
  placements: Placement[]
  /** The full HTML of every description that had to be shortened, for the attachment `kz-desc-<card_id>`. */
  oversized: { cardId: number; html: string }[]
}

const LIMITS = { title: 300, description: 20_000, text: 2_000, checklist: 200, log: 2_000 } as const
const SHORTENED_TO = 19_900
const SHORTENED_NOTE = '… (gekürzt, Original als Anhang „beschreibung-original.html“)'
const DEFAULT_COLOR = '34a97b'
const NO_TITLE = '(ohne Titel)'

const PRIORITY: Record<number, Item['priority']> = { 1: 'urgent', 2: 'high', 4: 'low' } // 3 is the default: none
const STAGE_NOTE: Record<Stage, string> = { backlog: 'Backlog', notStarted: 'Not started', inProgress: 'In progress', done: 'Done' }

/** Epoch milliseconds of an ISO time, `undefined` when it is missing or not a time. */
function ms(iso: string | null | undefined): number | undefined {
  if (!iso) return undefined
  const at = Date.parse(iso)
  return Number.isFinite(at) ? at : undefined
}

/** The `YYYY-MM-DD` of a date or an ISO time, `undefined` when there is none. */
function day(value: string | null | undefined): string | undefined {
  return value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : undefined
}

/** The plain text of an HTML field; an image it has no name for is counted for the card (`bild_entfaellt`). */
function textOf(html: string, report: Report, cardId: number): string {
  const { text, droppedImages } = convertToText(html)
  if (droppedImages > 0) flag(report, 'bild_entfaellt', String(cardId))
  return text
}

/** `text` cut to `limit`; a cut is reported with the card id and the length it had. */
function clip(text: string, limit: number, report: Report, cardId: number): string {
  if (text.length <= limit) return text
  warn(report, 'text_gekuerzt', String(cardId), String(text.length))
  return text.slice(0, limit)
}

/** What the conversion of one card shares with its helpers. */
interface Context {
  exp: KzExport
  structure: Structure
  report: Report
  users: Set<string>
  /** The issue type id every initiative gets. */
  initiativeType: string | undefined
}

// ---- people and vocabulary -----------------------------------------------------------------------

/** The Toolkit id of a Kanbanize user, or `undefined` (and one warning per user) when the export does not list them. */
function userId(kzId: number | null, context: Context, missing: Set<number>): string | undefined {
  if (kzId === null) return undefined
  const id = `kz-user-${kzId}`
  if (context.users.has(id)) return id
  if (!missing.has(kzId)) {
    missing.add(kzId)
    warn(context.report, 'person_fehlt', String(kzId))
  }
  return undefined
}

/**
 * The initiative kinds of a board: its Kanbanize card types. `convertStructure` leaves the boards'
 * `initiativeTypes` empty, so they are added here, once per type and board (running this again adds
 * nothing). A type the export does not know gives no kind.
 */
function kindOf(card: KzCard, context: Context): string | undefined {
  if (card.typeId === null) return undefined
  const type = context.exp.cardTypes.find((t) => t.id === card.typeId)
  if (!type) {
    warn(context.report, 'art_fehlt', String(card.id), String(card.typeId))
    return undefined
  }
  const board = context.structure.boards.find((b) => b.id === `kz-board-${card.boardId}`)
  if (!board) return undefined
  const id = `kz-kind-${type.id}`
  if (!board.initiativeTypes?.some((k) => k.id === id)) {
    const kind: InitiativeType = { id, name: type.name, color: hex(type.color) }
    board.initiativeTypes = [...(board.initiativeTypes ?? []), kind]
  }
  return id
}

function hex(color: string): string {
  const bare = color.replace(/^#/, '')
  return /^[0-9a-f]{6}$/i.test(bare) ? `#${bare.toLowerCase()}` : '#64748b'
}

function typeOf(card: KzCard, initiative: boolean, context: Context): string {
  if (initiative && context.initiativeType) return context.initiativeType
  if (card.typeId === null) return NONE_TYPE_ID
  const id = `kz-type-${card.typeId}`
  if (context.structure.issueTypes.some((t) => t.id === id)) return id
  warn(context.report, 'kartentyp_fehlt', String(card.id), String(card.typeId))
  return NONE_TYPE_ID
}

function tagsOf(card: KzCard, context: Context): string[] {
  const known = new Set(context.structure.boards.find((b) => b.id === `kz-board-${card.boardId}`)?.tags?.map((t) => t.id))
  const wanted = [...card.tagIds.map((id) => `kz-tag-${card.boardId}-${id}`), ...card.stickers.map((s) => `kz-sticker-${card.boardId}-${s.stickerId}`)]
  const ids = [...new Set(wanted)].filter((id) => known.has(id))
  if (ids.length < new Set(wanted).size) warn(context.report, 'tag_fehlt', String(card.id))
  return ids
}

// ---- fields --------------------------------------------------------------------------------------

function titleOf(card: KzCard, report: Report): string {
  const title = card.title.trim()
  if (!title) return NO_TITLE
  return clip(title, LIMITS.title, report, card.id)
}

/** The Markdown of the description, shortened to the limit; the original HTML goes to `oversized`. */
function descriptionOf(card: KzCard, result: CardsResult, report: Report): string | undefined {
  const { markdown, stars, protectedLines, droppedNumbers, linksAsText, droppedImages } = convertToMarkdown(card.description)
  // Counted once per card, and the card named, so the report says where to look.
  const ref = String(card.id)
  if (stars > 0) flag(report, 'sterne_ersetzt', ref)
  if (protectedLines) flag(report, 'marker_geschuetzt', ref)
  if (droppedNumbers) flag(report, 'listennummer_entfaellt', ref)
  if (linksAsText) flag(report, 'link_als_text', ref)
  if (droppedImages) flag(report, 'bild_entfaellt', ref)
  let description = markdown
  if (markdown.length > LIMITS.description) {
    result.oversized.push({ cardId: card.id, html: card.description })
    warn(report, 'beschreibung_gekuerzt', String(card.id), String(markdown.length))
    description = markdown.slice(0, SHORTENED_TO).trimEnd() + SHORTENED_NOTE
  }
  // The editor rewrites a description it would not write back as it is, the first time a card is opened.
  if (description && editorRoundTrip(description) !== description) warn(report, 'beschreibung_nicht_stabil', String(card.id))
  return description || undefined
}

/** The plain fields: what is set and not the default. */
function fieldsOf(card: KzCard, initiative: boolean, context: Context, missing: Set<number>): Partial<Item> {
  const fields: Partial<Item> = {}
  const createdById = userId(card.reporterUserId, context, missing)
  if (createdById) fields.createdById = createdById
  if (initiative) {
    const kind = kindOf(card, context)
    if (kind) fields.initiativeTypeId = kind
  }
  const tagIds = tagsOf(card, context)
  if (tagIds.length > 0) fields.tagIds = tagIds
  const assignees = [...new Set([card.ownerUserId, ...card.coOwnerIds].map((id) => userId(id, context, missing)).filter((id): id is string => id !== undefined))]
  if (assignees.length > 0) fields.assignees = assignees
  const color = card.color.replace(/^#/, '').toLowerCase()
  if (/^[0-9a-f]{6}$/.test(color)) {
    if (color !== DEFAULT_COLOR) fields.color = color
  } else if (card.color !== '') warn(context.report, 'farbe_unbekannt', String(card.id))
  const priority = card.priority === null ? undefined : PRIORITY[card.priority]
  if (priority) fields.priority = priority
  else if (card.priority !== null && card.priority !== 3) warn(context.report, 'prioritaet_unbekannt', String(card.id), String(card.priority))
  const targetStartDate = day(card.plannedStartDate)
  if (targetStartDate) fields.targetStartDate = targetStartDate
  const targetEndDate = day(card.plannedEndDate)
  if (targetEndDate) fields.targetEndDate = targetEndDate
  const dueDate = day(card.deadline)
  if (dueDate) fields.dueDate = dueDate
  if (card.revision !== null) fields.rev = card.revision
  if (card.isBlocked) {
    fields.blocked = true
    if (card.blockComment) fields.blockedReason = clip(textOf(card.blockComment, context.report, card.id), LIMITS.text, context.report, card.id)
  }
  return fields
}

// ---- checklist and criteria ----------------------------------------------------------------------

function checklistOf(card: KzCard, context: Context, missing: Set<number>): ChecklistEntry[] {
  const ordered = [...card.subtasks].sort((a, b) => a.position - b.position || a.id - b.id)
  if (ordered.length > LIMITS.checklist) warn(context.report, 'checkliste_gekuerzt', String(card.id), String(ordered.length))
  return ordered.slice(0, LIMITS.checklist).map((task): ChecklistEntry => {
    const doneAt = ms(task.finishedAt)
    const entry: ChecklistEntry = { id: `kz-sub-${task.id}`, text: clip(textOf(task.description, context.report, card.id), LIMITS.text, context.report, card.id), done: doneAt !== undefined }
    const assigneeId = userId(task.ownerUserId, context, missing)
    if (assigneeId) entry.assigneeId = assigneeId
    const dueDate = day(task.deadline)
    if (dueDate) entry.dueDate = dueDate
    if (doneAt !== undefined) entry.doneAt = doneAt
    return entry
  })
}

/** The ticked exit criteria, under the id of the card's own Kanbanize lane (the lane the criteria were copied for). */
function criteriaChecksOf(card: KzCard, substituted: 'lane' | 'column' | undefined, report: Report): CriterionCheck[] {
  const seen = new Set<string>()
  const checks: CriterionCheck[] = []
  for (const tick of card.checkedCriteria) {
    const at = ms(tick.checkedAt)
    const criterionId = `kz-crit-${tick.itemId}-${card.laneId}`
    if (at === undefined) {
      warn(report, 'eintrag_ohne_zeit', String(card.id), 'Haken')
      continue
    }
    if (seen.has(criterionId)) continue
    seen.add(criterionId)
    // The criteria exist for the lanes of the structure only; a card put into another lane ticked one that is not there.
    if (substituted === 'lane') warn(report, 'kriterium_ohne_zelle', String(card.id), String(tick.itemId))
    const check: CriterionCheck = { criterionId, at }
    const note = clip(textOf(tick.comment, report, card.id), LIMITS.text, report, card.id)
    if (note) check.note = note
    checks.push(check)
  }
  if (checks.length > MAX_CRITERIA_CHECKS) warn(report, 'haken_gekuerzt', String(card.id), String(checks.length))
  return checks.slice(0, MAX_CRITERIA_CHECKS)
}

// ---- state ---------------------------------------------------------------------------------------

/** Whether the card has reached the end of its flow: in Done or Ready to Archive, or archived. */
function finished(card: KzCard): boolean {
  return card.state === 'archived' || (card.state === 'live' && (card.section === 4 || card.section === 5))
}

function stateOf(card: KzCard, report: Report): Partial<Item> {
  const state: Partial<Item> = {}
  if (card.state !== 'live') {
    const at = ms(card.state === 'archived' ? card.archivedAt : card.discardedAt)
    if (at === undefined) warn(report, 'archivzeit_fehlt', String(card.id))
    state.archived = true
    if (at !== undefined) state.archivedAt = at
    // Kanbanize says which it was; the Toolkit would otherwise guess from the column the card left.
    state.discarded = card.state === 'discarded'
  }
  const resolvedAt = finished(card) ? ms(card.times.lastEndTime) : undefined
  if (resolvedAt !== undefined) {
    state.resolvedAt = resolvedAt
    // The Toolkit files a live card away a week after this time, the first time the app is opened
    // (`AUTO_ARCHIVE_DAYS`, `runAutoArchive`), so the report names it, whatever the date is today.
    if (card.state === 'live') flag(report, 'fertig_laufend', String(card.id))
  }
  return state
}

// ---- history -------------------------------------------------------------------------------------

type Draft = Omit<ItemLogEntry, 'id'>

/**
 * What the export knows of the card's life, in time order: the creation, the first time it reached
 * each stage, the comments, and how it ended. Nothing in between is guessed: no source cell, no
 * stage it may have passed. A stage reached at the same time as the one before it (or never) is no
 * entry of its own.
 */
function historyOf(card: KzCard, boardId: string, createdById: string | undefined, initiative: boolean, context: Context, missing: Set<number>): ItemLogEntry[] {
  const drafts: Draft[] = []
  const createdAt = ms(card.times.createdAt)
  if (createdAt !== undefined) drafts.push({ at: createdAt, kind: 'created', ...(createdById ? { by: createdById } : {}) })

  const reached: [Stage, string | null, boolean][] = [
    ['notStarted', card.times.firstRequestTime, true],
    ['inProgress', card.times.firstStartTime, true],
    ['done', card.times.lastEndTime, finished(card)],
  ]
  const stages = reached.flatMap(([toStage, time, applies]) => {
    const at = applies ? ms(time) : undefined
    return at === undefined ? [] : [{ toStage, at }]
  })
  // Two stages at one moment (a card straight from Backlog to In Progress): the later one is where it went.
  // A stage at the moment of creation is kept too (a card made in progress), after `created`.
  for (const { toStage, at } of stages.filter((s, i) => !stages.slice(i + 1).some((later) => later.at === s.at))) {
    drafts.push({ at, kind: 'moved', note: `into ${STAGE_NOTE[toStage]}`, boardId, toStage })
  }

  if (initiative) {
    const column = context.exp.structures.get(card.boardId)?.columns.find((c) => c.id === card.columnId)
    const at = ms(card.times.inCurrentPositionSince) ?? createdAt
    if (column && at !== undefined) drafts.push({ at, kind: 'noted', note: clip(`Kanbanize column: ${column.name}`, LIMITS.text, context.report, card.id) })
  }

  for (const comment of context.exp.comments.get(card.id) ?? []) {
    const entry = commentEntry(card.id, comment, context, missing)
    if (entry) drafts.push(entry)
  }
  if ((context.exp.comments.get(card.id)?.length ?? 0) < card.commentCount) {
    warn(context.report, 'kommentare_fehlen', String(card.id), `${context.exp.comments.get(card.id)?.length ?? 0} von ${card.commentCount}`)
    count(context.report, 'kommentare_fehlen')
  }

  if (card.state === 'archived') {
    const at = ms(card.archivedAt)
    if (at !== undefined) drafts.push({ at, kind: 'archived' })
  } else if (card.state === 'discarded') {
    const at = ms(card.discardedAt)
    const note = card.discardComment ? clip(textOf(card.discardComment, context.report, card.id), LIMITS.text, context.report, card.id) : ''
    if (at !== undefined) drafts.push({ at, kind: 'discarded', ...(note ? { note } : {}) })
  }

  // A stable sort: entries of the same moment keep the order they were drafted in.
  const ordered = drafts.sort((a, b) => a.at - b.at)
  if (ordered.length > LIMITS.log) warn(context.report, 'verlauf_gekuerzt', String(card.id), String(ordered.length))
  return ordered.slice(0, LIMITS.log).map((draft, i) => ({ id: `kz-log-${card.id}-${i + 1}`, ...draft }))
}

function commentEntry(cardId: number, comment: KzComment, context: Context, missing: Set<number>): Draft | undefined {
  const at = ms(comment.createdAt)
  const text = textOf(comment.text, context.report, cardId)
  if (at === undefined || !text) {
    warn(context.report, 'eintrag_ohne_zeit', String(cardId), at === undefined ? 'Kommentar ohne Zeit' : 'Kommentar ohne Text')
    return undefined
  }
  const by = userId(comment.authorUserId, context, missing)
  return { at, kind: 'noted', note: clip(text, LIMITS.text, context.report, cardId), ...(by ? { by } : {}) }
}

// ---- entry point ---------------------------------------------------------------------------------

/**
 * Items and placements of every card of `exp` whose board and workflow `structure` carries. A card
 * of another board is left out and counted (`karten_ausserhalb`). A card whose lane or column is gone
 * is placed by `structure.cellFor` all the same, with the warning `platz_ersetzt`.
 *
 * The kinds of the initiatives are added to `structure.boards[].initiativeTypes` as a side effect.
 */
export function convertCards(exp: KzExport, structure: Structure, report: Report): CardsResult {
  const result: CardsResult = { items: [], placements: [], oversized: [] }
  const context: Context = {
    exp,
    structure,
    report,
    users: new Set(structure.users.map((u) => u.id)),
    initiativeType: initiativeTypeId(structure.issueTypes),
  }
  const missingUsers = new Set<number>()
  const boards = new Set(structure.boards.map((b) => b.id))

  for (const card of exp.cards) {
    const cell = structure.cellFor(card)
    if (!cell) {
      // Out of scope, or a converted board whose cell the structure cannot name: the second is a fault.
      if (boards.has(`kz-board-${card.boardId}`)) warn(report, 'karte_ohne_platz', String(card.id))
      else count(report, 'karten_ausserhalb')
      continue
    }
    if (cell.substituted) warn(report, 'platz_ersetzt', String(card.id), cell.substituted)

    const initiative = structure.isInitiativeFlow(card.workflowId)
    const created = ms(card.times.createdAt)
    if (created === undefined) warn(report, 'zeit_fehlt', String(card.id))
    const fields = fieldsOf(card, initiative, context, missingUsers)
    const description = descriptionOf(card, result, report)
    const checklist = checklistOf(card, context, missingUsers)
    const criteriaChecks = criteriaChecksOf(card, cell.substituted, report)
    const log = historyOf(card, cell.boardId, fields.createdById, initiative, context, missingUsers)

    result.items.push({
      id: `kz-card-${card.id}`,
      title: titleOf(card, report),
      ...(description ? { description } : {}),
      typeId: typeOf(card, initiative, context),
      ...fields,
      createdAt: created ?? 0,
      ...stateOf(card, report),
      ...(checklist.length > 0 ? { checklist } : {}),
      ...(criteriaChecks.length > 0 ? { criteriaChecks } : {}),
      ...(log.length > 0 ? { log } : {}),
    })
    result.placements.push({
      id: `kz-pl-${card.id}`,
      boardId: cell.boardId,
      itemId: `kz-card-${card.id}`,
      laneId: cell.laneId,
      ...(ms(card.times.inCurrentPositionSince) !== undefined ? { laneEnteredAt: ms(card.times.inCurrentPositionSince) } : {}),
    })
  }

  rank(result.placements, exp.cards)
  return result
}

/**
 * Ranks in each cell, ascending from 0: by the card's position in Kanbanize, then by id. Cards that
 * are no longer on the board (archived, discarded) have no position and come after the live ones, in
 * the order of their ids.
 */
function rank(placements: Placement[], cards: KzCard[]): void {
  const byId = new Map(cards.map((c) => [`kz-pl-${c.id}`, c]))
  const cells = new Map<string, Placement[]>()
  for (const placement of placements) cells.set(placement.laneId, [...(cells.get(placement.laneId) ?? []), placement])
  for (const members of cells.values()) {
    const key = (p: Placement) => byId.get(p.id)!
    members.sort((a, b) => (key(a).position ?? Number.MAX_SAFE_INTEGER) - (key(b).position ?? Number.MAX_SAFE_INTEGER) || key(a).id - key(b).id)
    members.forEach((p, i) => {
      p.rank = i
    })
  }
}
