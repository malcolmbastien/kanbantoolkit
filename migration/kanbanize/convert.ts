import { parseWorkspace } from '../../server/workspace/validate.ts'
import { readDesign } from '../../server/workspace/structure.ts'
import type { Workspace } from '../../server/workspace/types.ts'
import { NONE_TYPE } from '../../src/domain/board.ts'
import { MAX_CRITERIA_CHECKS, MAX_EXIT_CRITERIA } from '../../src/domain/exitCriteria.ts'
import type { Item } from '../../src/domain/types.ts'
import { convertCards, type CardsResult } from './cards.ts'
import { convertLinks } from './links.ts'
import { newReport, type Report } from './report.ts'
import { convertStructure } from './structure.ts'
import type { KzExport } from './types.ts'

/**
 * The whole conversion: the export in, a workspace the server imports without losing anything out.
 *
 * The pieces run in a fixed order (structure, cards, links). Then two guards decide whether the
 * result may be written at all:
 *
 * 1. Report codes that mean a list was cut or a card has no place (`FATAL`) stop the run. The earlier
 *    steps cut to the server's limits so that its parser gives the item back unchanged, and say so
 *    in the report; for this command a cut list is lost data, so it is an error.
 * 2. The lengths of every list are compared before and after `parseWorkspace` and `readDesign`, so a
 *    cut nobody anticipated is caught as well.
 *
 * Only ids, codes and numbers appear in an error message or the report, never a title or a text.
 */

/** The default scope: the boards the plan converts. */
export const DEFAULT_BOARDS = [20, 23, 24, 25, 26]

/**
 * Report codes that are a loss of data here, with the limit each one names. The warnings
 * `text_gekuerzt`, `beschreibung_gekuerzt` and `kriterium_gekuerzt` are not in this list: a shortened
 * text stays a warning, and the full description is kept in `oversized`.
 */
export const FATAL: Record<string, string> = {
  checkliste_gekuerzt: 'limit 200 checklist entries',
  verlauf_gekuerzt: 'limit 2000 history entries',
  haken_gekuerzt: `limit ${MAX_CRITERIA_CHECKS} ticked criteria`,
  kriterien_ueber_grenze: `limit ${MAX_EXIT_CRITERIA} exit criteria`,
  zellen_ueber_grenze: 'limit 2000 cells',
  verwandt_ausgelassen: 'limit 200 related cards',
  karte_ohne_platz: 'the card has no cell',
}

/** The ceilings of `parseWorkspace`, to name in a message. */
const LIST_LIMITS: Record<string, number> = {
  users: 2_000,
  issueTypes: 500,
  items: 5_000,
  edges: 20_000,
  links: 20_000,
  boards: 200,
  flows: 1_000,
  lanes: 2_000,
  placements: 20_000,
}

/** The lists of one item the server cuts, with their ceilings. */
const ITEM_LISTS = [
  ['checklist', 200],
  ['log', 2_000],
  ['relatedIds', 200],
  ['criteriaChecks', MAX_CRITERIA_CHECKS],
  ['tagIds', 200],
  ['assignees', 200],
] as const

export interface Converted {
  workspace: Workspace
  report: Report
  oversized: CardsResult['oversized']
}

const cardRef = (itemId: string) => itemId.replace(/^kz-card-/, '')

/** The fatal report codes, as one sentence per code with the first thing it is about. */
function fatalMessage(report: Report): string | undefined {
  const found = report.warnings.filter((w) => w.code in FATAL)
  if (found.length === 0) return undefined
  const first = found[0]!
  const detail = first.detail === undefined ? '' : ` (${first.detail})`
  const more = found.length > 1 ? `, and ${found.length - 1} more` : ''
  return `${first.code}: ${first.ref}${detail}, ${FATAL[first.code]}${more}`
}

