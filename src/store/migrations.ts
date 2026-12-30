/**
 * The persisted-state migrations, apart from the store's actions.
 *
 * This is a history, not a feature: each block repairs one shape an older build wrote, in order,
 * idempotently. Keeping it in its own module makes a new migration a small local change instead of
 * an edit in the middle of the store.
 */

import { BUILT_IN_TEMPLATES } from '@/domain/seed'
import { NONE_TYPE, NONE_TYPE_ID, initiativeTypeId } from '@/domain/board'
import { defaultColumns, effectiveStage, isDiscoveryStage } from '@/domain/lanes'
import { createDiscoveryFlow } from '@/domain/flows'
import { withInitiatives } from '@/domain/template'
import { isBoardDetail } from '@/domain/boardDetail'
import { isBoardDensity, isCardGrouping, isCardSort } from '@/domain/boardView'
import { pruneFavourites, pruneVisits, type BoardVisit } from '@/domain/boardShortcuts'
import { ensureGeneralCategory, GENERAL_CATEGORY_ID } from '@/domain/boardOrganization'
import { uid as makeUid } from '@/lib/utils'
import type { Store } from '../store'
import type {
  Board,
  BoardBand,
  BoardCategory,
  BoardFlow,
  BoardLabel,
  BoardTemplate,
  BoardWorkflowLink,
  Edge,
  FlowKind,
  IssueType,
  Item,
  ItemLink,
  KeyResult,
  Lane,
  Objective,
  Period,
  Placement,
  Stage,
  TemplateFlow,
  User,
} from '@/domain/types'
import type { SavedFilter } from '@/domain/filters'

const uid = makeUid

/**
 * The current persisted workspace shape — every schema change bumps it with a migrate.
 *
 * 36 is the flow model: a lane names its flow (`flowId`) and the board's flows are a list of their
 * own. The block that upgrades an older state also covers the two-tree shape v24 introduced, so a
 * file from either era lands in one cards flow and one initiatives flow per board.
 *
 * 37 is the same for templates: a template describes a set of cards flows, so an older one gains a
 * flow named "Cards" and every lane names it.
 *
 * 38 is the objective's period: a period is a record with a window (`periods`), an objective names
 * one (`periodId`) instead of carrying a label, and the objective's `score` is gone.
 *
 * 39 is history read on demand: the same `Item.log`, now a cache of what this browser has read
 * rather than the whole log, merged by id. The migration puts what is stored in `(at, id)` order
 * with one copy per entry, which is the order a page read is merged into.
 *
 * 40 is the home's two shortcuts: the boards this browser keeps (`favouriteBoardIds`) and the ones
 * it opened lately (`recentBoards`). Old state has neither, and ids that are not boards are pruned.
 *
 * 41 is the watch list and the demo's inbox cursor. Old state watches nothing and has read nothing,
 * so both backfill to empty rather than to a guess.
 *
 * 42 is when each watch began. Old state has watches with no start; they take zero, which is the
 * same "show the history" answer a server watch written before the rule gets.
 *
 * 43 is the board detail dial. Old state has no choices, so every board opens on Full — the card
 * this build has always drawn.
 *
 * 44 is a template's initiative kinds, and its flow order: the initiatives flow is fixed at the top,
 * above every cards flow, so an older template is reordered and keeps its cells.
 *
 * 45 is workflow links: a coordination board links specific workflows (a board and flow pair)
 * rather than whole boards. Old board links become links to that board's initiatives flow.
 *
 * 46 is portfolios without workflow links: a portfolio reads only the initiatives mapped to its
 * objectives, never boards beneath it. Old portfolio links are dropped; programs keep theirs.
 *
 * 47 is saved views with their board reading choices. Old saved filters have no layout fields and
 * stay filter-only; old states have no per-board sort, grouping or density maps and default to
 * manual, none and comfortable.
 *
 * 48 removes an objective's lifecycle status: its timing is the period it belongs to, so the
 * status field and its old persisted value are dropped.
 *
 * 49 gives every Team and Program board its own discovery flow, turns delivery stages into
 * Committed / In progress / Done, and moves old uncommitted Backlog work into discovery.
 *
 * 50 renames initiative kinds to initiative categories: boards and templates carry
 * `initiativeCategories`, items carry `initiativeCategoryId`, and the old kind fields map onto them.
 *
 * 51 removes dependencies touching discovery options. Discovery is pre-commitment and keeps its
 * options organized by type and tags, so those links are dropped from old state.
 *
 * 52 adds workspace board categories and context labels and prunes unknown or duplicate references.
 *
 * 53 makes General a real built-in category that always exists: old workspaces get it first, boards
 * that were unfiled or pointed at a removed category move under General, and the old virtual
 * Uncategorized/Unfiled placeholder disappears.
 */
export const PERSIST_VERSION = 53
/**
 * The oldest shape this build can migrate. Below it there is no migration, only a guess — and a
 * guess is not what a person's workspace gets.
 */
export const MIN_MIGRATABLE_VERSION = 9

