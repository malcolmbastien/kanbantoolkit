import { useEffect, useMemo, useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { flowColor, flowLabel } from '@/domain/flows'
import {
  cardsFlowRecords,
  cardsFlowSummary,
  initiativesFlowSummary,
  programLinkedWorkflows,
  type BlockFact,
} from '@/domain/programFlow'
import { FLOW_WINDOWS, type FlowWindow } from '@/domain/flowWindow'
import {
  MIN_SAMPLE,
  windowStart,
  type SampleStats,
  type StageMove,
} from '@/domain/metrics'
import { SEED_TODAY } from '@/domain/seed'
import { flowIconKey } from '@/domain/typeIcons'
import { fetchMovements, type BoardBlockedEntry, type BoardMove } from '@/lib/history'
import { isDemoWorkspace } from '@/lib/demo'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import type { Item } from '@/domain/types'
import { FlowMark } from './FlowAppearance'
import { InfoTip } from './metrics/InfoTip'
import { days } from './metrics/format'

type RemoteHistory = { moves: BoardMove[]; blocked?: BoardBlockedEntry[]; truncated: boolean }

interface MergedHistory {
  ready: boolean
  moves: Map<string, StageMove[]>
  blocked: Map<string, BlockFact[]>
}

/**
 * The browser's local logs, plus the server's moves once they arrive.
 *
 * The workspace document carries cards, not their history, so an instance answers with the
 * workspace's moves and the two are merged by entry id. A static build has no server and answers
 * `undefined`; the local logs are then the whole history and `ready` becomes true once the ask
 * has settled.
 */
function buildHistory(items: Item[], remote: RemoteHistory | null | undefined): MergedHistory {
  const movesById = new Map<string, { itemId: string; id: string; at: number; move: StageMove }>()
  for (const item of items) {
    for (const entry of item.log ?? []) {
      if (entry.kind !== 'moved' || !entry.toStage) continue
      movesById.set(entry.id, {
        itemId: item.id,
        id: entry.id,
        at: entry.at,
        move: {
          at: entry.at,
          to: entry.toStage,
          ...(entry.fromStage ? { from: entry.fromStage } : {}),
          ...(entry.toLaneKind === 'queue' || entry.toLaneKind === 'active' ? { kind: entry.toLaneKind } : {}),
        },
      })
    }
  }
  for (const move of remote?.moves ?? []) {
    movesById.set(move.id, {
      itemId: move.itemId,
      id: move.id,
      at: move.at,
      move: {
        at: move.at,
        to: move.toStage,
        ...(move.fromStage ? { from: move.fromStage } : {}),
        ...(move.toLaneKind ? { kind: move.toLaneKind } : {}),
      },
    })
  }
  const movesByItem = new Map<string, { at: number; id: string; move: StageMove }[]>()
  for (const entry of movesById.values()) {
    const list = movesByItem.get(entry.itemId)
    if (list) list.push({ at: entry.at, id: entry.id, move: entry.move })
    else movesByItem.set(entry.itemId, [{ at: entry.at, id: entry.id, move: entry.move }])
  }
  const moves = new Map<string, StageMove[]>()
  for (const [itemId, entries] of movesByItem) {
    moves.set(
      itemId,
      entries
        .sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
        .map((entry) => entry.move),
    )
  }

  const blocksById = new Map<string, { itemId: string; fact: BlockFact }>()
  for (const item of items) {
    for (const entry of item.log ?? []) {
      if (entry.kind !== 'blocked' && entry.kind !== 'unblocked') continue
      blocksById.set(entry.id, { itemId: item.id, fact: { id: entry.id, at: entry.at, kind: entry.kind } })
    }
  }
  for (const entry of remote?.blocked ?? []) {
    blocksById.set(entry.id, {
      itemId: entry.itemId,
      fact: { id: entry.id, at: entry.at, kind: entry.kind },
    })
  }
  const blockedByItem = new Map<string, BlockFact[]>()
  for (const entry of blocksById.values()) {
    const list = blockedByItem.get(entry.itemId)
    if (list) list.push(entry.fact)
    else blockedByItem.set(entry.itemId, [entry.fact])
  }
  for (const list of blockedByItem.values()) list.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))

  return { ready: remote !== undefined, moves, blocked: blockedByItem }
}

