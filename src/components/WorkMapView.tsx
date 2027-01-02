import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ExternalLink, Lightbulb, Link2, List, Lock, Map as MapIcon, Maximize2, Minus, PanelRight, Plus, Search, TriangleAlert, UserRound, Users, X } from 'lucide-react'
import { BUCKET_DOT, STAGE_DOT, STAGE_PILL, stageChip } from '@/lib/colors'
import { effectiveStage, isDeliveryWorkStage, STAGE_LABELS } from '@/domain/lanes'
import {
  buildWorkMap,
  dependenciesOfWork,
  dependencyNodeOf,
  dependencyNodesWaitedOn,
  dependencySourcesOf,
  discoveryWorkNode,
  initiativeWorkNodes,
  matchWorkMap,
  peopleOnWork,
  personNodeOf,
  workNodeOf,
  workOfPerson,
  type WorkMapDependencyNode,
  type WorkMapDiscoveryNode,
  type WorkMapDiscoveryOption,
  type WorkMapInitiativeNode,
  type WorkMapPersonNode,
  type WorkMapWorkNode,
} from '@/domain/workMap'
import { layoutWorkMap, workMapEdgeShape } from '@/domain/workMapLayout'
import { buildBoardModel } from '@/domain/boardModel'
import { initiativeInvolvement } from '@/domain/initiativeInvolvement'
import { cn } from '@/lib/utils'
import { useCoarsePointer, usePhone } from '@/lib/viewport'
import { useStore } from '@/store'
import { PersonAvatar } from './PersonAvatar'
import { PRIORITY_META } from './PriorityBadge'
import { ProgramWorkMapView } from './ProgramWorkMapView'
import { WorkMapEdgeArrow } from './WorkMapEdgeArrow'
import { InitiativeInvolvement } from './item-panel/InitiativeInvolvement'

const MIN_SCALE = 0.35
const MAX_SCALE = 2.5
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

interface Transform {
  x: number
  y: number
  scale: number
}

/**
 * The Work map: a read-only view of a team board's live initiatives, its Discovery group, the
 * people assigned to them directly or through their cards, and live cross-team dependency
 * blockers. Program boards use the team-level Program Work map instead. Everything is derived in
 * the domain from existing work — cards and options stay abstracted and never become nodes, and a
 * delivery card with no initiative parent contributes nothing.
 */
export function WorkMapView({ boardId }: { boardId: string }) {
  const band = useStore((s) => s.boards.find((board) => board.id === boardId)?.band)
  return band === 'program' ? <ProgramWorkMapView boardId={boardId} /> : <TeamWorkMapView boardId={boardId} />
}