export function migrateState(persisted: unknown): Partial<Store> {
  const p = (persisted ?? {}) as Record<string, unknown>
  // v16: `Board.level` became `Board.band`, and `teamBoardIds` became the
  // depth-agnostic `linkedBoardIds`. v17: the band values were renamed to the
  // board-type vocabulary (team / program / portfolio). An old 'portfolio' level
  // (an aggregating board) becomes a *program*, while a v16 'strategic' band
  // becomes the new *portfolio*.
  if (Array.isArray(p.boards)) {
    p.boards = (p.boards as (Record<string, unknown> & { level?: string; teamBoardIds?: string[] })[]).map((b) => {
      const { level, teamBoardIds, ...rest } = b
      const existing = typeof rest.band === 'string' ? rest.band : undefined
      const raw = existing ?? (level === 'portfolio' || level === 'project' ? 'program' : 'team')
      const band: BoardBand =
        raw === 'coordination' || raw === 'program' ? 'program' : raw === 'strategic' || raw === 'portfolio' ? 'portfolio' : 'team'
      return { ...rest, band, ...(teamBoardIds ? { linkedBoardIds: teamBoardIds } : {}) }
    })
  }
  // v27: card types belong to the workspace, not to a board. Every board offers all of them,
  // so the per-board subset is gone — a board either has a type, which is to say everyone does,
  // or the type does not exist. Same for a template: it designs a flow, not a shortlist.
  const withoutCardTypeIds = (rows: unknown) =>
    (Array.isArray(rows) ? (rows as Record<string, unknown>[]) : []).map((row) => {
      const next = { ...row }
      delete next.cardTypeIds
      return next
    })
  if (Array.isArray(p.boards)) p.boards = withoutCardTypeIds(p.boards)
  if (Array.isArray(p.boardTemplates)) p.boardTemplates = withoutCardTypeIds(p.boardTemplates)
  // v9 → v10: item-to-item dependencies became first-class `links`; `edges`
  // now holds only hierarchy (decomposition) and objective (attribution).
  // v11: links no longer carry an approval status.
  if (!Array.isArray(p.links)) {
    type LegacyEdge = {
      id: string
      kind: 'decomposition' | 'dependency' | 'attribution'
      from: string
      to: string
      dep?: { status?: string; reason?: string }
    }
    const edges = Array.isArray(p.edges) ? (p.edges as LegacyEdge[]) : []
    p.links = edges
      .filter((e) => e.kind === 'dependency' && e.dep?.status !== 'rejected')
      .map((e) => ({ id: e.id, from: e.from, to: e.to, reason: e.dep?.reason }))
    p.edges = edges.filter((e) => e.kind !== 'dependency').map(({ id, kind, from, to }) => ({ id, kind, from, to }))
  } else {
    // Drop links that were rejected (they were never real dependencies) and
    // strip the now-removed status field.
    p.links = (p.links as { id: string; from: string; to: string; status?: string; reason?: string }[])
      .filter((l) => l.status !== 'rejected')
      .map((l) => ({ id: l.id, from: l.from, to: l.to, ...(l.reason ? { reason: l.reason } : {}) }))
  }
  // v12: OKR attribution is reserved for initiatives — cards map to initiatives
  // through the hierarchy. Drop any attribution edges pointing at a non-initiative.
  if (Array.isArray(p.edges) && Array.isArray(p.items) && Array.isArray(p.issueTypes)) {
    const initId = (p.issueTypes as { id: string; name: string }[]).find((t) => t.name === 'Initiative')?.id
    if (initId) {
      const typeOf = new Map((p.items as { id: string; typeId: string }[]).map((i) => [i.id, i.typeId]))
      p.edges = (p.edges as { kind: string; to: string }[]).filter((e) => e.kind !== 'attribution' || typeOf.get(e.to) === initId)
    }
  }
  // v13: a single targetDate became a target start / end pair. Old data keeps its
  // date as the end date.
  if (Array.isArray(p.items)) {
    p.items = (p.items as (Item & { targetDate?: string })[]).map((i) => {
      if (!('targetDate' in i)) return i
      const { targetDate, ...rest } = i
      return { ...rest, ...(targetDate ? { targetEndDate: targetDate } : {}) }
    })
  }
  // v14: a single assignee became a list of assignees.
  if (Array.isArray(p.items)) {
    p.items = (p.items as (Item & { assignee?: string })[]).map((i) => {
      if (!('assignee' in i)) return i
      const { assignee, ...rest } = i
      return { ...rest, ...(assignee ? { assignees: [assignee] } : {}) }
    })
  }
  // v15: assignees became user ids backed by a `users` directory. Build users from
  // the old name strings and map each item's assignees to the new ids.
  if (Array.isArray(p.items)) {
    const users: User[] = Array.isArray(p.users) ? (p.users as User[]) : []
    const byName = new Map(users.map((u) => [u.name.toLowerCase(), u.id]))
    const resolve = (value: string): string => {
      if (users.some((u) => u.id === value)) return value // already an id
      const key = value.trim().toLowerCase()
      const existing = byName.get(key)
      if (existing) return existing
      const id = `u-${key.replace(/[^a-z0-9]+/g, '-')}`
      users.push({ id, name: value.trim() })
      byName.set(key, id)
      return id
    }
    p.items = (p.items as (Item & { assignees?: string[] })[]).map((i) =>
      Array.isArray(i.assignees) ? { ...i, assignees: i.assignees.map(resolve) } : i,
    )
    p.users = users
  }
  // v18 used to drop attribution edges whose target was not a "strategic" initiative — one placed
  // on a portfolio board. The rule is now "any root initiative, wherever it sits", so that filter
  // is gone: an attribution to an initiative is valid wherever the initiative lives. The v12 rule
  // above still refuses attributions to cards, which is a fact about the model, not about a board.
  // v19: `Board.derived` (the "rollup board" flag) is gone — a parent's status already
  // rolls up from the work beneath it, with no per-board mode. Drop the stale flag.
  if (Array.isArray(p.boards)) {
    p.boards = (p.boards as (Board & { derived?: boolean })[]).map(({ derived: _derived, ...rest }) => rest)
  }
  // v20: boards gained `archived` / `archivedAt`. Both are optional, so nothing needs
  // backfilling — an absent flag simply means "not archived". Normalise instead: a board
  // that is not archived should carry neither key.
  if (Array.isArray(p.boards)) {
    p.boards = (p.boards as Board[]).map((b) => {
      if (b.archived) return b
      const { archived: _a, archivedAt: _at, ...rest } = b
      return rest
    })
  }
  // v21: board templates became a persisted collection. Older state simply has none.
  if (!Array.isArray(p.boardTemplates)) p.boardTemplates = []
  // v22: templates the product ships with. A built-in belongs to the app, not to a user's
  // data, so add any the stored state is missing — otherwise it would take a Reset to
  // appear for anyone who already had state.
  {
    const stored = p.boardTemplates as BoardTemplate[]
    const have = new Set(stored.map((t) => t.id))
    p.boardTemplates = [...stored, ...BUILT_IN_TEMPLATES.filter((t) => !have.has(t.id))]
  }
  // v23: and keep a built-in in step when its definition changes — the same ownership
  // rule, applied to updates rather than additions. Templates the user made are untouched.
  if (Array.isArray(p.boardTemplates)) {
    const builtIn = new Map(BUILT_IN_TEMPLATES.map((t) => [t.id, t]))
    p.boardTemplates = (p.boardTemplates as BoardTemplate[]).map((t) => builtIn.get(t.id) ?? t)
  }
  // v37: a template became a set of cards flows. A template stored before had one flat tree, so it
  // gets one flow named "Cards" and every lane names it; a template that already carries flows is
  // left alone, and a lane that is missing its flow joins the first one rather than becoming
  // unreachable. Idempotent, like the rest of this chain.
  if (Array.isArray(p.boardTemplates)) {
    p.boardTemplates = (p.boardTemplates as BoardTemplate[]).map((template) => {
      const flows: TemplateFlow[] =
        Array.isArray(template.flows) && template.flows.length > 0
          ? template.flows
          : [{ key: 'f0', kind: 'cards', name: 'Cards', order: 0 }]
      const first = flows[0].key
      return { ...template, flows, lanes: (template.lanes ?? []).map((lane) => (lane.flowKey ? lane : { ...lane, flowKey: first })) }
    })
  }
  // A template describes a team's flows or a program's initiatives. A portfolio's shape is its
  // objectives and the four typed columns, so a template stored for one is withdrawn rather than
  // offered as something that could not be applied.
  if (Array.isArray(p.boardTemplates)) {
    p.boardTemplates = (p.boardTemplates as BoardTemplate[]).filter((template) => template.band !== 'portfolio')
  }
  // Every template carries the initiatives flow now: both a team's board and a program's have one.
  // A template that already names one is untouched, so this is idempotent.
  if (Array.isArray(p.boardTemplates)) {
    p.boardTemplates = (p.boardTemplates as BoardTemplate[]).map((template) => withInitiatives(template))
  }
  // v24 → v36: a tree's identity used to be a two-value string on every lane, so a board had
  // exactly one tree per kind. A flow is now a record and a lane names it. This block gives every
  // board the flows its lanes imply — one cards flow named "Cards", one initiatives flow named
  // "Initiatives" — and, for state older than v24 where every lane was the one shared tree, adds
  // the initiatives tree those boards should always have had: the four typed sections, one cell
  // each, with every initiative's placement moved into the section its stage names. Idempotent:
  // a workspace that already carries flows is left exactly as it is.
  if (
    Array.isArray(p.lanes) &&
    (p.lanes as unknown[]).length > 0 &&
    (!Array.isArray(p.flows) || (p.flows as unknown[]).length === 0)
  ) {
    type LegacyLane = Lane & { workflow?: FlowKind }
    const stored = p.lanes as LegacyLane[]
    const flows: BoardFlow[] = []
    const flowIdOfBoardKind = new Map<string, string>()
    const flowOf = (boardId: string, kind: FlowKind): string => {
      const key = `${boardId}:${kind}`
      const known = flowIdOfBoardKind.get(key)
      if (known) return known
      const id = uid()
      flowIdOfBoardKind.set(key, id)
      flows.push({ id, boardId, kind, name: kind === 'cards' ? 'Cards' : 'Initiatives', order: 0 })
      return id
    }
    const lanes: Lane[] = stored.map((lane) => {
      const { workflow: legacy, ...rest } = lane
      return { ...rest, flowId: flowOf(lane.boardId, legacy ?? 'cards') }
    })

    // A board with no initiatives tree at all predates v24: give it the standard one.
    for (const board of (p.boards as Board[]) ?? []) {
      if (flowIdOfBoardKind.has(`${board.id}:initiatives`)) continue
      const flowId = flowOf(board.id, 'initiatives')
      const root: Lane = { id: uid(), boardId: board.id, parentId: null, order: 0, name: '', orientation: 'columns', flowId }
      lanes.push(root, ...defaultColumns(board.id, root.id, flowId, uid))
    }
    p.lanes = lanes
    p.flows = flows

    const initiativeType = initiativeTypeId((p.issueTypes as IssueType[]) ?? [])
    if (initiativeType && Array.isArray(p.placements)) {
      const kindOfFlow = new Map(flows.map((f) => [f.id, f.kind] as const))
      const byId = new Map(lanes.map((l) => [l.id, l]))
      const itemById = new Map(((p.items as Item[]) ?? []).map((i) => [i.id, i]))
      p.placements = (p.placements as Placement[]).map((pl) => {
        if (itemById.get(pl.itemId)?.typeId !== initiativeType) return pl
        const lane = byId.get(pl.laneId)
        if (!lane || kindOfFlow.get(lane.flowId) === 'initiatives') return pl
        const stage = effectiveStage(lanes, pl.laneId)
        const section = lanes.find(
          (l) => l.boardId === pl.boardId && kindOfFlow.get(l.flowId) === 'initiatives' && l.parentId !== null && l.stage === stage,
        )
        return section ? { ...pl, laneId: section.id } : pl
      })
    }
  }
  // v25: sub-tasks became a system type rather than a user choice — a decomposition child
  // is a Sub-task, and the panel no longer offers a type when adding one. Add it for
  // states that predate it, the way built-in templates arrive.
  if (Array.isArray(p.issueTypes) && !(p.issueTypes as IssueType[]).some((t) => t.name === 'Sub-task')) {
    p.issueTypes = [...(p.issueTypes as IssueType[]), { id: 't-subtask', name: 'Sub-task', color: '#94a3b8' }]
  }
  // The Feature Flow template offers Epic and Story, so the Epic type has to exist for
  // states that predate it.
  if (Array.isArray(p.issueTypes) && !(p.issueTypes as IssueType[]).some((t) => t.name === 'Epic')) {
    p.issueTypes = [...(p.issueTypes as IssueType[]), { id: 't-epic', name: 'Epic', color: '#8b5cf6' }]
  }
  // None is a built-in card type, always available. State from before it existed gains it here,
  // the way the built-in templates and the reserved types arrive.
  if (Array.isArray(p.issueTypes) && !(p.issueTypes as IssueType[]).some((t) => t.name === 'None')) {
    p.issueTypes = [...(p.issueTypes as IssueType[]), NONE_TYPE]
  }
  // v28: named filter sets became persisted data — the deliberate exception to filters
  // being view state. Older state simply has none.
  if (!Array.isArray(p.savedFilters)) p.savedFilters = []
  // v41: watching and the inbox. Older state watches nothing and has read nothing; both are
  // optional in the model, and a missing list is an empty one.
  if (!Array.isArray(p.watchedItemIds)) p.watchedItemIds = []
  else p.watchedItemIds = (p.watchedItemIds as unknown[]).filter((id): id is string => typeof id === 'string')
  // v43: how much of a card each board draws. Old state has no choice; every board opens Full.
  if (!p.boardDetail || typeof p.boardDetail !== 'object' || Array.isArray(p.boardDetail)) {
    p.boardDetail = {}
  } else {
    p.boardDetail = Object.fromEntries(
      Object.entries(p.boardDetail as Record<string, unknown>).filter(([, detail]) => isBoardDetail(detail)),
    )
  }
  // v47: the rest of a saved view's board reading. Missing maps mean the defaults.
  const cleanMap = <T>(value: unknown, valid: (entry: unknown) => entry is T): Record<string, T> =>
    (value && typeof value === 'object' && !Array.isArray(value)
      ? Object.fromEntries(Object.entries(value as Record<string, unknown>).filter(([, entry]) => valid(entry)))
      : {}) as Record<string, T>
  p.boardSort = cleanMap(p.boardSort, isCardSort)
  p.boardGrouping = cleanMap(p.boardGrouping, isCardGrouping)
  p.boardDensity = cleanMap(p.boardDensity, isBoardDensity)
  if (Array.isArray(p.savedFilters)) {
    p.savedFilters = (p.savedFilters as SavedFilter[]).map((saved) => {
      const next = { ...saved }
      if (!isBoardDetail(next.detail)) delete next.detail
      if (!isCardSort(next.sort)) delete next.sort
      if (!isCardGrouping(next.grouping)) delete next.grouping
      if (!isBoardDensity(next.density)) delete next.density
      if (next.filterDisplay !== 'dim' && next.filterDisplay !== 'hide') delete next.filterDisplay
      return next
    })
  }
  if (!p.watchStartedAt || typeof p.watchStartedAt !== 'object' || Array.isArray(p.watchStartedAt)) {
    // A watch written before this migration has no start. It takes now, which is the same one-time
    // choice the server's migration makes: the history that was already in the feed stops being
    // news, and the next change is.
    const started = Date.now()
    p.watchStartedAt = Object.fromEntries(
      ((p.watchedItemIds as string[] | undefined) ?? []).map((id) => [id, started]),
    )
  } else {
    p.watchStartedAt = Object.fromEntries(
      Object.entries(p.watchStartedAt as Record<string, unknown>).filter(
        ([, at]) => typeof at === 'number' && Number.isFinite(at),
      ),
    )
  }
  if (typeof p.inboxReadAt !== 'number' || !Number.isFinite(p.inboxReadAt)) p.inboxReadAt = 0
  // v31: an initiative serves one objective, not several — attribution is a choice, not a set.
  // State from before the rule keeps the first objective each initiative was mapped to; the rest
  // were choices the model no longer offers, and keeping them would make the map, the OKR view and
  // the panel disagree with the rule they now keep. (v12 dropped attributions that pointed at
  // non-initiatives for the same reason: an edge the model would refuse is not an edge.)
  if (Array.isArray(p.edges)) {
    const mapped = new Set<string>()
    p.edges = (p.edges as Edge[]).filter((e) => {
      if (e.kind !== 'attribution') return true
      if (mapped.has(e.to)) return false
      mapped.add(e.to)
      return true
    })
  }
  // v33: a key result is a statement, not a measurement — its `progress`, `target` and `current`
  // fields are gone, because a number entered by hand cannot be connected to the work. The title
  // stays: it is what the objective means, and the numbers in it are the ones a person wrote.
  if (Array.isArray(p.keyResults)) {
    p.keyResults = (p.keyResults as (KeyResult & { target?: string; current?: string; progress?: number })[]).map((k) => {
      const { target: _t, current: _c, progress: _p, ...rest } = k
      return rest
    })
  }
  // v35: an item records who created it. State written before the field has the answer in its own
  // log — the 'created' entry carries `by` whenever the person was known — so the field is filled
  // from there rather than left blank for ever. An item whose log says nothing stays without one:
  // a name invented for it would be a guess dressed as a fact.
  if (Array.isArray(p.items)) {
    p.items = (p.items as (Item & { createdById?: string })[]).map((i) => {
      if (i.createdById) return i
      const by = (i.log ?? []).find((entry) => entry.kind === 'created')?.by
      return by ? { ...i, createdById: by } : i
    })
  }
  // v34: the board stopped counting points — a card has no estimate, and progress is the number
  // of issues done over the number below. State written before that loses the field, so a number
  // the model no longer has cannot come back through a reload, an import or a backup.
  if (Array.isArray(p.items)) {
    p.items = (p.items as (Item & { size?: number })[]).map((i) => {
      if (!('size' in i)) return i
      const { size: _gone, ...rest } = i
      return rest
    })
  }
  // v29: a board carries its own description. Backfill with the empty string.
  if (Array.isArray(p.boards)) {
    p.boards = (p.boards as unknown[]).map((b) => {
      const board = b as Record<string, unknown>
      return typeof board.description === 'string' ? board : { ...board, description: '' }
    })
  }
  // v38: a period is a record with a window of its own, and an objective names one. The label an
  // objective used to carry ("FY26 Q4") becomes the first period of that name — with no dates,
  // because nobody has told us its window and a date invented here would be a commitment on the
  // wrong day. The objective's score goes with the change: completeness is read from the work
  // below, and a number typed at the end of a period was a second answer to the same question.
  type LegacyObjective = Omit<Objective, 'periodId'> & {
    periodId?: string
    period?: string
    score?: number
    status?: unknown
  }
  if (Array.isArray(p.objectives)) {
    const periods: Period[] = Array.isArray(p.periods) ? (p.periods as Period[]) : []
    const idOfName = (name: string): string => {
      const label = name.trim() || 'Unnamed period'
      const known = periods.find((period) => period.name.trim().toLowerCase() === label.toLowerCase())
      if (known) return known.id
      const id = uid()
      periods.push({ id, name: label })
      return id
    }
    const orderAt = new Map<string, number>()
    p.objectives = (p.objectives as LegacyObjective[]).map((objective) => {
      const { period, score: _score, status: _status, ...rest } = objective
      const periodId = objective.periodId ?? idOfName(period ?? '')
      // Ordering arrived after periods did: give every existing objective a place in its period,
      // in the order the list already read. A number that is already there is kept.
      const current = orderAt.get(periodId) ?? 0
      const order = typeof objective.order === 'number' ? objective.order : current
      orderAt.set(periodId, Math.max(current, order + 1))
      return {
        ...rest,
        periodId,
        order,
      }
    })
    p.periods = periods
  } else if (!Array.isArray(p.periods)) {
    p.periods = []
  }
  // v39: a card's history is now read in pages and merged by entry id, so the copy this browser
  // keeps is canonical: one entry per id, in `(at, id)` order. Older state was written whole and
  // could carry an order that a merge would not reproduce; normalising it here means a page read
  // and a stored log agree. Nothing is dropped that has a distinct id, and an item with no log is
  // left without one.
  if (Array.isArray(p.items)) {
    p.items = (p.items as Item[]).map((item) => {
      const log = item.log
      if (!log?.length) return item
      const byId = new Map(log.map((entry) => [entry.id, entry]))
      const canonical = [...byId.values()].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
      return { ...item, log: canonical }
    })
  }
  // v40: the home's two shortcuts are this browser's. State written before them simply has none;
  // an id that is not a board here (deleted, or a board from a workspace this browser no longer
  // holds) is dropped rather than kept for a render to filter. Idempotent, like the rest of this
  // chain, so it also runs over an imported or adopted workspace.
  const boardIds = new Set(
    Array.isArray(p.boards)
      ? (p.boards as { id?: unknown }[])
          .map((board) => board?.id)
          .filter((id): id is string => typeof id === 'string')
      : [],
  )
  p.favouriteBoardIds = pruneFavourites(
    Array.isArray(p.favouriteBoardIds) ? (p.favouriteBoardIds as string[]) : [],
    boardIds,
  )
  p.recentBoards = pruneVisits(
    Array.isArray(p.recentBoards) ? (p.recentBoards as BoardVisit[]) : [],
    boardIds,
  )
  // v45: a coordination board links specific workflows instead of whole boards. A board-level
  // link becomes a link to that source board's initiatives flow; its cards flows stay free to
  // link individually.
  if (Array.isArray(p.boards)) {
    const flows = Array.isArray(p.flows) ? (p.flows as BoardFlow[]) : []
    type LegacyBoard = Board & { linkedBoardIds?: string[] }
    p.boards = (p.boards as LegacyBoard[]).map((raw) => {
      const { linkedBoardIds, ...board } = raw
      const existing = Array.isArray(board.linkedWorkflows) ? board.linkedWorkflows : []
      if (!Array.isArray(linkedBoardIds) && !Array.isArray(board.linkedWorkflows)) return board
      const seen = new Set(existing.map((link) => `${link.boardId}:${link.flowId}`))
      const converted: BoardWorkflowLink[] = []
      for (const boardId of linkedBoardIds ?? []) {
        const flow = flows.find((candidate) => candidate.boardId === boardId && candidate.kind === 'initiatives')
        if (!flow) continue
        const key = `${boardId}:${flow.id}`
        if (seen.has(key)) continue
        seen.add(key)
        converted.push({ boardId, flowId: flow.id })
      }
      return { ...board, linkedWorkflows: [...existing, ...converted] }
    })
  }
  // v46: a portfolio board has no workflow links. Anything linked before this is dropped; the
  // board's initiatives are the ones mapped to its objectives, wherever they live.
  if (Array.isArray(p.boards)) {
    p.boards = (p.boards as Board[]).map((board) => {
      if (board.band !== 'portfolio' || board.linkedWorkflows === undefined) return board
      const { linkedWorkflows: _linkedWorkflows, ...rest } = board
      return rest
    })
  }
  // v48: an objective has no lifecycle status of its own; its period says when it is committed.
  // Drop the old field so a stale status cannot come back through a reload, import or backup.
  if (Array.isArray(p.objectives)) {
    p.objectives = (p.objectives as (Objective & { status?: unknown })[]).map((objective) => {
      if (!('status' in objective)) return objective
      const { status: _status, ...rest } = objective
      return rest
    })
  }
  // v49: each Team and Program board owns a discovery flow, delivery flows carry the three
  // delivery stages, and old uncommitted Backlog work moves into discovery.
  if (Array.isArray(p.boards) && Array.isArray(p.flows) && Array.isArray(p.lanes)) {
    const boards = p.boards as Board[]
    let flows = p.flows as BoardFlow[]
    let lanes = p.lanes as Lane[]
    const items = Array.isArray(p.items) ? (p.items as Item[]) : []
    const placements = Array.isArray(p.placements) ? (p.placements as Placement[]) : []
    const issueTypes = Array.isArray(p.issueTypes) ? (p.issueTypes as IssueType[]) : []
    const initiativeId = initiativeTypeId(issueTypes)
    const uidSeq = { n: 0 }
    const fresh = (): string => `${uid()}-d${uidSeq.n++}`
    const rootsByFlow = new Map<string, Lane>()
    for (const lane of lanes) if (lane.parentId === null) rootsByFlow.set(lane.flowId, lane)
    const additionFlows: BoardFlow[] = []
    const additionLanes: Lane[] = []
    // Ensure one discovery flow exists on each Team and Program board.
    for (const board of boards) {
      if (board.band === 'portfolio') continue
      if (flows.some((flow) => flow.boardId === board.id && flow.kind === 'discovery')) continue
      const made = createDiscoveryFlow(board.id, fresh)
      additionFlows.push(made.flow)
      additionLanes.push(...made.lanes)
    }
    flows = [...flows, ...additionFlows]
    lanes = [...lanes, ...additionLanes]
    for (const lane of lanes) if (lane.parentId === null) rootsByFlow.set(lane.flowId, lane)

    // Every old Backlog top-level column in a delivery flow leaves that flow. Its subtree goes
    // with it; any placement that lived there is moved to the board's discovery Ideas cell.
    const removedLanes = new Set<string>()
    for (const flow of flows) {
      if (flow.kind === 'discovery') continue
      const root = rootsByFlow.get(flow.id)
      if (!root) continue
      const tops = lanes.filter((lane) => lane.flowId === flow.id && lane.parentId === root.id)
      for (const top of tops) {
        if (top.stage !== 'backlog') continue
        const walk = (id: string) => {
          removedLanes.add(id)
          for (const child of lanes.filter((lane) => lane.parentId === id)) walk(child.id)
        }
        walk(top.id)
      }
    }
    const discoveryIdeas = new Map<string, string>()
    for (const flow of flows) {
      if (flow.kind !== 'discovery') continue
      const leaves = lanes
        .filter((lane) => lane.flowId === flow.id && lane.parentId !== null && effectiveStage(lanes, lane.id) === 'ideas' && !lanes.some((child) => child.parentId === lane.id))
        .sort((a, b) => a.order - b.order)
      if (leaves[0]) discoveryIdeas.set(flow.boardId, leaves[0].id)
    }
    // A portfolio has no discovery flow: its old backlog work lands in the first committed cell
    // of its own flow so nothing is lost.
    const fallbackCell = (flowId: string | undefined): string | undefined => {
      const flow = flows.find((entry) => entry.id === flowId)
      if (!flow) return undefined
      const leaves = lanes
        .filter((lane) => {
          if (lane.flowId !== flow.id || removedLanes.has(lane.id) || lanes.some((child) => child.parentId === lane.id)) return false
          const stage = effectiveStage(lanes, lane.id)
          return stage === 'committed' || stage === 'notStarted'
        })
        .sort((a, b) => a.order - b.order)
      return leaves[0]?.id
    }
    const movedPlacements = placements.map((placement) => {
      const lane = lanes.find((entry) => entry.id === placement.laneId)
      if (!lane || !removedLanes.has(lane.id)) return placement
      const target = placement.boardId ? discoveryIdeas.get(placement.boardId) : undefined
      const fallback = target ? undefined : fallbackCell(lane.flowId)
      const laneId = target ?? fallback
      return laneId ? { ...placement, laneId } : placement
    })
    const movedItemIds = new Set(
      movedPlacements.filter((placement, index) => placement.laneId !== placements[index]?.laneId).map((placement) => placement.itemId),
    )
    const migratedItems = items.map((item) => {
      const isMoved = movedItemIds.has(item.id)
      const legacyInitiative = isMoved && initiativeId && item.typeId === initiativeId
      if (!isMoved && !legacyInitiative) return item
      const log = [...(item.log ?? [])]
      let next: Item = item
      if (isMoved) {
        const placement = movedPlacements.find((entry) => entry.itemId === item.id)
        log.push({
          id: `${uid()}-migrated`,
          at: next.updatedAt ?? next.createdAt,
          kind: 'moved',
          note: 'Backlog → Discovery: Ideas',
          ...(placement ? { toLaneId: placement.laneId, boardId: placement.boardId } : {}),
          fromStage: 'backlog',
          toStage: 'ideas',
        })
        if (legacyInitiative) {
          log.push({
            id: `${uid()}-migrated-type`,
            at: next.updatedAt ?? next.createdAt,
            kind: 'edited',
            note: 'Converted from an initiative to a discovery option (was Initiative)',
          })
        }
        next = {
          ...next,
          ...(legacyInitiative ? { typeId: NONE_TYPE_ID } : {}),
          log,
          ...(placement ? { placement } : {}),
        } as Item
        // `placement` is not an item field; keep it out of the item object.
        const { placement: _p, ...clean } = next as Item & { placement?: Placement }
        next = clean
      }
      return next
    })
    // Normalise stage names and drop the removed backlog lanes.
    const normaliseStage = (stage: Stage | undefined): Stage | undefined => {
      if (stage === 'notStarted') return 'committed'
      if (stage === 'backlog') return 'committed'
      return stage
    }
    lanes = lanes
      .filter((lane) => !removedLanes.has(lane.id))
      .map((lane) => {
        const stage = normaliseStage(lane.stage)
        return stage === lane.stage ? lane : { ...lane, ...(stage ? { stage } : { stage: undefined }) }
      })
    const migratedLogItems = migratedItems.map((item) => {
      if (!item.log?.length) return item
      return {
        ...item,
        log: item.log.map((entry) => {
          const fromStage = entry.fromStage === 'notStarted' ? 'committed' : entry.fromStage === 'backlog' ? 'ideas' : entry.fromStage
          const toStage = entry.toStage === 'notStarted' ? 'committed' : entry.toStage === 'backlog' ? 'ideas' : entry.toStage
          return fromStage === entry.fromStage && toStage === entry.toStage
            ? entry
            : {
                ...entry,
                ...(fromStage ? { fromStage } : {}),
                ...(toStage ? { toStage } : {}),
              }
        }),
      }
    })
    p.flows = flows
    p.lanes = lanes
    p.placements = movedPlacements
    p.items = migratedLogItems
  }
  // v50: initiative kinds are renamed to initiative categories, keeping every board's list and
  // every item's chosen label.
  const renameKinds = (rows: unknown, from: string, to: string) =>
    (Array.isArray(rows) ? (rows as Record<string, unknown>[]) : []).map((row) => {
      const next = { ...row }
      if (next[from] !== undefined && next[to] === undefined) next[to] = next[from]
      delete next[from]
      return next
    })
  if (Array.isArray(p.boards)) p.boards = renameKinds(p.boards, 'initiativeTypes', 'initiativeCategories')
  if (Array.isArray(p.boardTemplates)) {
    p.boardTemplates = renameKinds(p.boardTemplates, 'initiativeTypes', 'initiativeCategories')
  }
  if (Array.isArray(p.items)) {
    p.items = renameKinds(p.items, 'initiativeTypeId', 'initiativeCategoryId')
  }
  if (p.planningKindId !== undefined && p.planningCategoryId === undefined) {
    p.planningCategoryId = p.planningKindId
  }
  delete p.planningKindId
  if (p.timelineFilters && typeof p.timelineFilters === 'object') {
    const filters = { ...(p.timelineFilters as Record<string, unknown>) }
    if (filters.kindId !== undefined && filters.categoryId == null) filters.categoryId = filters.kindId
    delete filters.kindId
    p.timelineFilters = filters
  }

  // v51: discovery options have no dependencies in either direction. Drop links that touch one,
  // including a delivery card that previously waited on an option or vice versa.
  if (Array.isArray(p.links) && Array.isArray(p.placements) && Array.isArray(p.lanes)) {
    const discovery = new Set(
      (p.placements as Placement[])
        .filter((placement) => isDiscoveryStage(effectiveStage(p.lanes as Lane[], placement.laneId)))
        .map((placement) => placement.itemId),
    )
    p.links = (p.links as ItemLink[]).filter((link) => !discovery.has(link.from) && !discovery.has(link.to))
  }

  // v52: workspace categories and context labels. Old workspaces start with neither; every board
  // reads Unfiled and unknown or duplicate references are pruned.
  const categories: BoardCategory[] = []
  const categoryIds = new Set<string>()
  for (const row of Array.isArray(p.boardCategories) ? (p.boardCategories as Record<string, unknown>[]) : []) {
    const id = typeof row.id === 'string' ? row.id.trim() : ''
    const name = typeof row.name === 'string' ? row.name.trim().slice(0, 80) : ''
    if (!id || id.length > 100 || !name || name.toLowerCase() === 'unfiled' || categoryIds.has(id)) continue
    categoryIds.add(id)
    categories.push({ id, name })
  }
  const labels: BoardLabel[] = []
  const labelIds = new Set<string>()
  for (const row of Array.isArray(p.boardLabels) ? (p.boardLabels as Record<string, unknown>[]) : []) {
    const id = typeof row.id === 'string' ? row.id.trim() : ''
    const name = typeof row.name === 'string' ? row.name.trim().slice(0, 60) : ''
    if (!id || id.length > 100 || !name || labelIds.has(id)) continue
    labelIds.add(id)
    labels.push({ id, name, color: typeof row.color === 'string' && row.color.trim() ? row.color.trim().slice(0, 30) : '#64748b' })
  }
  p.boardCategories = categories
  p.boardLabels = labels
  if (Array.isArray(p.boards)) {
    p.boards = (p.boards as Board[]).map((board) => {
      const next: Board = { ...board }
      if (next.boardCategoryId && !categoryIds.has(next.boardCategoryId)) delete next.boardCategoryId
      if (Array.isArray(next.labelIds)) {
        const kept = [...new Set(next.labelIds.filter((id) => typeof id === 'string' && labelIds.has(id)))]
        if (kept.length > 0) next.labelIds = kept
        else delete next.labelIds
      } else {
        delete next.labelIds
      }
      return next
    })
  }

  // v53: General is a real category that must exist and holds every board without another one.
  const withGeneral = ensureGeneralCategory(categories)
  const withGeneralIds = new Set(withGeneral.map((category) => category.id))
  p.boardCategories = withGeneral
  if (Array.isArray(p.boards)) {
    p.boards = (p.boards as Board[]).map((board) => {
      const next: Board = { ...board }
      if (!next.boardCategoryId || !withGeneralIds.has(next.boardCategoryId)) {
        next.boardCategoryId = GENERAL_CATEGORY_ID
      }
      return next
    })
  }

  // v49 templates: no Backlog root, Not Started becomes Committed; discovery flow is board
  // infrastructure and never stored in a template.
  if (Array.isArray(p.boardTemplates)) {
    p.boardTemplates = (p.boardTemplates as BoardTemplate[]).map((template) => {
      const flows = template.flows.filter((flow) => flow.kind !== 'discovery')
      const roots = template.lanes.filter((lane) => lane.parentKey === null)
      const removed = new Set<string>()
      for (const root of roots) {
        if (root.stage !== 'backlog') continue
        const walk = (key: string) => {
          removed.add(key)
          for (const child of template.lanes.filter((lane) => lane.parentKey === key)) walk(child.key)
        }
        walk(root.key)
      }
      const lanes = template.lanes
        .filter((lane) => !removed.has(lane.key))
        .map((lane) => ({
          ...lane,
          ...(lane.stage === 'notStarted' ? { stage: 'committed' as const } : {}),
          ...(lane.stage === 'backlog' ? { stage: undefined } : {}),
        }))
      const orderOf = new Map<string, number>()
      for (const flowKey of new Set(lanes.map((lane) => lane.flowKey))) {
        const top = lanes
          .filter((lane) => lane.flowKey === flowKey && lane.parentKey === null)
          .sort((a, b) => a.order - b.order)
        top.forEach((lane, index) => orderOf.set(lane.key, index))
      }
      return {
        ...template,
        flows,
        lanes: lanes.map((lane) =>
          lane.parentKey === null && orderOf.has(lane.key) ? { ...lane, order: orderOf.get(lane.key)! } : lane,
        ),
      }
    })
  }
  return p as Partial<Store>
}

/**
 * Persisted-state migration. The board model has been reshaped several times, so any
 * state older than v5 is reseeded with the current demo design.
 */
export function migratePersisted(persisted: unknown, version: number): Partial<Store> {
  // A workspace below the migration floor is never replaced by the demo: the boot check moves it
  // aside before the store is created, so reaching here is a bug — and the honest answer to a bug
  // is to refuse, not to seed over someone's work.
  if (version < MIN_MIGRATABLE_VERSION) {
    throw new Error(
      `Cannot migrate a workspace written at version ${version}; this build migrates ${MIN_MIGRATABLE_VERSION} and later.`,
    )
  }
  // v30 added meUserId (whose browser this is): optional, so an old file reads undefined
  // with nothing to backfill — migrateState passes it through untouched.
  return migrateState(persisted)
}