function ProgramStat({
  label,
  value,
  note,
  tone,
  hint,
}: {
  label: string
  value: string | number
  note?: string
  tone?: 'emerald'
  hint?: string
}) {
  return (
    <div data-program-flow-stat={label} title={hint} className="min-w-0">
      <div className="text-micro uppercase tracking-wide text-slate-600">{label}</div>
      <div
        data-program-flow-stat-value
        className={cn(
          'text-title font-semibold tabular-nums',
          tone === 'emerald' ? 'text-emerald-700' : 'text-slate-800',
        )}
      >
        {value}
      </div>
      {note && <div className="text-micro leading-tight text-slate-600">{note}</div>}
    </div>
  )
}

function windowLabel(window: FlowWindow): string {
  return window === 'all' ? 'all history' : `last ${window} weeks`
}

function sampleNote(stats: SampleStats, unit: 'cards' | 'initiatives'): string {
  if (stats.n === 0) return `no delivered ${unit} in window`
  return `p85 ${days(stats.p85)} · ${stats.n} ${unit}${stats.n < MIN_SAMPLE ? ' · thin sample' : ''}`
}

/**
 * Flow for a Program board: one high-level reading per linked workflow.
 *
 * A program does not work cards itself; it coordinates workflows owned by the boards beneath it.
 * Its Flow is therefore a comparison, not a second copy of the team board's detailed charts:
 * cards workflows are read with the Flow header's five readings, and initiatives workflows with
 * the Planning view's delivery readings, each over the same shared window. Nothing is summed
 * across workflows.
 */