/** Compares the workspace before and after the server's parsers; throws on the first list that is shorter or the first item, placement, edge or link that is not the same. */
export function assertNothingCut(workspace: Workspace): void {
  const sent = JSON.parse(JSON.stringify(workspace)) as Workspace
  const parsed = parseWorkspace(sent)
  if (!parsed) throw new Error('The server would refuse the workspace (parseWorkspace)')
  const design = readDesign(parsed)
  if (!design) throw new Error('The server would refuse the board design (readDesign)')

  const lists = ['users', 'issueTypes', 'items', 'edges', 'links', 'boards', 'flows', 'lanes', 'placements'] as const
  for (const name of lists) {
    const before = workspace[name].length
    const after = parsed[name].length
    if (after < before) throw new Error(`The server would keep ${after} of ${before} ${name} (limit ${LIST_LIMITS[name]})`)
  }
  for (const name of ['boards', 'flows', 'lanes', 'placements'] as const) {
    const before = workspace[name].length
    const after = design[name].length
    if (after < before) throw new Error(`The board design would keep ${after} of ${before} ${name} (limit ${LIST_LIMITS[name]})`)
  }

  const kept = new Map<string, Item>(parsed.items.map((item) => [item.id, item]))
  for (const item of workspace.items) {
    const after = kept.get(item.id)
    if (!after) throw new Error(`Card ${cardRef(item.id)} would be refused by the server`)
    for (const [field, limit] of ITEM_LISTS) {
      const before = (item[field] ?? []).length
      const now = (after[field] ?? []).length
      if (now < before) throw new Error(`Card ${cardRef(item.id)}: the server would keep ${now} of ${before} ${field} (limit ${limit})`)
    }
  }
  // Content: what the parser returns must be what was sent. Only ids and field names go in the message.
  // The order of keys is not content: the parser builds its objects in its own order.
  const sorted = (_key: string, value: unknown) =>
    value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)))
      : value
  const same = (a: unknown, b: unknown) => JSON.stringify(a, sorted) === JSON.stringify(b, sorted)
  const differing = (before: object, after: object): string | undefined => {
    const a = before as Record<string, unknown>
    const b = after as Record<string, unknown>
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].sort().find((key) => !same(a[key], b[key]))
  }
  for (const item of sent.items) {
    const field = differing(item, kept.get(item.id)!)
    if (field) throw new Error(`Card ${cardRef(item.id)}: the server would change the field ${field}`)
  }
  for (const name of ['placements', 'edges', 'links'] as const) {
    const after = new Map<string, object>(parsed[name].map((row) => [row.id, row]))
    for (const row of sent[name]) {
      const field = differing(row, after.get(row.id)!)
      if (field) throw new Error(`${name} ${row.id}: the server would change the field ${field}`)
    }
  }
}

/** Every card has a place, and every board has exactly one initiatives flow. */
export function assertComplete(workspace: Workspace): void {
  const placed = new Set(workspace.placements.map((p) => p.itemId))
  for (const item of workspace.items) {
    if (!placed.has(item.id)) throw new Error(`Card ${cardRef(item.id)} has no place`)
  }
  const items = new Set(workspace.items.map((i) => i.id))
  for (const placement of workspace.placements) {
    if (!items.has(placement.itemId)) throw new Error(`Placement ${placement.id} names a card that is not in the workspace`)
  }
  for (const board of workspace.boards) {
    const initiatives = workspace.flows.filter((f) => f.boardId === board.id && f.kind === 'initiatives').length
    if (initiatives !== 1) throw new Error(`Board ${board.id} has ${initiatives} initiatives flows, not one`)
  }
}

/** Converts the boards `options.boards` of the export. Throws, naming ids and limits only, when anything would be lost. */
export function convert(exp: KzExport, options: { boards: number[] }): Converted {
  const boards = [...new Set(options.boards)]
  if (boards.length === 0) throw new Error('No board to convert')
  for (const id of boards) {
    if (!exp.structures.has(id)) throw new Error(`Board ${id} is not in the export`)
  }

  const report = newReport()
  const structure = convertStructure(exp, boards, report)
  // The kinds of the initiatives are added to the boards here, so the boards are read after this.
  const cards = convertCards(exp, structure, report)
  const linked = convertLinks(exp, structure, cards, report)

  const fatal = fatalMessage(report)
  if (fatal) throw new Error(fatal)

  // Cards without a Kanbanize type carry the Toolkit's own "no type", which the server's vocabulary requires.
  const issueTypes = structure.issueTypes.some((t) => t.id === NONE_TYPE.id) ? structure.issueTypes : [NONE_TYPE, ...structure.issueTypes]
  const workspace: Workspace = {
    users: structure.users,
    issueTypes,
    items: linked.items,
    edges: linked.edges,
    links: linked.links,
    objectives: [],
    periods: [],
    keyResults: [],
    boardTemplates: [],
    savedFilters: [],
    collapsedLanes: {},
    boardId: structure.boards[0]!.id,
    boards: structure.boards,
    flows: structure.flows,
    lanes: structure.lanes,
    placements: linked.placements,
  }
  assertComplete(workspace)
  assertNothingCut(workspace)
  return { workspace, report, oversized: cards.oversized }
}

// ---- the report ----------------------------------------------------------------------------------

export interface BoardNumbers {
  karten: { laufend: number; archiviert: number; verworfen: number; gesamt: number }
  ablaeufe: number
  zellen: number
  checklistenpunkte: number
  kriterien: number
  haken: number
  kanten: number
  abhaengigkeiten: number
  verwandtePaare: number
}