function TeamWorkMapView({ boardId }: { boardId: string }) {
  const phone = usePhone()
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const issueTypes = useStore((s) => s.issueTypes)
  const users = useStore((s) => s.users)
  const openItem = useStore((s) => s.openItem)
  const selectedItemId = useStore((s) => s.selectedItemId)
  const toggleOpen = (itemId: string, itemBoardId?: string) => {
    if (selectedItemId === itemId) openItem(null)
    else openItem(itemId, itemBoardId)
  }

  const board = boards.find((candidate) => candidate.id === boardId)
  const map = useMemo(
    () => buildWorkMap({ boardId, items, edges, links, placements, lanes, issueTypes, users, boards }),
    [boardId, items, edges, links, placements, lanes, issueTypes, users, boards],
  )
  const layout = useMemo(() => layoutWorkMap(map), [map])
  const initiatives = useMemo(() => initiativeWorkNodes(map), [map])
  const discovery = discoveryWorkNode(map)
  const graph = useMemo(() => ({ items, edges, links, placements, lanes }), [items, edges, links, placements, lanes])

  const [view, setView] = useState<'map' | 'list'>(() => (phone ? 'list' : 'map'))
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  // Selection and search belong to the view's current board; switching boards starts fresh.
  useEffect(() => {
    setSelectedId(null)
    setQuery('')
  }, [boardId])
  useEffect(() => {
    if (!selectedId) return
    if (!workNodeOf(map, selectedId) && !personNodeOf(map, selectedId) && !dependencyNodeOf(map, selectedId)) {
      setSelectedId(null)
    }
  }, [map, selectedId])

  const matches = useMemo(() => matchWorkMap(map, query), [map, query])
  const trimmedQuery = query.trim()
  const related = useMemo(() => {
    const ids = new Set<string>()
    if (!selectedId) return ids
    ids.add(selectedId)
    const addDependencyChain = (startId: string) => {
      const queue = [startId]
      const seen = new Set<string>()
      while (queue.length > 0) {
        const id = queue.shift()!
        if (seen.has(id)) continue
        seen.add(id)
        ids.add(id)
        const linkedWork = workNodeOf(map, id)
        if (linkedWork) for (const personId of linkedWork.personNodeIds) ids.add(personId)
        for (const edge of map.dependencyEdges) {
          if (edge.from === id) queue.push(edge.to)
          else if (edge.to === id) queue.push(edge.from)
        }
      }
    }
    const work = workNodeOf(map, selectedId)
    if (work) {
      for (const id of work.personNodeIds) ids.add(id)
      addDependencyChain(work.id)
    } else if (dependencyNodeOf(map, selectedId)) {
      addDependencyChain(selectedId)
    } else {
      const person = personNodeOf(map, selectedId)
      if (person) for (const id of person.workNodeIds) ids.add(id)
    }
    return ids
  }, [map, selectedId])
  const empty = map.initiatives.length === 0
  const selectedWork = workNodeOf(map, selectedId)
  const selectedPerson = personNodeOf(map, selectedId)
  const selectedDependency = dependencyNodeOf(map, selectedId)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      setSelectedId(null)
    }
    const onSlash = (event: KeyboardEvent) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      event.preventDefault()
      searchRef.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('keydown', onSlash)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('keydown', onSlash)
    }
  }, [])

  const select = (id: string) => setSelectedId((current) => (current === id ? null : id))

  // One click completes the whole interaction: map selection changes in the child handler and a
  // work-item open action toggles or switches the card drawer, while any other press dismisses
  // that drawer on the same click rather than on the way down.
  const onWorkMapClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element | null)?.closest('[data-workmap-open-dependency], [data-workmap-open-source], [data-workmap-open-initiative], [data-program-open-initiative], [data-program-dependency-source-item], [data-program-dependency-blocker-item]')) return
    if (selectedItemId !== null) openItem(null)
  }

  return (
    <div data-workmap onClick={onWorkMapClick} className="flex h-full min-h-0 flex-col bg-ground text-meta text-slate-700">
      <header className="shrink-0 border-b border-slate-200 bg-surface px-4 py-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-micro font-semibold uppercase tracking-wide text-indigo-700">
              {board?.name ?? 'Team board'} · Work map
            </p>
            <h2 className="mt-0.5 text-heading font-semibold tracking-tight text-slate-900">Who’s working on what?</h2>
            <p className="mt-1 max-w-2xl text-meta leading-snug text-slate-600">
              The team’s live initiatives, the people working on them, and cross-team dependency chains — showing
              assigned people, teams and blockers that still need an owner.
            </p>
          </div>
          <div className="flex min-w-0 flex-1 flex-wrap items-center justify-end gap-2">
            <label className="relative flex min-w-[10rem] max-w-full flex-1 items-center sm:max-w-[18rem]">
              <Search size={13} className="pointer-events-none absolute left-2.5 text-slate-500" aria-hidden />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Escape') {
                    event.stopPropagation()
                    if (query) setQuery('')
                    else setSelectedId(null)
                  }
                  if (event.key === 'Enter') {
                    const first =
                      map.initiatives.find((work) => matches?.workNodeIds.has(work.id))?.id ??
                      map.dependencies.find((node) => matches?.dependencyNodeIds.has(node.id))?.id ??
                      map.people.find((person) => matches?.personNodeIds.has(person.id))?.id
                    if (first) setSelectedId(first)
                  }
                }}
                placeholder="Find a person, team or group…"
                aria-label="Find a person or group"
                className="h-8 w-full rounded-md border border-slate-300 bg-surface pl-8 pr-8 text-meta text-slate-700 outline-none transition placeholder:text-slate-500 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-200 pointer-coarse:min-h-11"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    searchRef.current?.focus()
                  }}
                  aria-label="Clear search"
                  title="Clear search"
                  className="tap absolute right-1 grid h-6 w-6 place-items-center rounded text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                >
                  <X size={12} aria-hidden />
                </button>
              )}
            </label>
            <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5" role="group" aria-label="Work map view">
              {(
                [
                  ['map', 'Map', MapIcon],
                  ['list', 'List', List],
                ] as const
              ).map(([id, label, Icon]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setView(id)}
                  aria-pressed={view === id}
                  className={cn(
                    'tap flex h-7 items-center gap-1 rounded-md px-2 text-micro font-semibold transition',
                    view === id ? 'bg-surface text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900',
                  )}
                >
                  <Icon size={12} aria-hidden /> {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <div data-workmap-summary className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-1 border-b border-slate-200 bg-surface px-4 py-2 text-micro text-slate-600">
        <span data-workmap-count="initiatives" className="inline-flex items-baseline gap-1">
          <strong className="font-semibold tabular-nums text-slate-800">{initiatives.length}</strong>{' '}
          {initiatives.length === 1 ? 'initiative' : 'initiatives'}
        </span>
        {discovery && (
          <>
            <span aria-hidden>·</span>
            <span data-workmap-count="discovery" className="inline-flex items-baseline gap-1">
              <strong className="font-semibold tabular-nums text-slate-800">{discovery.personNodeIds.length}</strong> in
              Discovery
            </span>
          </>
        )}
        <span aria-hidden>·</span>
        <span data-workmap-count="people" className="inline-flex items-baseline gap-1">
          <strong className="font-semibold tabular-nums text-slate-800">{map.people.length}</strong>{' '}
          {map.people.length === 1 ? 'person' : 'people'}
        </span>
        <span aria-hidden>·</span>
        <span data-workmap-count="connections" className="inline-flex items-baseline gap-1">
          <strong className="font-semibold tabular-nums text-slate-800">{map.edges.length}</strong>{' '}
          {map.edges.length === 1 ? 'connection' : 'connections'}
        </span>
        {map.dependencies.length > 0 && (
          <>
            <span aria-hidden>·</span>
            <span data-workmap-count="dependencies" className="inline-flex items-baseline gap-1">
              <strong className="font-semibold tabular-nums text-slate-800">{map.dependencies.length}</strong>{' '}
              {map.dependencies.length === 1 ? 'external dependency' : 'external dependencies'}
            </span>
          </>
        )}
        <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-slate-200 bg-surface px-2 py-0.5 text-slate-600">
          <Lock size={11} aria-hidden /> Read-only
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <section
          aria-label="Work map"
          className="flex h-[420px] min-w-0 shrink-0 flex-col lg:h-auto lg:min-h-0 lg:flex-1"
        >
          {empty ? (
            <div data-workmap-empty className="m-3 grid flex-1 place-items-center rounded-xl border border-dashed border-slate-300 bg-surface p-6 text-center">
              <div className="max-w-sm">
                <h3 className="text-title font-semibold text-slate-800">No live initiatives or Discovery work yet</h3>
                <p className="mt-1 text-meta leading-snug text-slate-600">
                  Add an initiative or assign a live discovery option to map who is working on what. Delivery cards
                  without an initiative parent stay off this map.
                </p>
              </div>
            </div>
          ) : view === 'list' ? (
            <WorkMapList
              map={map}
              query={trimmedQuery}
              matches={matches}
              selectedId={selectedId}
              onSelect={select}
              onOpenDependency={(itemId) => toggleOpen(itemId)}
            />
          ) : (
            <WorkMapCanvas
              map={map}
              layout={layout}
              matches={matches}
              query={trimmedQuery}
              selectedId={selectedId}
              related={related}
              onSelect={select}
              onClear={() => setSelectedId(null)}
            />
          )}
        </section>

        <aside
          data-workmap-inspector
          aria-label="Work map details"
          className="shrink-0 border-t border-slate-300 bg-surface p-4 lg:h-full lg:w-[300px] lg:overflow-y-auto lg:border-l lg:border-t-0"
        >
          {selectedWork?.kind === 'discovery' ? (
            <DiscoveryInspector
              discovery={selectedWork}
              map={map}
              onSelect={select}
              selectedId={selectedId}
            />
          ) : selectedWork ? (
            <WorkInspector
              work={selectedWork}
              map={map}
              graph={graph}
              users={users}
              onSelect={select}
              onOpenInitiative={(itemId) => toggleOpen(itemId, boardId)}
              onOpenDependency={(itemId) => toggleOpen(itemId)}
            />
          ) : selectedDependency ? (
            <DependencyInspector
              dependency={selectedDependency}
              map={map}
              graph={graph}
              onSelect={select}
              selectedId={selectedId}
              onOpenDependency={(itemId) => toggleOpen(itemId)}
              onOpenInitiative={(itemId) => toggleOpen(itemId, boardId)}
            />
          ) : selectedPerson ? (
            <PersonInspector person={selectedPerson} map={map} graph={graph} onSelect={select} selectedId={selectedId} />
          ) : (
            <div>
              <p className="text-micro font-semibold uppercase tracking-wide text-slate-600">Board overview</p>
              <p className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-meta leading-snug text-slate-600">
                Select a person or an initiative to trace its links. Click empty space or press Escape to clear.
              </p>
              {discovery && (
                <>
                  <h3 className="mt-4 text-micro font-semibold uppercase tracking-wide text-slate-600">
                    Discovery group
                  </h3>
                  <button
                    type="button"
                    data-workmap-overview-discovery
                    onClick={() => select(discovery.id)}
                    className="tap mt-2 flex w-full items-center gap-2 rounded-lg border border-dashed border-amber-400 bg-amber-50/70 px-2 py-1.5 text-left text-meta text-amber-950 transition hover:border-amber-500 hover:bg-amber-50"
                  >
                    <span className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-amber-100 text-amber-800 ring-1 ring-amber-300" aria-hidden>
                      <Lightbulb size={12} />
                    </span>
                    <span className="min-w-0 flex-1 truncate font-semibold">Discovery</span>
                    <span className="shrink-0 text-micro text-amber-800">
                      {discovery.personNodeIds.length} {discovery.personNodeIds.length === 1 ? 'person' : 'people'}
                    </span>
                  </button>
                </>
              )}
              {map.dependencies.length > 0 && (
                <>
                  <h3 className="mt-4 text-micro font-semibold uppercase tracking-wide text-slate-600">
                    Cross-team dependencies
                  </h3>
                  <ul className="mt-2 space-y-1">
                    {map.dependencies.map((node) => (
                      <li key={node.id}>
                        <button
                          type="button"
                          data-workmap-overview-dependency={node.itemId}
                          onClick={() => select(node.id)}
                          className="tap flex w-full items-center gap-2 rounded-lg border border-rose-300 bg-rose-50/50 px-2 py-1.5 text-left text-meta text-slate-700 transition hover:border-rose-400 hover:bg-rose-50"
                        >
                          <Link2 size={12} aria-hidden className="shrink-0 text-rose-700" />
                          <span className="min-w-0 flex-1 truncate font-medium">{node.title}</span>
                          <span className="shrink-0 text-micro text-slate-600">
                            {node.unassigned ? `Unassigned · ${node.teamName}` : node.teamName}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              <h3 className="mt-4 text-micro font-semibold uppercase tracking-wide text-slate-600">
                Initiatives on this map
              </h3>
              {initiatives.length === 0 ? (
                <p className="mt-2 text-meta text-slate-600">No live initiatives on this board yet.</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {initiatives.map((work) => (
                    <li key={work.id}>
                      <button
                        type="button"
                        onClick={() => select(work.id)}
                        className="tap flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-left text-meta text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                      >
                        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STAGE_DOT[work.stage])} aria-hidden />
                        <span className="min-w-0 flex-1 truncate font-medium">{work.title}</span>
                        <span className="shrink-0 text-micro text-slate-600">
                          {work.personNodeIds.length} {work.personNodeIds.length === 1 ? 'person' : 'people'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

function personUser(person: WorkMapPersonNode) {
  return { name: person.name, avatarUrl: person.avatarUrl }
}

function stageWord(stage: WorkMapInitiativeNode['stage']) {
  return STAGE_LABELS[stage]
}

function teamLabel(node: Pick<WorkMapDependencyNode, 'teamName' | 'teamBand'>): string {
  if (node.teamBand === 'program') return `Program · ${node.teamName}`
  if (node.teamBand === 'portfolio') return `Portfolio · ${node.teamName}`
  return `Team · ${node.teamName}`
}

function DependencyTeamTag({ node }: { node: WorkMapDependencyNode }) {
  return (
    <span
      data-dependency-team={node.teamId ?? 'none'}
      className="inline-flex max-w-full shrink-0 items-center gap-1 rounded-full border border-slate-200 bg-slate-50 px-1.5 py-px text-micro font-semibold text-slate-600"
    >
      <Users size={10} aria-hidden />
      <span className="truncate">{node.teamName}</span>
    </span>
  )
}

function DependencyAssignment({ node, compact = false }: { node: WorkMapDependencyNode; compact?: boolean }) {
  if (node.unassigned) {
    return (
      <span
        data-dependency-unassigned
        className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300 bg-amber-50 px-1.5 py-px text-micro font-semibold text-amber-800"
      >
        <TriangleAlert size={10} aria-hidden /> Unassigned
      </span>
    )
  }
  const shown = compact ? node.assignees.slice(0, 2) : node.assignees
  return (
    <span data-dependency-assigned className="inline-flex min-w-0 shrink-0 items-center gap-1.5">
      {shown.map((assignee) => (
        <span key={assignee.personId} data-dependency-assignee={assignee.personId} className="inline-flex min-w-0 items-center gap-1">
          <PersonAvatar
            user={{ name: assignee.name, avatarUrl: assignee.avatarUrl }}
            gone={assignee.gone}
            small
          />
          <span className="max-w-24 truncate text-micro font-medium text-slate-700">{assignee.name}</span>
        </span>
      ))}
      {compact && node.assignees.length > shown.length && (
        <span className="text-micro font-semibold text-slate-500">+{node.assignees.length - shown.length}</span>
      )}
    </span>
  )
}

function DependencyRow({
  node,
  selectedId,
  onSelect,
  onOpen,
}: {
  node: WorkMapDependencyNode
  selectedId: string | null
  onSelect: (id: string) => void
  onOpen?: (itemId: string) => void
}) {
  const selected = selectedId === node.id
  return (
    <div className="flex items-stretch gap-1">
      <button
        type="button"
        data-workmap-dependency-row={node.itemId}
        onClick={() => onSelect(node.id)}
        aria-pressed={selected}
        className={cn(
          'tap flex min-w-0 flex-1 items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-meta transition',
          selected
            ? 'border-rose-400 bg-rose-50 text-rose-950 ring-2 ring-rose-200'
            : 'border-rose-200 bg-rose-50/40 text-slate-700 hover:border-rose-300 hover:bg-rose-50',
        )}
      >
        <Link2 size={12} aria-hidden className="shrink-0 text-rose-700" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{node.title}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-1">
            <DependencyTeamTag node={node} />
            <DependencyAssignment node={node} compact />
          </span>
        </span>
      </button>
      {onOpen && (
        <button
          type="button"
          data-workmap-open-dependency={node.itemId}
          title={`Open ${node.title}`}
          aria-label={`Open ${node.title}`}
          onClick={() => onOpen(node.itemId)}
          className="tap grid w-8 shrink-0 place-items-center rounded-lg border border-rose-200 bg-surface text-rose-700 transition hover:bg-rose-50"
        >
          <PanelRight size={13} aria-hidden />
        </button>
      )}
    </div>
  )
}

function DependencyInspector({
  dependency,
  map,
  graph,
  onSelect,
  selectedId,
  onOpenDependency,
  onOpenInitiative,
}: {
  dependency: WorkMapDependencyNode
  map: ReturnType<typeof buildWorkMap>
  graph: Parameters<typeof buildBoardModel>[0]
  onSelect: (id: string) => void
  selectedId: string | null
  onOpenDependency: (itemId: string) => void
  onOpenInitiative: (itemId: string) => void
}) {
  const next = dependencyNodesWaitedOn(map, dependency.id)
  const sources = dependencySourcesOf(map, dependency.id)
  const itemsById = new Map(graph.items.map((item) => [item.id, item]))
  const detailItem = itemsById.get(dependency.itemId)
  const priorityMeta = detailItem?.priority ? PRIORITY_META[detailItem.priority] : undefined
  const PriorityIcon = priorityMeta?.icon
  const dateRows = [
    ['Target start', detailItem?.targetStartDate],
    ['Target end', detailItem?.targetEndDate],
    ['Due', detailItem?.dueDate],
  ].filter((row): row is [string, string] => Boolean(row[1]))
  const sourceRows = sources
    .map((sourceId) => {
      const work = workNodeOf(map, sourceId)
      if (work && work.kind === 'initiative') {
        const edge = map.dependencyEdges.find((entry) => entry.from === sourceId && entry.to === dependency.id)
        return {
          id: work.id,
          itemId: work.itemId,
          local: true,
          title: work.title,
          kind: 'Initiative',
          via: (edge?.dependentItemIds ?? [])
            .map((id) => itemsById.get(id)?.title)
            .filter((title): title is string => Boolean(title) && title !== work.title),
        }
      }
      const blocker = dependencyNodeOf(map, sourceId)
      return blocker
        ? { id: blocker.id, itemId: blocker.itemId, local: false, title: blocker.title, kind: teamLabel(blocker), via: [] as string[] }
        : null
    })
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
  return (
    <div data-workmap-dependency-inspector={dependency.itemId}>
      <p className="text-micro font-semibold uppercase tracking-wide text-rose-700">External dependency</p>
      <h3 className="mt-1 break-words text-title font-semibold leading-snug text-slate-900">{dependency.title}</h3>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <DependencyTeamTag node={dependency} />
        <span className={cn('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-micro font-semibold', stageChip(dependency.stage))}>
          <span className={cn('h-1.5 w-1.5 rounded-full', STAGE_DOT[dependency.stage])} aria-hidden />
          {STAGE_LABELS[dependency.stage]}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          data-workmap-open-dependency={dependency.itemId}
          onClick={() => onOpenDependency(dependency.itemId)}
          title={`Open ${dependency.title} in its drawer`}
          className="tap inline-flex h-8 items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 text-micro font-semibold text-rose-800 transition hover:border-rose-300 hover:bg-rose-100"
        >
          <PanelRight size={13} aria-hidden /> Open dependency
        </button>
        {detailItem?.externalUrl && (
          <a
            data-workmap-dependency-link={dependency.itemId}
            href={detailItem.externalUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="tap inline-flex h-8 items-center gap-1.5 rounded-lg border border-slate-300 bg-surface px-2.5 text-micro font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
          >
            <ExternalLink size={12} aria-hidden /> {detailItem.externalLabel || 'External link'}
          </a>
        )}
      </div>
      {detailItem && (detailItem.description?.trim() || priorityMeta || dateRows.length > 0 || detailItem.blocked) && (
        <section data-workmap-dependency-details className="mt-4 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
          <h4 className="text-micro font-semibold uppercase tracking-wide text-slate-600">Details</h4>
          {detailItem.description?.trim() && (
            <p
              data-workmap-dependency-description
              className="mt-1.5 whitespace-pre-line break-words text-meta leading-relaxed text-slate-700"
            >
              {detailItem.description}
            </p>
          )}
          {(priorityMeta || dateRows.length > 0 || detailItem.blocked) && (
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-micro">
              {detailItem.blocked && (
                <div className="contents">
                  <dt className="font-semibold text-rose-700">Blocked</dt>
                  <dd data-workmap-dependency-blocked className="break-words text-rose-800">
                    {detailItem.blockedReason || 'Marked blocked'}
                  </dd>
                </div>
              )}
              {priorityMeta && PriorityIcon && (
                <div className="contents">
                  <dt className="font-semibold text-slate-600">Priority</dt>
                  <dd data-workmap-dependency-priority={detailItem.priority} className="inline-flex items-center gap-1 text-slate-700">
                    <PriorityIcon size={12} className={priorityMeta.dot} aria-hidden /> {priorityMeta.label}
                  </dd>
                </div>
              )}
              {dateRows.map(([label, value]) => (
                <div key={label} className="contents">
                  <dt className="font-semibold text-slate-600">{label}</dt>
                  <dd data-workmap-dependency-date={label} className="tabular-nums text-slate-700">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      )}
      <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
        <p className="text-micro font-semibold uppercase tracking-wide text-slate-600">Owner</p>
        {dependency.unassigned ? (
          <div data-dependency-owner-unassigned className="mt-1.5 flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-meta font-semibold text-amber-900">
            <TriangleAlert size={12} aria-hidden /> Unassigned — this dependency needs an owner
          </div>
        ) : (
          <ul data-dependency-owner-list className="mt-1.5 space-y-1">
            {dependency.assignees.map((assignee) => (
              <li key={assignee.personId} data-dependency-owner={assignee.personId} className="flex items-center gap-2 text-meta text-slate-700">
                <PersonAvatar
                  user={{ name: assignee.name, avatarUrl: assignee.avatarUrl }}
                  gone={assignee.gone}
                  small
                />
                <span className="truncate">{assignee.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      {next.length > 0 && (
        <section data-workmap-dependency-waits-on className="mt-4">
          <h4 className="text-micro font-semibold uppercase tracking-wide text-slate-600">Waits on</h4>
          <div className="mt-1.5 space-y-1.5">
            {next.map((node) => (
              <DependencyRow
                key={node.id}
                node={node}
                selectedId={selectedId}
                onSelect={onSelect}
                onOpen={onOpenDependency}
              />
            ))}
          </div>
        </section>
      )}
      {sourceRows.length > 0 && (
        <section data-workmap-dependency-required-by className="mt-4">
          <h4 className="text-micro font-semibold uppercase tracking-wide text-slate-600">Required by</h4>
          <ul className="mt-1.5 space-y-1.5">
            {sourceRows.map((row) => (
              <li key={row.id} className="flex items-stretch gap-1">
                <button
                  type="button"
                  data-workmap-dependency-source={row.id}
                  onClick={() => onSelect(row.id)}
                  className="tap flex min-w-0 flex-1 items-start gap-2 rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-left text-meta text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{row.title}</span>
                    <span className="mt-0.5 block text-micro text-slate-600">{row.kind}</span>
                    {row.via.length > 0 && (
                      <span className="mt-0.5 block text-micro text-slate-500">via {row.via.join(', ')}</span>
                    )}
                  </span>
                </button>
                <button
                  type="button"
                  data-workmap-open-source={row.id}
                  title={`Open ${row.title}`}
                  aria-label={`Open ${row.title}`}
                  onClick={() => (row.local ? onOpenInitiative(row.itemId) : onOpenDependency(row.itemId))}
                  className="tap grid w-8 shrink-0 place-items-center rounded-lg border border-slate-200 bg-surface text-slate-500 transition hover:border-indigo-300 hover:text-indigo-700"
                >
                  <PanelRight size={13} aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="mt-4 text-micro leading-snug text-slate-600">
        Cross-team blockers are read-only on this map. Open a blocker or related item in the drawer, or select
        another blocker to continue the chain.
      </p>
    </div>
  )
}

function DiscoveryInspector({
  discovery,
  map,
  onSelect,
  selectedId,
}: {
  discovery: WorkMapDiscoveryNode
  map: ReturnType<typeof buildWorkMap>
  onSelect: (id: string) => void
  selectedId: string | null
}) {
  const people = peopleOnWork(map, discovery.id)
  const options = discovery.options.length
  const unassigned = discovery.options.filter((option) => option.personNodeIds.length === 0)
  const optionLine = (option: WorkMapDiscoveryOption) => (
    <li key={option.itemId} data-workmap-discovery-option={option.itemId} className="min-w-0">
      <span className="flex min-w-0 items-center gap-1.5 text-micro text-slate-700">
        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STAGE_DOT[option.stage])} aria-hidden />
        <span className="min-w-0 flex-1 truncate" title={option.title}>
          {option.title}
        </span>
      </span>
      <span className="mt-px block pl-3 text-micro text-slate-500">{STAGE_LABELS[option.stage]}</span>
    </li>
  )
  return (
    <div>
      <p className="text-micro font-semibold uppercase tracking-wide text-slate-600">Selected group</p>
      <div className="mt-1 flex items-start gap-2">
        <span
          className="mt-0.5 grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-dashed border-amber-400 bg-amber-50 text-amber-800"
          aria-hidden
        >
          <Lightbulb size={16} />
        </span>
        <div className="min-w-0">
          <h3 className="break-words text-title font-semibold leading-snug text-slate-900">Discovery</h3>
          <p data-workmap-discovery-count className="text-micro text-amber-800">
            {discovery.personNodeIds.length} {discovery.personNodeIds.length === 1 ? 'person' : 'people'} · {options} live{' '}
            {options === 1 ? 'option' : 'options'}
          </p>
        </div>
      </div>
      <p className="mt-3 text-meta leading-snug text-slate-600">
        People assigned to live discovery options on this board, kept together as one group instead of one node per
        option. Each person lists the options they are shaping.
      </p>
      <h4 className="mt-4 text-micro font-semibold uppercase tracking-wide text-slate-600">
        People{' '}
        <span className="ml-1 rounded-full bg-amber-100 px-1.5 font-semibold tabular-nums text-amber-900 ring-1 ring-amber-300">
          {people.length}
        </span>
      </h4>
      <ul data-workmap-discovery-people className="mt-2 space-y-1.5">
        {people.map((person) => {
          const selected = selectedId === person.id
          const personOptions = discovery.options.filter((option) => option.personNodeIds.includes(person.id))
          return (
            <li
              key={person.id}
              data-workmap-discovery-person-group={person.personId}
              className={cn(
                'overflow-hidden rounded-lg border bg-surface transition',
                selected
                  ? 'border-indigo-300 ring-2 ring-indigo-200'
                  : 'border-slate-200 hover:border-indigo-300',
              )}
            >
              <button
                type="button"
                data-workmap-discovery-person={person.personId}
                onClick={() => onSelect(person.id)}
                title={`Select ${person.name}`}
                aria-pressed={selected}
                className={cn(
                  'tap flex w-full items-center gap-2 px-2 py-1.5 text-left text-meta transition',
                  selected ? 'bg-indigo-50 font-semibold text-indigo-800' : 'text-slate-700 hover:bg-indigo-50/40',
                )}
              >
                <PersonAvatar user={personUser(person)} gone={person.gone} small />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{person.name}</span>
                  <span
                    className={cn(
                      'block text-micro',
                      selected ? 'text-indigo-700' : 'text-slate-600',
                    )}
                  >
                    {personOptions.length} live {personOptions.length === 1 ? 'option' : 'options'}
                  </span>
                </span>
              </button>
              {personOptions.length > 0 && (
                <ul
                  data-workmap-discovery-person-work={person.personId}
                  className="space-y-1 border-t border-slate-100 px-3 py-2"
                >
                  {personOptions.map(optionLine)}
                </ul>
              )}
            </li>
          )
        })}
      </ul>
      {unassigned.length > 0 && (
        <div data-workmap-discovery-unassigned className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50/70 px-2.5 py-2">
          <div className="flex items-center gap-2 text-meta text-slate-600">
            <span
              className="grid h-5 w-5 shrink-0 place-items-center rounded-full border border-dashed border-slate-300 text-slate-500"
              aria-hidden
            >
              <UserRound size={12} />
            </span>
            <span className="font-semibold">Unassigned</span>
            <span className="ml-auto text-micro tabular-nums">{unassigned.length}</span>
          </div>
          <ul data-workmap-discovery-unassigned-options className="mt-1.5 space-y-1">
            {unassigned.map(optionLine)}
          </ul>
        </div>
      )}
    </div>
  )
}

function WorkInspector({
  work,
  map,
  graph,
  users,
  onSelect,
  onOpenInitiative,
  onOpenDependency,
}: {
  work: WorkMapInitiativeNode
  map: ReturnType<typeof buildWorkMap>
  graph: Parameters<typeof buildBoardModel>[0]
  users: Parameters<typeof InitiativeInvolvement>[0]['users']
  onSelect: (id: string) => void
  onOpenInitiative: (itemId: string) => void
  onOpenDependency: (itemId: string) => void
}) {
  const model = useMemo(() => buildBoardModel(graph), [graph])
  const selectable = useMemo(() => new Set(map.people.map((person) => person.personId)), [map.people])
  // The inspector is a delivery reading: discovery children beneath a delivered initiative never
  // appear as people or unassigned work here.
  const deliveryGraph = useMemo(() => {
    const deliveryIds = new Set(
      graph.placements
        .filter(
          (placement) =>
            placement.boardId === graph.placements.find((entry) => entry.itemId === work.itemId)?.boardId ||
            placement.boardId === map.boardId,
        )
        .filter((placement) => isDeliveryWorkStage(effectiveStage(graph.lanes, placement.laneId)))
        .map((placement) => placement.itemId),
    )
    deliveryIds.add(work.itemId)
    return { ...graph, items: graph.items.filter((item) => deliveryIds.has(item.id)) }
  }, [graph, map.boardId, work.itemId])
  return (
    <div>
      <p className="text-micro font-semibold uppercase tracking-wide text-slate-600">Selected initiative</p>
      <h3 className="mt-1 break-words text-title font-semibold leading-snug text-slate-900">{work.title}</h3>
      <span className={cn('mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-micro font-semibold', stageChip(work.stage))}>
        <span className={cn('h-1.5 w-1.5 rounded-full', STAGE_DOT[work.stage])} aria-hidden />
        {stageWord(work.stage)}
      </span>
      <div className="mt-3">
        <button
          type="button"
          data-workmap-open-initiative={work.itemId}
          onClick={() => onOpenInitiative(work.itemId)}
          title={`Open ${work.title} in its full drawer`}
          className="tap inline-flex h-8 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 text-micro font-semibold text-indigo-800 transition hover:border-indigo-300 hover:bg-indigo-100"
        >
          <PanelRight size={13} aria-hidden /> Open initiative
        </button>
      </div>
      <div data-workmap-involved className="mt-4">
        <InitiativeInvolvement
          itemId={work.itemId}
          graph={deliveryGraph}
          users={users}
          model={model}
          headingLevel="h4"
          onSelectPerson={(personId) => onSelect(`person:${personId}`)}
          selectablePersonIds={selectable}
        />
      </div>
      {dependencyNodesWaitedOn(map, work.id).length > 0 && (
        <section data-workmap-work-dependencies={work.itemId} className="mt-4">
          <h4 className="text-micro font-semibold uppercase tracking-wide text-slate-600">Waits on</h4>
          <div className="mt-1.5 space-y-1.5">
            {dependencyNodesWaitedOn(map, work.id).map((node) => (
              <DependencyRow
                key={node.id}
                node={node}
                selectedId={null}
                onSelect={onSelect}
                onOpen={onOpenDependency}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

function PersonInspector({
  person,
  map,
  graph,
  onSelect,
  selectedId,
}: {
  person: WorkMapPersonNode
  map: ReturnType<typeof buildWorkMap>
  graph: Parameters<typeof buildBoardModel>[0]
  onSelect: (id: string) => void
  selectedId: string | null
}) {
  const work = useMemo(() => workOfPerson(map, person.id), [map, person.id])
  const model = useMemo(() => buildBoardModel(graph), [graph])
  // Only live work placed on this board belongs to the map — archived cards and cards on another
  // board never leak in through a decomposition edge.
  const liveOnBoard = useMemo(() => {
    const placed = new Set(
      graph.placements
        .filter(
          (placement) =>
            placement.boardId === map.boardId &&
            isDeliveryWorkStage(effectiveStage(graph.lanes, placement.laneId)),
        )
        .map((placement) => placement.itemId),
    )
    return new Set(graph.items.filter((item) => !item.archived && placed.has(item.id)).map((item) => item.id))
  }, [graph.items, graph.placements, graph.lanes, map.boardId])
  // The same derived involvement the initiative inspector reads, pivoted around this person:
  // every connected initiative with the work beneath it they carry — direct ownership and the
  // descendant items assigned to them, in decomposition order.
  const groups = useMemo(
    () =>
      work.map((node) => {
        if (node.kind === 'discovery') return { work: node, direct: false, items: [] as typeof graph.items }
        const involvement = initiativeInvolvement(node.itemId, graph)
        const entry = involvement.people.find((candidate) => candidate.personId === person.personId)
        return {
          work: node,
          direct: entry?.direct ?? false,
          items: (entry?.items ?? []).filter((item) => liveOnBoard.has(item.id)),
        }
      }),
    [graph, liveOnBoard, person.personId, work],
  )
  return (
    <div>
      <p className="text-micro font-semibold uppercase tracking-wide text-slate-600">Selected person</p>
      <div className="mt-2 flex items-center gap-2.5">
        <PersonAvatar user={personUser(person)} gone={person.gone} className="h-10 w-10" />
        <div className="min-w-0">
          <h3 className="truncate text-title font-semibold text-slate-900">{person.name}</h3>
          <p data-person-work-count className="text-micro text-slate-600">
            {work.length} {work.length === 1 ? 'connection' : 'connections'}
          </p>
        </div>
      </div>
      <h4 className="mt-4 text-micro font-semibold uppercase tracking-wide text-slate-600">
        Working on <span className="ml-1 rounded-full bg-slate-100 px-1.5 font-semibold tabular-nums">{work.length}</span>
      </h4>
      {work.length === 0 ? (
        <p className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-meta text-slate-600">
          No live initiative or Discovery work is connected to this person.
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {groups.map(({ work: node, direct, items }) => {
            const selected = selectedId === node.id
            const discovery = node.kind === 'discovery'
            const groupKey = discovery ? 'discovery' : node.itemId
            return (
              <li
                key={node.id}
                data-inspector-work-group={groupKey}
                data-inspector-discovery={discovery ? 'true' : undefined}
                className={cn(
                  'overflow-hidden rounded-xl border bg-surface shadow-sm transition',
                  selected
                    ? 'border-indigo-300 ring-2 ring-indigo-200'
                    : discovery
                      ? 'border-dashed border-amber-400'
                      : 'border-slate-200',
                )}
              >
                <button
                  type="button"
                  data-inspector-work={groupKey}
                  onClick={() => onSelect(node.id)}
                  title={`Select ${node.title}`}
                  aria-pressed={selected}
                  className={cn(
                    'tap flex w-full items-center gap-2 px-2.5 py-2 text-left text-meta transition',
                    selected ? 'bg-indigo-50 text-indigo-800' : 'text-slate-700 hover:bg-indigo-50/40',
                  )}
                >
                  {discovery ? (
                    <span
                      className="grid h-5 w-5 shrink-0 place-items-center rounded-md bg-amber-100 text-amber-800 ring-1 ring-amber-300"
                      aria-hidden
                    >
                      <Lightbulb size={12} />
                    </span>
                  ) : (
                    <span className={cn('grid h-5 w-5 shrink-0 place-items-center rounded-md', STAGE_PILL[node.stage])} aria-hidden>
                      <span className={cn('h-1.5 w-1.5 rounded-full', STAGE_DOT[node.stage])} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{node.title}</span>
                    <span className="block text-micro text-slate-600">
                      {discovery
                        ? `${node.options.length} live ${node.options.length === 1 ? 'option' : 'options'}`
                        : stageWord(node.stage)}
                    </span>
                  </span>
                  {direct && (
                    <span
                      data-inspector-direct
                      title="Assigned directly to this initiative"
                      className="shrink-0 rounded-full bg-indigo-50 px-1.5 py-px text-micro font-semibold text-indigo-700 ring-1 ring-indigo-200"
                    >
                      Direct
                    </span>
                  )}
                </button>
                {!discovery && items.length > 0 && (
                  <ul
                    data-inspector-person-work={node.itemId}
                    className="space-y-0.5 border-t border-slate-100 px-3 py-2"
                  >
                    {items.map((item) => {
                      const bucket = model.rollup.get(item.id)?.bucket ?? 'backlog'
                      return (
                        <li
                          key={item.id}
                          data-inspector-work-item={item.id}
                          className="flex min-w-0 items-center gap-1.5 text-micro text-slate-700"
                        >
                          <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', BUCKET_DOT[bucket])} aria-hidden />
                          <span className="sr-only">{STAGE_LABELS[bucket]}: </span>
                          <span className="min-w-0 truncate" title={item.title}>
                            {item.title}
                          </span>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}
      <p className="mt-4 text-micro leading-snug text-slate-600">
        <strong className="font-semibold text-slate-700">Direct</strong> marks an initiative assigned to this
        person; the work beneath lists their live cards under it. Counts include <strong className="font-semibold text-slate-700">Discovery</strong> as one
        group when the person is assigned to live discovery options.
      </p>
    </div>
  )
}

function WorkMapList({
  map,
  query,
  matches,
  selectedId,
  onSelect,
  onOpenDependency,
}: {
  map: ReturnType<typeof buildWorkMap>
  query: string
  matches: ReturnType<typeof matchWorkMap>
  selectedId: string | null
  onSelect: (id: string) => void
  onOpenDependency: (itemId: string) => void
}) {
  const people = new Map(map.people.map((person) => [person.id, person]))
  const visible = map.initiatives
    .map((work) => {
      const peopleOn = peopleOnWork(map, work.id)
      const dependencies = work.kind === 'discovery' ? [] : dependenciesOfWork(map, work.id)
      const workMatch = !matches || matches.workNodeIds.has(work.id)
      const matchingPeople = matches ? peopleOn.filter((person) => matches.personNodeIds.has(person.id)) : peopleOn
      const matchingDependencies = matches
        ? dependencies.filter((node) => matches.dependencyNodeIds.has(node.id))
        : dependencies
      const dependencyMatch = Boolean(matches && matchingDependencies.length > 0)
      if (matches && !workMatch && matchingPeople.length === 0 && !dependencyMatch) return null
      return {
        work,
        people: workMatch && query ? peopleOn : matchingPeople,
        dependencies: workMatch || !matches ? dependencies : matchingDependencies,
        dependencyMatch,
      }
    })
    .filter(
      (entry): entry is {
        work: WorkMapWorkNode
        people: WorkMapPersonNode[]
        dependencies: WorkMapDependencyNode[]
        dependencyMatch: boolean
      } => Boolean(entry),
    )
    .sort((a, b) => Number(b.work.kind === 'discovery') - Number(a.work.kind === 'discovery'))

  if (visible.length === 0) {
    return (
      <div data-workmap-list-empty className="m-3 grid flex-1 place-items-center rounded-xl border border-dashed border-slate-300 bg-surface p-6 text-center">
        <p className="text-meta text-slate-600">No initiatives, Discovery work or people match this search.</p>
      </div>
    )
  }

  return (
    <div data-workmap-list className="m-3 min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-300 bg-surface p-4">
      <div className="grid gap-3 md:grid-cols-2">
        {visible.map(({ work, people: workPeople, dependencies, dependencyMatch }) => {
          const workMatch = matches?.workNodeIds.has(work.id)
          const workSelected = selectedId === work.id
          const personList = (
            <ul className="mt-3 space-y-1 border-t border-slate-100 pt-2">
              {workPeople.length === 0 ? (
                <li className="text-micro text-slate-600">No one assigned yet</li>
              ) : (
                workPeople.map((person) => {
                  const personSelected = selectedId === person.id
                  const match = matches?.personNodeIds.has(person.id)
                  return (
                    <li key={person.id}>
                      <button
                        type="button"
                        data-workmap-list-person={person.personId}
                        onClick={() => onSelect(person.id)}
                        aria-pressed={personSelected}
                        className={cn(
                          'tap flex w-full items-center gap-2 rounded-md px-1 py-1 text-left text-micro transition',
                          personSelected
                            ? 'bg-indigo-100 font-semibold text-indigo-800'
                            : 'text-slate-700 hover:bg-slate-100',
                          matches && !match && !workMatch && 'opacity-40',
                        )}
                      >
                        <PersonAvatar user={personUser(person)} gone={person.gone} small />
                        <span className="min-w-0 flex-1 truncate">{person.name}</span>
                        <span className="shrink-0 text-slate-600">
                          {people.get(person.id)?.workNodeIds.length ?? 0}
                        </span>
                      </button>
                    </li>
                  )
                })
              )}
            </ul>
          )
          const workKey = work.kind === 'discovery' ? map.boardId : work.itemId
          const dependencyList = dependencies.length > 0 && (
            <div data-workmap-list-dependencies={workKey} className="mt-3 border-t border-rose-200/70 pt-2">
              <p className="text-micro font-semibold uppercase tracking-wide text-rose-700">Depends on</p>
              <div className="mt-1.5 space-y-1.5">
                {dependencies.map((node) => (
                  <DependencyRow
                    key={node.id}
                    node={node}
                    selectedId={selectedId}
                    onSelect={onSelect}
                    onOpen={onOpenDependency}
                  />
                ))}
              </div>
            </div>
          )
          if (work.kind === 'discovery') {
            const options = work.options.length
            return (
              <article
                key={work.id}
                data-workmap-list-discovery={map.boardId}
                className={cn(
                  'rounded-xl border-2 border-dashed p-3 transition md:col-span-2',
                  workSelected
                    ? 'border-indigo-400 bg-indigo-50/40 ring-2 ring-indigo-200'
                    : 'border-amber-400 bg-amber-50/60',
                  matches && !workMatch && workPeople.length === 0 && 'opacity-40',
                )}
              >
                <button
                  type="button"
                  onClick={() => onSelect(work.id)}
                  aria-pressed={workSelected}
                  className="tap flex min-w-0 w-full items-start gap-2 text-left"
                >
                  <span
                    className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800"
                    aria-hidden
                  >
                    <Lightbulb size={15} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-title font-semibold leading-snug text-amber-950">Discovery</span>
                    <span className="mt-0.5 block text-micro text-amber-800">
                      {workPeople.length} {workPeople.length === 1 ? 'person' : 'people'} · {options} live{' '}
                      {options === 1 ? 'option' : 'options'}
                    </span>
                  </span>
                </button>
                <ul
                  data-workmap-list-discovery-people
                  className="mt-3 grid gap-1 border-t border-amber-200/70 pt-2 sm:grid-cols-2"
                >
                  {workPeople.map((person) => {
                    const personSelected = selectedId === person.id
                    const match = matches?.personNodeIds.has(person.id)
                    return (
                      <li key={person.id}>
                        <button
                          type="button"
                          data-workmap-list-person={person.personId}
                          onClick={() => onSelect(person.id)}
                          aria-pressed={personSelected}
                          className={cn(
                            'tap flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-micro transition',
                            personSelected
                              ? 'bg-indigo-100 font-semibold text-indigo-800'
                              : 'text-amber-950 hover:bg-amber-100/70',
                            matches && !match && !workMatch && 'opacity-40',
                          )}
                        >
                          <PersonAvatar user={personUser(person)} gone={person.gone} small />
                          <span className="min-w-0 flex-1 truncate">{person.name}</span>
                          <span className="shrink-0 text-amber-800">
                            {people.get(person.id)?.workNodeIds.length ?? 0}
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              </article>
            )
          }
          return (
            <article
              key={work.id}
              data-workmap-list-work={work.itemId}
              className={cn(
                'rounded-xl border p-3 transition',
                workSelected ? 'border-indigo-400 bg-indigo-50/40 ring-2 ring-indigo-200' : 'border-slate-200 bg-surface',
                matches && !workMatch && workPeople.length === 0 && !dependencyMatch && 'opacity-40',
              )}
            >
              <div className="flex items-start gap-2">
                <button
                  type="button"
                  onClick={() => onSelect(work.id)}
                  aria-pressed={workSelected}
                  className="tap flex min-w-0 flex-1 items-start gap-2 text-left"
                >
                  <span className={cn('mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md', stageChip(work.stage))} aria-hidden>
                    <span className={cn('h-1.5 w-1.5 rounded-full', STAGE_DOT[work.stage])} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-meta font-semibold leading-snug text-slate-800">{work.title}</span>
                    <span className="mt-0.5 block text-micro text-slate-600">
                      {stageWord(work.stage)} · {peopleOnWork(map, work.id).length}{' '}
                      {peopleOnWork(map, work.id).length === 1 ? 'person' : 'people'}
                    </span>
                  </span>
                </button>
              </div>
              {personList}
              {dependencyList}
            </article>
          )
        })}
      </div>
    </div>
  )
}

function WorkMapCanvas({
  map,
  layout,
  matches,
  query,
  selectedId,
  related,
  onSelect,
  onClear,
}: {
  map: ReturnType<typeof buildWorkMap>
  layout: ReturnType<typeof layoutWorkMap>
  matches: ReturnType<typeof matchWorkMap>
  query: string
  selectedId: string | null
  related: Set<string>
  onSelect: (id: string) => void
  onClear: () => void
}) {
  const coarse = useCoarsePointer()
  const minScale = coarse ? 0.58 : MIN_SCALE
  const viewportRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const transformRef = useRef<Transform>({ x: 0, y: 0, scale: 1 })
  const fitRef = useRef(true)
  const edgeShapes = useMemo(
    () =>
      new Map(
        [...map.edges, ...map.dependencyEdges].map((edge) => [edge.id, workMapEdgeShape(layout, edge)] as const),
      ),
    [layout, map.edges, map.dependencyEdges],
  )
  const [transform, setTransformState] = useState<Transform>({ x: 0, y: 0, scale: 1 })
  const [animateTransform, setAnimateTransform] = useState(false)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const panRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null)
  const pinchRef = useRef<{
    distance: number
    scale: number
    mx: number
    my: number
    worldX: number
    worldY: number
  } | null>(null)

  const setTransform = useCallback((next: Transform) => {
    transformRef.current = next
    setTransformState(next)
  }, [])

  // A pointer pan or pinch writes the transform straight to the stage rather than through React:
  // one inline transform keeps the graph under the pointer without re-rendering every node and
  // edge on each move. The final position is committed to state when the gesture ends.
  const previewTransform = useCallback((next: Transform) => {
    transformRef.current = next
    const stage = stageRef.current
    if (stage) stage.style.transform = `translate(${next.x}px, ${next.y}px) scale(${next.scale})`
  }, [])

  const fitMap = useCallback(() => {
    const element = viewportRef.current
    if (!element) return
    const width = element.clientWidth
    const height = element.clientHeight
    if (width <= 0 || height <= 0) return
    const scale = clamp(
      Math.min((width - 24) / layout.width, (height - 24) / layout.height),
      minScale,
      1.3,
    )
    const scaledWidth = layout.width * scale
    const scaledHeight = layout.height * scale
    setTransform({
      scale,
      // If the touch floor makes the graph wider than a phone, begin at the left edge so the
      // pan gesture reveals the rest rather than clipping both sides.
      x: scaledWidth <= width - 24 ? (width - scaledWidth) / 2 : 12,
      y: scaledHeight <= height - 24 ? (height - scaledHeight) / 2 : 12,
    })
    fitRef.current = true
  }, [layout.height, layout.width, minScale, setTransform])

  const zoomAt = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      const element = viewportRef.current
      if (!element) return
      const rect = element.getBoundingClientRect()
      const current = transformRef.current
      const cx = clientX === undefined ? rect.width / 2 : clientX - rect.left
      const cy = clientY === undefined ? rect.height / 2 : clientY - rect.top
      const scale = clamp(current.scale * factor, minScale, MAX_SCALE)
      const worldX = (cx - current.x) / current.scale
      const worldY = (cy - current.y) / current.scale
      fitRef.current = false
      setTransform({ scale, x: cx - worldX * scale, y: cy - worldY * scale })
    },
    [minScale, setTransform],
  )

  useLayoutEffect(() => {
    const element = viewportRef.current
    if (!element) return
    fitMap()
    const observer = new ResizeObserver(() => {
      if (fitRef.current) fitMap()
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [fitMap])

  // The first fit must appear in place rather than easing from the untransformed origin. Enable
  // the transform transition only after that initial fitted frame has painted.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setAnimateTransform(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const element = viewportRef.current
    if (!element) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      const factor = Math.exp(-event.deltaY * 0.0015)
      zoomAt(factor, event.clientX, event.clientY)
    }
    element.addEventListener('wheel', onWheel, { passive: false })
    return () => element.removeEventListener('wheel', onWheel)
  }, [zoomAt])

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    const secondaryMouse = event.pointerType === 'mouse' && event.button === 2
    if (secondaryMouse) event.preventDefault()
    if (!secondaryMouse && (event.target as Element).closest('button')) return
    const element = viewportRef.current
    if (!element) return
    // Direct manipulation must not ease behind the pointer: suspend the transform transition for
    // the length of the gesture and restore it when the last pointer lifts.
    if (stageRef.current) stageRef.current.style.transition = 'none'
    element.setPointerCapture(event.pointerId)
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const current = transformRef.current
    if (pointers.current.size === 1) {
      panRef.current = { x: event.clientX, y: event.clientY, tx: current.x, ty: current.y }
      pinchRef.current = null
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()]
      const rect = element.getBoundingClientRect()
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      const cx = (a.x + b.x) / 2 - rect.left
      const cy = (a.y + b.y) / 2 - rect.top
      pinchRef.current = {
        distance,
        scale: current.scale,
        mx: cx,
        my: cy,
        worldX: (cx - current.x) / current.scale,
        worldY: (cy - current.y) / current.scale,
      }
      panRef.current = null
    }
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(event.pointerId)) return
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY })
    const element = viewportRef.current
    if (!element) return
    if (pinchRef.current && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()]
      const rect = element.getBoundingClientRect()
      const distance = Math.hypot(a.x - b.x, a.y - b.y)
      const pinch = pinchRef.current
      const scale = clamp(pinch.scale * (distance / Math.max(1, pinch.distance)), minScale, MAX_SCALE)
      const mx = (a.x + b.x) / 2 - rect.left
      const my = (a.y + b.y) / 2 - rect.top
      fitRef.current = false
      previewTransform({
        scale,
        x: mx - pinch.worldX * scale,
        y: my - pinch.worldY * scale,
      })
      return
    }
    if (panRef.current) {
      const pan = panRef.current
      fitRef.current = false
      previewTransform({ ...transformRef.current, x: pan.tx + event.clientX - pan.x, y: pan.ty + event.clientY - pan.y })
    }
  }

  const endPointer = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!pointers.current.delete(event.pointerId)) return
    if (pointers.current.size === 0) {
      panRef.current = null
      pinchRef.current = null
      if (stageRef.current) stageRef.current.style.transition = ''
      setTransformState({ ...transformRef.current })
    } else if (pointers.current.size === 1) {
      pinchRef.current = null
      const [remaining] = [...pointers.current.values()]
      panRef.current = {
        x: remaining.x,
        y: remaining.y,
        tx: transformRef.current.x,
        ty: transformRef.current.y,
      }
    }
  }

  const edgeActive = (from: string, to: string) => {
    if (selectedId) {
      if (!related.has(from) || !related.has(to)) return false
      if (isDependencySelected) return true
      return selectedId === from || selectedId === to
    }
    if (matches) {
      const matchNode = (id: string) =>
        matches.workNodeIds.has(id) || matches.personNodeIds.has(id) || matches.dependencyNodeIds.has(id)
      return matchNode(from) && matchNode(to)
    }
    return false
  }
  const edgeDim = (from: string, to: string) => {
    if (selectedId) return !edgeActive(from, to)
    if (query && matches) return !edgeActive(from, to)
    return false
  }
  const isDependencySelected = Boolean(selectedId && dependencyNodeOf(map, selectedId))
  const nodeDim = (id: string) => {
    if (selectedId) return !related.has(id)
    if (query && matches) {
      return !(
        matches.workNodeIds.has(id) ||
        matches.personNodeIds.has(id) ||
        matches.dependencyNodeIds.has(id)
      )
    }
    return false
  }
  const nodeMatch = (id: string) =>
    Boolean(
      matches &&
        (matches.workNodeIds.has(id) || matches.personNodeIds.has(id) || matches.dependencyNodeIds.has(id)),
    )

  return (
    <div
      ref={viewportRef}
      data-workmap-canvas
      className="relative m-3 min-h-0 flex-1 touch-none overflow-hidden rounded-xl border border-slate-300 bg-surface [background-image:radial-gradient(var(--color-slate-300)_1px,transparent_1px)] [background-size:18px_18px]"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onContextMenu={(event) => event.preventDefault()}
      onClick={(event) => {
        if ((event.target as Element).closest('[data-workmap-node]')) return
        onClear()
      }}
    >
      <div
        ref={stageRef}
        className={cn(
          'absolute left-0 top-0 origin-top-left',
          animateTransform && 'transition-transform duration-150 ease-out motion-reduce:transition-none',
        )}
        style={{
          width: layout.width,
          height: layout.height,
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
        }}
      >
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-visible"
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
        >
          {map.edges.map((edge) => {
            const active = edgeActive(edge.workNodeId, edge.personNodeId)
            const dim = edgeDim(edge.workNodeId, edge.personNodeId)
            return (
              <path
                key={edge.id}
                data-workmap-edge={edge.id}
                data-workmap-edge-active={active ? 'true' : undefined}
                data-workmap-edge-dim={dim ? 'true' : undefined}
                d={edgeShapes.get(edge.id)?.d ?? ''}
                fill="none"
                strokeWidth={active ? 2.4 : 1.4}
                strokeLinecap="round"
                className={cn(
                  'transition-opacity duration-150 motion-reduce:transition-none',
                  active ? 'stroke-indigo-600 opacity-100' : 'stroke-indigo-300 opacity-60',
                  dim && 'opacity-15',
                )}
              />
            )
          })}
          {map.dependencyEdges.map((edge) => {
            const active = edgeActive(edge.from, edge.to)
            const dim = edgeDim(edge.from, edge.to)
            const shape = edgeShapes.get(edge.id)
            return (
              <g key={edge.id}>
                <path
                  data-workmap-dependency-edge={edge.id}
                  data-workmap-edge-active={active ? 'true' : undefined}
                  data-workmap-edge-dim={dim ? 'true' : undefined}
                  d={shape?.d ?? ''}
                  fill="none"
                  strokeWidth={active ? 2.2 : 1.5}
                  strokeLinecap="round"
                  className={cn(
                    'transition-opacity duration-150 motion-reduce:transition-none',
                    active ? 'stroke-rose-600 opacity-100' : 'stroke-rose-400 opacity-70',
                    dim && 'opacity-15',
                  )}
                />
                {shape?.endArrow && (
                  <WorkMapEdgeArrow
                    edgeId={edge.id}
                    end="end"
                    d={shape.endArrow}
                    tone="rose"
                    active={active}
                    dim={dim}
                    strokeWidth={active ? 2.2 : 1.5}
                  />
                )}
              </g>
            )
          })}
        </svg>

        {map.initiatives.map((work) => {
          const node = layout.nodes[work.id]
          if (!node) return null
          const selected = selectedId === work.id
          const dim = nodeDim(work.id)
          const isMatch = nodeMatch(work.id)
          if (work.kind === 'discovery') {
            const options = work.options.length
            return (
              <button
                key={work.id}
                type="button"
                data-workmap-node="discovery"
                data-workmap-discovery={map.boardId}
                data-workmap-discovery-count={work.personNodeIds.length}
                data-workmap-selected={selected ? 'true' : undefined}
                data-workmap-match={isMatch ? 'true' : undefined}
                data-workmap-dim={dim ? 'true' : undefined}
                aria-pressed={selected}
                title={`Discovery: ${work.personNodeIds.length} ${work.personNodeIds.length === 1 ? 'person' : 'people'}, ${options} live ${options === 1 ? 'option' : 'options'}`}
                onClick={() => onSelect(work.id)}
                style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
                className={cn(
                  'workmap-node workmap-discovery absolute z-[2] flex items-center gap-2.5 rounded-2xl border-2 border-dashed px-3 text-left shadow-sm transition duration-150 motion-reduce:transition-none',
                  selected
                    ? 'border-indigo-500 bg-surface ring-2 ring-indigo-300'
                    : isMatch
                      ? 'border-amber-400 bg-amber-50/80 ring-2 ring-amber-200'
                      : 'border-amber-400 bg-amber-50/70 hover:border-amber-500 hover:bg-amber-50',
                  dim && 'opacity-35',
                )}
              >
                <span
                  className="grid h-9 w-9 shrink-0 place-items-center rounded-xl border border-amber-300 bg-amber-100 text-amber-800"
                  aria-hidden
                >
                  <Lightbulb size={18} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-meta font-bold text-amber-950">Discovery</span>
                  <span className="block truncate text-micro text-amber-800">
                    {options} live {options === 1 ? 'option' : 'options'}
                  </span>
                </span>
                <span className="sr-only">
                  Discovery group, {work.personNodeIds.length} {work.personNodeIds.length === 1 ? 'person' : 'people'},{' '}
                  {options} live {options === 1 ? 'option' : 'options'}
                </span>
                <span
                  aria-hidden="true"
                  className="shrink-0 rounded-full bg-amber-100 px-1.5 py-0.5 text-micro font-bold tabular-nums text-amber-900 ring-1 ring-amber-300"
                  title={`${work.personNodeIds.length} people`}
                >
                  {work.personNodeIds.length}
                </span>
              </button>
            )
          }
          return (
            <button
              key={work.id}
              type="button"
              data-workmap-node="work"
              data-workmap-work={work.itemId}
              data-workmap-selected={selected ? 'true' : undefined}
              data-workmap-match={isMatch ? 'true' : undefined}
              data-workmap-dim={dim ? 'true' : undefined}
              aria-pressed={selected}
              title={`Initiative: ${work.title}, ${stageWord(work.stage)}, ${work.personNodeIds.length} ${work.personNodeIds.length === 1 ? 'person' : 'people'}`}
              onClick={() => onSelect(work.id)}
              style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
              className={cn(
                'workmap-node absolute z-[2] flex items-center gap-2 rounded-xl border bg-surface px-2.5 text-left shadow-sm transition duration-150 motion-reduce:transition-none',
                selected
                  ? 'border-indigo-500 ring-2 ring-indigo-300'
                  : isMatch
                    ? 'border-amber-400 ring-2 ring-amber-200'
                    : 'border-slate-300 hover:border-indigo-300',
                dim && 'opacity-35',
              )}
            >
              <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-lg', STAGE_PILL[work.stage])} aria-hidden>
                <span className={cn('h-2 w-2 rounded-full', STAGE_DOT[work.stage])} />
              </span>
              <span className="min-w-0 flex-1 truncate text-meta font-semibold text-slate-800">{work.title}</span>
              <span className="sr-only">
                , {stageWord(work.stage)}, {work.personNodeIds.length}{' '}
                {work.personNodeIds.length === 1 ? 'person' : 'people'}
              </span>
              <span
                aria-hidden="true"
                className="shrink-0 text-micro tabular-nums text-slate-600"
                title={`${work.personNodeIds.length} people`}
              >
                {work.personNodeIds.length}
              </span>
            </button>
          )
        })}

        {map.dependencies.map((dependency) => {
          const node = layout.nodes[dependency.id]
          if (!node) return null
          const selected = selectedId === dependency.id
          const dim = nodeDim(dependency.id)
          const isMatch = nodeMatch(dependency.id)
          return (
            <button
              key={dependency.id}
              type="button"
              data-workmap-node="dependency"
              data-workmap-dependency={dependency.itemId}
              data-workmap-dependency-unassigned={dependency.unassigned ? 'true' : undefined}
              data-workmap-team={dependency.teamId ?? 'none'}
              data-workmap-selected={selected ? 'true' : undefined}
              data-workmap-match={isMatch ? 'true' : undefined}
              data-workmap-dim={dim ? 'true' : undefined}
              aria-pressed={selected}
              title={`External dependency: ${dependency.title}, ${teamLabel(dependency)}, ${
                dependency.unassigned
                  ? 'Unassigned'
                  : dependency.assignees.map((assignee) => assignee.name).join(', ')
              }`}
              onClick={() => onSelect(dependency.id)}
              style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
              className={cn(
                'workmap-node absolute z-[2] flex flex-col justify-center gap-1 rounded-xl border-2 px-2.5 text-left shadow-sm transition duration-150 motion-reduce:transition-none',
                selected
                  ? 'border-rose-500 bg-rose-50 ring-2 ring-rose-300'
                  : isMatch
                    ? 'border-rose-400 bg-rose-50/80 ring-2 ring-rose-200'
                    : 'border-rose-300 bg-rose-50/50 hover:border-rose-500 hover:bg-rose-50',
                dim && 'opacity-35',
              )}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <Link2 size={12} aria-hidden className="shrink-0 text-rose-700" />
                <span className="min-w-0 flex-1 truncate text-meta font-semibold text-rose-950">{dependency.title}</span>
              </span>
              <span className="flex min-w-0 flex-wrap items-center gap-1">
                <DependencyTeamTag node={dependency} />
                <DependencyAssignment node={dependency} compact />
              </span>
            </button>
          )
        })}

        {map.people.map((person) => {
          const node = layout.nodes[person.id]
          if (!node) return null
          const selected = selectedId === person.id
          const dim = nodeDim(person.id)
          const isMatch = nodeMatch(person.id)
          return (
            <button
              key={person.id}
              type="button"
              data-workmap-node="person"
              data-workmap-person={person.personId}
              data-workmap-selected={selected ? 'true' : undefined}
              data-workmap-match={isMatch ? 'true' : undefined}
              data-workmap-dim={dim ? 'true' : undefined}
              aria-pressed={selected}
              title={`${person.name}, ${person.workNodeIds.length} ${person.workNodeIds.length === 1 ? 'connection' : 'connections'}`}
              onClick={() => onSelect(person.id)}
              style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
              className={cn(
                'workmap-node absolute z-[2] flex flex-col items-center justify-center gap-1 rounded-xl border bg-surface px-1 text-center shadow-sm transition duration-150 motion-reduce:transition-none',
                selected
                  ? 'border-indigo-500 ring-2 ring-indigo-300'
                  : isMatch
                    ? 'border-amber-400 ring-2 ring-amber-200'
                    : 'border-slate-300 hover:border-indigo-300',
                dim && 'opacity-35',
              )}
            >
              <span className="relative">
                <PersonAvatar user={personUser(person)} gone={person.gone} className="h-8 w-8" />
                <span
                  data-workmap-allocation
                  aria-hidden="true"
                  className={cn(
                    'absolute -bottom-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full px-1 text-micro font-bold tabular-nums',
                    person.workNodeIds.length > 1
                      ? 'bg-solid-indigo-600 text-white'
                      : 'bg-solid-slate-500 text-white',
                  )}
                >
                  {person.workNodeIds.length}
                </span>
              </span>
              <span className="max-w-full truncate text-micro font-semibold leading-tight text-slate-700">{person.name}</span>
              <span className="sr-only">
                , {person.workNodeIds.length} {person.workNodeIds.length === 1 ? 'connection' : 'connections'}
              </span>
            </button>
          )
        })}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 z-[4] flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-200 bg-surface/95 px-2.5 py-1.5 text-micro text-slate-600 shadow-md backdrop-blur-sm">
        <span data-workmap-legend="discovery" className="inline-flex items-center gap-1.5">
          <span
            className="grid h-4 w-4 place-items-center rounded border border-dashed border-amber-400 bg-amber-50 text-amber-800"
            aria-hidden
          >
            <Lightbulb size={10} />
          </span>
          Discovery group
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="grid h-4 w-4 place-items-center rounded bg-violet-50 text-violet-800 ring-1 ring-violet-300" aria-hidden>
            <span className="h-1.5 w-1.5 rounded-full bg-solid-violet-600" />
          </span>
          Initiative
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3.5 w-3.5 rounded-full bg-solid-slate-600" aria-hidden />
          Person
        </span>
        <span data-workmap-legend="dependency" className="inline-flex items-center gap-1.5">
          <span className="grid h-4 w-4 place-items-center rounded border border-rose-400 bg-rose-50 text-rose-700" aria-hidden>
            <Link2 size={10} />
          </span>
          External dependency
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0 w-5 border-t-2 border-indigo-400" aria-hidden />
          Works on (direct, via cards or in Discovery)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span data-workmap-legend-line="dependency" className="h-0 w-5 border-t-2 border-rose-500" aria-hidden />
          Depends on (cross-team)
          <span data-workmap-legend-arrow="dependency" aria-hidden className="text-rose-600">
            →
          </span>
        </span>
      </div>

      <div className="absolute right-3 top-3 z-[4] flex items-center gap-1 rounded-lg border border-slate-300 bg-surface/95 p-1 shadow-md backdrop-blur-sm">
        <button
          type="button"
          onClick={() => zoomAt(1 / 1.2)}
          aria-label="Zoom out"
          title="Zoom out"
          className="tap grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <Minus size={14} aria-hidden />
        </button>
        <span data-workmap-zoom className="min-w-10 text-center text-micro font-semibold tabular-nums text-slate-600">
          {Math.round(transform.scale * 100)}%
        </span>
        <button
          type="button"
          onClick={() => zoomAt(1.2)}
          aria-label="Zoom in"
          title="Zoom in"
          className="tap grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <Plus size={14} aria-hidden />
        </button>
        <button
          type="button"
          onClick={fitMap}
          aria-label="Fit map"
          title="Fit map"
          className="tap grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <Maximize2 size={13} aria-hidden />
        </button>
      </div>

      {query && matches && matches.workNodeIds.size === 0 && matches.personNodeIds.size === 0 && (
        <p
          data-workmap-no-match
          className="pointer-events-none absolute left-1/2 top-3 z-[4] -translate-x-1/2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-meta font-medium text-amber-900 shadow-sm"
        >
          No initiatives, Discovery work or people match “{query}”.
        </p>
      )}
      {viewTitle(map)}
    </div>
  )
}

function viewTitle(map: ReturnType<typeof buildWorkMap>) {
  const initiatives = initiativeWorkNodes(map)
  const discovery = discoveryWorkNode(map)
  return (
    <span className="sr-only">
      {initiatives.length} {initiatives.length === 1 ? 'initiative' : 'initiatives'}
      {discovery ? `, ${discovery.personNodeIds.length} in Discovery` : ''}
      {map.dependencies.length > 0 ? `, ${map.dependencies.length} external dependencies` : ''} and {map.people.length}{' '}
      {map.people.length === 1 ? 'person' : 'people'} on this work map.
    </span>
  )
}