export function ProgramFlowView({ boardId }: { boardId: string }) {
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const flows = useStore((s) => s.flows)
  const issueTypes = useStore((s) => s.issueTypes)
  const flowWindow = useStore((s) => s.flowWindow)
  const setFlowWindow = useStore((s) => s.setFlowWindow)

  const [remoteMoves, setRemoteMoves] = useState<RemoteHistory | null | undefined>(undefined)
  useEffect(() => {
    let live = true
    setRemoteMoves(undefined)
    void fetchMovements().then((answer) => {
      if (live) setRemoteMoves(answer ?? null)
    })
    return () => {
      live = false
    }
  }, [boardId])

  const board = boards.find((candidate) => candidate.id === boardId)
  const graph = useMemo(
    () => ({ items, edges, links, placements, lanes }),
    [items, edges, links, placements, lanes],
  )
  const workflows = useMemo(
    () => programLinkedWorkflows(boards, flows, boardId),
    [boards, flows, boardId],
  )
  const history = useMemo(() => buildHistory(items, remoteMoves), [items, remoteMoves])
  const now = useMemo(
    () => (isDemoWorkspace({ boards, flows, lanes, items, placements }) ? SEED_TODAY : Date.now()),
    [boards, flows, lanes, items, placements],
  )
  const since = windowStart(flowWindow, now)

  const rows = useMemo(
    () =>
      workflows.map(({ board: source, flow }) => {
        const common = {
          key: `${source.id}:${flow.id}`,
          source,
          flow,
          color: flowColor(flow, source.band),
          icon: flowIconKey(flow),
        }
        if (flow.kind === 'cards') {
          const records = cardsFlowRecords(flow, graph, issueTypes, history.moves, history.blocked)
          return { ...common, kind: 'cards' as const, cards: cardsFlowSummary(records, now, since) }
        }
        const initiatives = initiativesFlowSummary(
          graph,
          source.id,
          issueTypes,
          history.ready ? history.moves : undefined,
          now,
          since,
        )
        return { ...common, kind: 'initiatives' as const, initiatives }
      }),
    [workflows, graph, issueTypes, history, now, since],
  )
  const cardRows = rows.filter((row) => row.kind === 'cards')
  const initiativeRows = rows.filter((row) => row.kind === 'initiatives')
  const windowText = windowLabel(flowWindow)

  const workflowHeader = (row: (typeof rows)[number]) => (
    <div className="flex min-w-0 items-center gap-2 border-b border-slate-100 px-4 py-2.5">
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-slate-200 bg-slate-50">
        <FlowMark color={row.color} icon={row.icon} size={16} />
      </span>
      <div className="min-w-0">
        <h3 className="truncate text-body font-semibold text-slate-900" title={`${row.source.name} · ${flowLabel(row.flow)}`}>
          {row.source.name} · {flowLabel(row.flow)}
        </h3>
      </div>
    </div>
  )

  return (
    <div
      data-flow-view
      data-program-flow-view
      className="flex h-full min-h-0 flex-col overflow-auto bg-ground p-4"
    >
      <div className="mx-auto w-full max-w-5xl">
        <div data-program-flow-top className="mb-3 rounded-lg border border-slate-300 bg-surface shadow-sm">
          <div className="px-4 pt-3 pb-3">
            <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1 text-micro font-bold uppercase tracking-wide text-slate-500">
                  <TrendingUp size={12} /> Flow
                </div>
                <div className="text-heading font-semibold text-slate-900">{board?.name ?? 'Program'}</div>
              </div>
              <InfoTip
                label="How linked workflow flow is measured"
                buttonText="Definitions"
                triggerData={{ 'data-program-flow-definitions': '' }}
                tipData={{ 'data-program-flow-glossary': '' }}
              >
                <p className="mb-2 text-slate-600">
                  Each linked workflow is read from its own board and work over the selected window.
                  Nothing is summed across workflows.
                </p>
                <dl className="space-y-2 text-slate-600">
                  <div>
                    <dt className="font-semibold text-slate-800">Cards workflows</dt>
                    <dd>
                      In flight, delivered in the window, lead time (committed → done), cycle time
                      (entering In Progress → done) and flow efficiency (unblocked Active share since
                      commitment).
                    </dd>
                  </div>
                  <div>
                    <dt className="font-semibold text-slate-800">Initiatives workflows</dt>
                    <dd>
                      Open committed initiatives, uncommitted Backlog, delivered in the window,
                      delivery time (first leaf leaves Backlog → last leaf Done) and the oldest open
                      initiative.
                    </dd>
                  </div>
                </dl>
              </InfoTip>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-slate-100 pt-2">
              <label className="flex items-center gap-1.5 text-meta text-slate-600">
                Window
                <select
                  aria-label="Range"
                  value={String(flowWindow)}
                  onChange={(event) =>
                    setFlowWindow(event.target.value === 'all' ? 'all' : (Number(event.target.value) as FlowWindow))
                  }
                  className="tap rounded-md border border-slate-200 bg-surface px-1.5 py-1 text-meta text-slate-700 outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  {FLOW_WINDOWS.map((weeks) => (
                    <option key={weeks} value={weeks}>
                      {weeks} weeks
                    </option>
                  ))}
                  <option value="all">All history</option>
                </select>
              </label>
              <span data-program-flow-count className="text-micro text-slate-500">
                {workflows.length} linked workflow{workflows.length === 1 ? '' : 's'}
              </span>
              {!history.ready && (
                <span data-program-flow-history className="text-micro text-slate-500">
                  Loading move history…
                </span>
              )}
            </div>
          </div>
        </div>

        {workflows.length === 0 ? (
          <div
            data-program-flow-empty
            className="rounded-lg border border-slate-300 bg-surface px-4 py-6 text-meta text-slate-600 shadow-sm"
          >
            No linked workflows yet. Link a team workflow or another coordination board’s initiatives flow
            from Edit layout.
          </div>
        ) : (
          <>
            {cardRows.length > 0 && (
              <section data-program-flow-section="cards" className="mb-4">
                <div className="mb-2">
                  <h2 className="text-heading font-semibold text-slate-800">Cards workflows</h2>
                  <p className="text-meta text-slate-600">
                    Delivery readings for each linked cards workflow, each from its own board.
                  </p>
                </div>
                <div className="grid gap-3">
                  {cardRows.map((row) => (
                    <article
                      key={row.key}
                      data-program-flow-workflow={row.flow.id}
                      data-program-flow-kind="cards"
                      data-program-flow-board={row.source.id}
                      className="rounded-lg border border-slate-300 bg-surface shadow-sm"
                    >
                      {workflowHeader(row)}
                      <div className="grid grid-cols-2 gap-x-6 gap-y-2 px-4 py-3 sm:grid-cols-5">
                        <ProgramStat
                          label="In flight"
                          value={row.cards.inFlight}
                          hint="Cards not delivered or filed away."
                        />
                        <ProgramStat
                          label="Delivered"
                          value={row.cards.delivered}
                          tone="emerald"
                          note={windowText}
                          hint="Cards delivered inside the selected window."
                        />
                        <ProgramStat
                          label="Lead time"
                          value={days(row.cards.lead.p50)}
                          note={sampleNote(row.cards.lead, 'cards')}
                          hint="Committed to done — the wait in Backlog is not counted."
                        />
                        <ProgramStat
                          label="Cycle time"
                          value={days(row.cards.cycle.p50)}
                          note={sampleNote(row.cards.cycle, 'cards')}
                          hint="First entering In Progress to done."
                        />
                        <ProgramStat
                          label="Flow efficiency"
                          value={
                            row.cards.flowEfficiency.median !== undefined
                              ? `${Math.round(row.cards.flowEfficiency.median * 100)}%`
                              : '—'
                          }
                          note={
                            row.cards.flowEfficiency.n === 0
                              ? 'no delivered cards in window'
                              : `${row.cards.flowEfficiency.n} cards${
                                  row.cards.flowEfficiency.n < MIN_SAMPLE ? ' · thin sample' : ''
                                }`
                          }
                          hint="Median unblocked Active share of time since commitment."
                        />
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}

            {initiativeRows.length > 0 && (
              <section data-program-flow-section="initiatives" className="mb-4">
                <div className="mb-2">
                  <h2 className="text-heading font-semibold text-slate-800">Initiatives workflows</h2>
                  <p className="text-meta text-slate-600">
                    Initiative delivery for each linked initiatives workflow, each from its own board.
                  </p>
                </div>
                <div className="grid gap-3">
                  {initiativeRows.map((row) => (
                    <article
                      key={row.key}
                      data-program-flow-workflow={row.flow.id}
                      data-program-flow-kind="initiatives"
                      data-program-flow-board={row.source.id}
                      className="rounded-lg border border-slate-300 bg-surface shadow-sm"
                    >
                      {workflowHeader(row)}
                      <div className="grid grid-cols-2 gap-x-6 gap-y-2 px-4 py-3 sm:grid-cols-5">
                        <ProgramStat
                          label="Open"
                          value={row.initiatives.open}
                          note="committed, not done"
                          hint="Live initiatives in Not Started or In Progress."
                        />
                        <ProgramStat
                          label="In Backlog"
                          value={row.initiatives.inBacklog}
                          note="uncommitted"
                          hint="Live initiatives whose work below stays in Backlog."
                        />
                        <ProgramStat
                          label="Delivered"
                          value={row.initiatives.delivered}
                          tone="emerald"
                          note={windowText}
                          hint="Initiatives completed inside the selected window; archived delivered ones included."
                        />
                        <ProgramStat
                          label="Delivery time"
                          value={days(row.initiatives.deliveryTime.p50)}
                          note={sampleNote(row.initiatives.deliveryTime, 'initiatives')}
                          hint="Commitment (first leaf leaves Backlog) to delivery (last leaf Done)."
                        />
                        <ProgramStat
                          label="Oldest open"
                          value={row.initiatives.oldestOpen ? days(row.initiatives.oldestOpen.days) : '—'}
                          note={row.initiatives.oldestOpen?.title}
                          hint={
                            row.initiatives.oldestOpen
                              ? `${row.initiatives.oldestOpen.title}, since created`
                              : 'No committed open initiative.'
                          }
                        />
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}
