import { discoveryFlow, initiativesFlow, cardsFlows } from '@/domain/flows'
import { childrenOf, effectiveStage, leafLanes, placementsInOrder, rootLane, subtreeIds } from '@/domain/lanes'
import { STAGE_LABELS } from '@/domain/lanes'
import { useStore } from '@/store'
import type { BoardFlow, Item, Lane, Placement } from '@/domain/types'

/** A read-only strip of one flow's typed columns and their items. */
function FlowStrip({ title, flow, lanes, items, placements, onOpen }: {
  title: string
  flow: BoardFlow
  lanes: Lane[]
  items: Item[]
  placements: Placement[]
  onOpen: (itemId: string) => void
}) {
  const root = rootLane(lanes, flow.id)
  if (!root) return null
  const columns = childrenOf(lanes, root.id)
  const byId = new Map(items.map((item) => [item.id, item]))
  return (
    <section data-end-to-end-flow={flow.id} aria-label={title} className="min-w-0">
      <h2 className="px-1 pb-1 text-meta font-semibold uppercase tracking-wide text-slate-600">{title}</h2>
      <div className="flex min-w-fit gap-2">
        {columns.map((column) => {
          const ids = new Set(subtreeIds(lanes, column.id))
          const stage = effectiveStage(lanes, column.id)
          const rows = leafLanes(lanes, flow.id)
            .filter((lane) => ids.has(lane.id))
            .flatMap((lane) => placementsInOrder(placements.filter((placement) => placement.laneId === lane.id), lane.id))
            .map((placement) => byId.get(placement.itemId))
            .filter((item): item is Item => Boolean(item && !item.archived))
          return (
            <div
              key={column.id}
              className="flex w-52 shrink-0 flex-col rounded-lg border border-slate-300 bg-slate-100/70 p-2"
              data-end-to-end-stage={stage}
            >
              <div className="pb-1 text-micro font-semibold uppercase tracking-wide text-slate-600">
                {column.name || (stage ? STAGE_LABELS[stage] : '')} · {rows.length}
              </div>
              <ul className="space-y-1">
                {rows.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      data-end-to-end-item={item.id}
                      onClick={() => onOpen(item.id)}
                      className="tap w-full rounded-md border border-slate-200 bg-surface px-2 py-1 text-left text-meta text-slate-700 hover:border-indigo-300"
                    >
                      {item.title}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}

/**
 * The board's read-only end-to-end composition: its own discovery stages, the commitment gate
 * and every own delivery flow in one reading. Nothing here edits, drags, creates or commits.
 */
export function EndToEndView() {
  const boardId = useStore((s) => s.boardId)
  const boards = useStore((s) => s.boards)
  const flows = useStore((s) => s.flows)
  const lanes = useStore((s) => s.lanes)
  const items = useStore((s) => s.items)
  const placements = useStore((s) => s.placements)
  const issueTypes = useStore((s) => s.issueTypes)
  const openItem = useStore((s) => s.openItem)
  const board = boards.find((candidate) => candidate.id === boardId)
  if (!board) return null
  const discovery = discoveryFlow(flows, boardId)
  const initiatives = initiativesFlow(flows, boardId)
  const cards = board.band === 'team' ? cardsFlows(flows, boardId) : []
  const popItems = (flow: BoardFlow): Item[] => {
    const root = rootLane(lanes, flow.id)
    if (!root) return []
    const ids = new Set(subtreeIds(lanes, root.id))
    const itemIds = new Set(placements.filter((placement) => placement.boardId === boardId && ids.has(placement.laneId)).map((placement) => placement.itemId))
    return items.filter((item) => itemIds.has(item.id) && !item.archived)
  }
  const initiativeType = issueTypes.find((type) => type.name === 'Initiative')?.id
  return (
    <div className="h-full min-h-0 overflow-auto bg-ground p-4" data-end-to-end-view>
      <div className="mx-auto max-w-[100rem] space-y-4">
        <p className="text-meta text-slate-600">
          {board.name} · read-only. Discovery hands off at the commitment gate to this board's delivery flows.
        </p>
        {discovery && (
          <FlowStrip title="Discovery" flow={discovery} lanes={lanes} items={popItems(discovery)} placements={placements.filter((p) => p.boardId === boardId)} onOpen={(id) => openItem(id, boardId, true)} />
        )}
        <div className="flex items-center gap-2 text-micro font-semibold uppercase tracking-wide text-amber-800">
          <span aria-hidden className="h-px flex-1 bg-amber-300" />
          Commitment gate
          <span aria-hidden className="h-px flex-1 bg-amber-300" />
        </div>
        <div className="space-y-4">
          {initiatives && (
            <FlowStrip title="Initiatives" flow={initiatives} lanes={lanes} items={popItems(initiatives).filter((item) => (initiativeType ? item.typeId === initiativeType : true))} placements={placements.filter((p) => p.boardId === boardId)} onOpen={(id) => openItem(id, boardId, true)} />
          )}
          {cards.map((flow) => (
            <FlowStrip key={flow.id} title={flow.name} flow={flow} lanes={lanes} items={popItems(flow).filter((item) => item.typeId !== initiativeType)} placements={placements.filter((p) => p.boardId === boardId)} onOpen={(id) => openItem(id, boardId, true)} />
          ))}
        </div>
      </div>
    </div>
  )
}
