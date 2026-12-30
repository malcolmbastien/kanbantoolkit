import { useMemo, useState } from 'react'
import { Archive, RotateCcw, Search } from 'lucide-react'
import { indexIssueTypes, unknownIssueType } from '@/domain/lookups'
import { archiveOutcome, type ArchiveOutcome, type Graph } from '@/domain/derive'
import { chipColors } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { usePhone } from '@/lib/viewport'
import { RowList, RowListItem } from './RowList'
import type { IssueType } from '@/domain/types'

/**
 * The Archive: filed-away items. They have left the boards (so boards don't clutter), but they are
 * still here — searchable, linked, and restorable.
 *
 * The archive says one thing about each item: whether its work was finished, and if not, whether
 * a discovery option was *discarded* or a delivery item was *cancelled*. The column it happened to
 * sit in is not an archive's business, and an item's place in the board can change long after it
 * left — so the word is kept from the moment it was filed.
 */
export function ArchiveView() {
  const boardId = useStore((s) => s.boardId)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const boards = useStore((s) => s.boards)
  const issueTypes = useStore((s) => s.issueTypes)
  const unarchiveItem = useStore((s) => s.unarchiveItem)
  const openItem = useStore((s) => s.openItem)

  const [q, setQ] = useState('')
  const phone = usePhone()

  const graph: Graph = { items, edges, links, placements, lanes }
  const typeIndex = useMemo(() => indexIssueTypes(issueTypes), [issueTypes])
  const typeOf = (id: string): IssueType => typeIndex.get(id) ?? unknownIssueType(id)

  const board = boards.find((b) => b.id === boardId)
  // A board's archive is the work filed from *that* board: the placement is what says where an
  // item was when it left play, and an item placed on two boards is in both archives.
  const onBoard = new Set(placements.filter((p) => p.boardId === boardId).map((p) => p.itemId))
  const archived = items
    .filter((i) => i.archived && onBoard.has(i.id))
    .filter((i) => i.title.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => (b.archivedAt ?? 0) - (a.archivedAt ?? 0))

  if (!board) return null
  const boardArchived = Boolean(board.archived)
  const emptyLine = `Nothing archived on this board${q ? ' matches your search' : ' yet'}.`

  return (
    <div className="flex h-full min-h-0 flex-col overflow-auto bg-ground p-4">
      <div className="mx-auto w-full max-w-4xl">
        <div className="mb-3 flex flex-wrap items-end gap-x-6 gap-y-2 rounded-lg border border-amber-300 bg-amber-50/70 px-4 py-3">
          <div>
            <div className="flex items-center gap-1.5 text-meta font-bold uppercase tracking-wide text-amber-700">
              <Archive size={12} /> {board.name} archive
            </div>
            <div className="text-heading font-semibold text-slate-800">
              {archived.length} filed item{archived.length === 1 ? '' : 's'}
            </div>
            <div className="text-meta text-slate-600">
              Finished work is archived; unfinished delivery work is cancelled and discovery options
              are discarded — either way it leaves this board and stays restorable. Only work filed
              from this board is listed.{' '}
              {boardArchived && 'This board is archived, so its archive is read-only until the board is unarchived.'}
            </div>
          </div>
          <div className="ml-auto flex items-center gap-3 phone:ml-0 phone:w-full">
            {/* There is no auto-archive control anywhere: finished work is filed a week after it is
                done, always. This page reads what has been filed, and the search is the only
                control it needs. */}
            <div className="relative phone:flex-1">
              <Search size={13} className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search archive…"
                aria-label="Search archive"
                className="tap w-48 rounded-md border border-slate-300 py-1 pl-7 pr-2 text-meta outline-none focus:ring-2 focus:ring-amber-300 phone:w-full"
              />
            </div>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-slate-300 bg-surface shadow-sm">
          {phone ? (
            <RowList label="Archived items">
              {archived.map((item) => {
                const type = typeOf(item.typeId)
                const outcome = archiveOutcome(item, graph)
                return (
                  <RowListItem
                    key={item.id}
                    data-item-row={item.id}
                    onOpen={() => openItem(item.id)}
                    title={item.title}
                    meta={
                      <>
                        <OutcomeChip outcome={outcome} />
                        <TypeChip type={type} />
                        {item.archivedAt && <span>Archived {new Date(item.archivedAt).toLocaleDateString()}</span>}
                      </>
                    }
                    actions={!boardArchived ? <RestoreButton onRestore={() => unarchiveItem(item.id)} /> : undefined}
                  />
                )
              })}
              {archived.length === 0 && <li className="px-4 py-8 text-center text-meta text-slate-600">{emptyLine}</li>}
            </RowList>
          ) : (
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100 text-micro uppercase tracking-wide text-slate-600">
                <th className="px-4 py-2 font-semibold">Item</th>
                <th className="px-4 py-2 font-semibold">Outcome</th>
                <th className="px-4 py-2 font-semibold">Archived</th>
                <th className="px-4 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {archived.map((item) => {
                const type = typeOf(item.typeId)
                const outcome = archiveOutcome(item, graph)
                return (
                  <tr
                    key={item.id}
                    data-item-row={item.id}
                    onClick={() => openItem(item.id)}
                    className="cursor-pointer border-b border-slate-100 last:border-0 hover:bg-slate-200"
                  >
                    <td className="max-w-[320px] px-4 py-2.5">
                      <div className="flex items-center gap-1.5">
                        <TypeChip type={type} />
                      </div>
                      <button
                        onClick={(event) => {
                          event.stopPropagation()
                          openItem(item.id)
                        }}
                        className="block max-w-full truncate text-left text-body font-semibold text-slate-800 hover:text-indigo-600"
                      >
                        {item.title}
                      </button>
                    </td>
                    <td className="px-4 py-2.5">
                      <OutcomeChip outcome={outcome} />
                    </td>
                    <td className="px-4 py-2.5 text-meta text-slate-600">
                      {item.archivedAt ? new Date(item.archivedAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {!boardArchived && <RestoreButton onRestore={() => unarchiveItem(item.id)} />}
                    </td>
                  </tr>
                )
              })}
              {archived.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-4 py-8 text-center text-meta text-slate-600">
                    {emptyLine}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          )}
        </div>
      </div>
    </div>
  )
}

function TypeChip({ type }: { type: IssueType }) {
  return (
    <span className="rounded-md px-1 py-px text-micro font-bold uppercase tracking-wide" style={chipColors(type.color)}>
      {type.name}
    </span>
  )
}

function OutcomeChip({ outcome }: { outcome: ArchiveOutcome }) {
  const title =
    outcome === 'completed'
      ? 'The work was done when it was filed away'
      : outcome === 'discarded'
        ? 'The discovery option was discarded'
        : 'The delivery work was cancelled'
  return (
    <span
      title={title}
      className={cn(
        'rounded-md px-1.5 py-0.5 text-micro font-bold',
        outcome === 'completed' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700',
      )}
    >
      {outcome === 'completed' ? 'Completed' : outcome === 'discarded' ? 'Discarded' : 'Cancelled'}
    </span>
  )
}

/** Restore stops the press: it puts the item back, it does not open it. */
function RestoreButton({ onRestore }: { onRestore: () => void }) {
  return (
    <button
      onClick={(event) => {
        event.stopPropagation()
        onRestore()
      }}
      className="tap inline-flex items-center justify-center gap-1 rounded-md border border-slate-300 px-2 py-1 text-meta font-medium text-slate-600 hover:bg-slate-50"
    >
      <RotateCcw size={11} /> Restore
    </button>
  )
}