/** The content of `bericht.json`: numbers and ids, no titles. */
export interface Bericht {
  boards: Record<string, BoardNumbers>
  gesamt: BoardNumbers & { personen: number; kartentypen: number }
  zaehler: Record<string, number>
  warnungen: Report['warnings']
  /** Card ids whose description was shortened; the full HTML is in `ueberlang/<card_id>.html`. */
  ueberlang: number[]
}

const emptyNumbers = (): BoardNumbers => ({
  karten: { laufend: 0, archiviert: 0, verworfen: 0, gesamt: 0 },
  ablaeufe: 0,
  zellen: 0,
  checklistenpunkte: 0,
  kriterien: 0,
  haken: 0,
  kanten: 0,
  abhaengigkeiten: 0,
  verwandtePaare: 0,
})

/** The numbers of the assembled workspace, per board and in total, plus the counters and warnings of the report. */
export function buildBericht(converted: Converted): Bericht {
  const { workspace, report, oversized } = converted
  const per = new Map(workspace.boards.map((b) => [b.id, emptyNumbers()]))
  const boardOfItem = new Map(workspace.placements.map((p) => [p.itemId, p.boardId]))
  const numbers = (boardId: string | undefined) => (boardId === undefined ? undefined : per.get(boardId))

  for (const flow of workspace.flows) numbers(flow.boardId)!.ablaeufe++
  const parents = new Set(workspace.lanes.map((l) => l.parentId))
  for (const lane of workspace.lanes) {
    const n = numbers(lane.boardId)!
    if (!parents.has(lane.id)) n.zellen++
    n.kriterien += lane.exitCriteria?.length ?? 0
  }
  for (const item of workspace.items) {
    const n = numbers(boardOfItem.get(item.id))!
    const state = item.discarded ? 'verworfen' : item.archived ? 'archiviert' : 'laufend'
    n.karten[state]++
    n.karten.gesamt++
    n.checklistenpunkte += item.checklist?.length ?? 0
    n.haken += item.criteriaChecks?.length ?? 0
    // A pair is counted once, on the board of the card with the smaller number.
    n.verwandtePaare += (item.relatedIds ?? []).filter((other) => Number(cardRef(other)) > Number(cardRef(item.id))).length
  }
  for (const edge of workspace.edges) numbers(boardOfItem.get(edge.from))!.kanten++
  for (const link of workspace.links) numbers(boardOfItem.get(link.from))!.abhaengigkeiten++

  const total = emptyNumbers()
  for (const n of per.values()) {
    for (const key of Object.keys(n.karten) as (keyof BoardNumbers['karten'])[]) total.karten[key] += n.karten[key]
    for (const key of ['ablaeufe', 'zellen', 'checklistenpunkte', 'kriterien', 'haken', 'kanten', 'abhaengigkeiten', 'verwandtePaare'] as const) total[key] += n[key]
  }

  return {
    boards: Object.fromEntries(per),
    gesamt: { ...total, personen: workspace.users.length, kartentypen: workspace.issueTypes.length },
    zaehler: report.counts,
    warnungen: report.warnings,
    ueberlang: oversized.map((o) => o.cardId).sort((a, b) => a - b),
  }
}

/** A short summary for the terminal: numbers per board and the number of warnings per code. */
export function summaryLines(bericht: Bericht): string[] {
  const lines: string[] = []
  for (const [id, n] of Object.entries(bericht.boards)) {
    lines.push(
      `${id}: ${n.karten.gesamt} Karten (${n.karten.laufend} laufend, ${n.karten.archiviert} archiviert, ${n.karten.verworfen} verworfen), ` +
        `${n.ablaeufe} Abläufe, ${n.zellen} Zellen, ${n.checklistenpunkte} Checklistenpunkte, ${n.kriterien} Kriterien, ${n.haken} Haken, ` +
        `${n.kanten} Kanten, ${n.abhaengigkeiten} Abhängigkeiten, ${n.verwandtePaare} verwandte Paare`,
    )
  }
  const byCode = new Map<string, number>()
  for (const w of bericht.warnungen) byCode.set(w.code, (byCode.get(w.code) ?? 0) + 1)
  if (byCode.size === 0) lines.push('Warnungen: keine')
  else {
    lines.push(`Warnungen: ${bericht.warnungen.length}`)
    for (const [code, n] of [...byCode].sort(([a], [b]) => a.localeCompare(b))) lines.push(`  ${code}: ${n}`)
  }
  if (bericht.ueberlang.length > 0) lines.push(`Überlange Beschreibungen: ${bericht.ueberlang.length}`)
  return lines
}

/**
 * One line for an error, free of the export's content: a JSON parse error of the runtime can quote
 * the text around the fault, so only the file it is about is kept.
 */
export function describeError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error)
  const parse = /^(Cannot parse [^\n]*?\.json)(?::|$)/.exec(message)
  return (parse ? parse[1]! : message).replace(/\s+/g, ' ').trim()
}
