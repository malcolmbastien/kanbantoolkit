import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link2, List, Lock, Map as MapIcon, Maximize2, Minus, PanelRight, Plus, Search, Users, X } from 'lucide-react'
import { STAGE_DOT, stageChip } from '@/lib/colors'
import { STAGE_LABELS } from '@/domain/lanes'
import {
  buildProgramWorkMap,
  dependencyLinkCount,
  matchProgramWorkMap,
  type ProgramWorkMap,
  type ProgramWorkMapEdge,
  type ProgramWorkMapInitiativeNode,
  type ProgramWorkMapTeamNode,
} from '@/domain/programWorkMap'
import { layoutProgramWorkMap, workMapEdgeMarkerPoint, workMapEdgeShape, WORKMAP_DEPENDENCY_MARKER_HEIGHT, WORKMAP_DEPENDENCY_MARKER_WIDTH } from '@/domain/workMapLayout'
import { cn } from '@/lib/utils'
import { useCoarsePointer, usePhone } from '@/lib/viewport'
import { useStore } from '@/store'
import { WorkMapEdgeArrow } from './WorkMapEdgeArrow'

const MIN_SCALE = 0.35
const MAX_SCALE = 2.5
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

interface Transform {
  x: number
  y: number
  scale: number
}

/**
 * The Program Work map: a read-only team-level reading of how teams connect to a program board's
 * own initiatives. Individuals are deliberately excluded; teams are team boards, and connections
 * are contribution and cross-team dependencies.
 */
/**
 * A team pair is one undirected reading: dependencies can run either or both ways between the same
 * two teams, and the map node and inspector treat them as one connection.
 */
function dependencyPairKey(edge: Pick<ProgramWorkMapEdge, 'from' | 'to'>): string {
  return [edge.from, edge.to].sort().join('|')
}

/** Every dependency edge between the same pair of teams, whichever direction and initiative. */
function dependencyEdgesForSelection(map: ProgramWorkMap, selectedDependencyId: string | null): ProgramWorkMapEdge[] {
  if (!selectedDependencyId) return []
  const selected = map.edges.find((edge) => edge.kind === 'dependency' && edge.id === selectedDependencyId)
  if (!selected) return []
  const pair = dependencyPairKey(selected)
  return map.edges.filter((edge) => edge.kind === 'dependency' && dependencyPairKey(edge) === pair)
}

/** The dependency edges between a team pair split by travel direction, in first-seen order. */
function dependencyDirectionGroups(dependencies: ProgramWorkMapEdge[]) {
  const groups = new Map<string, { key: string; from: string; to: string; edges: ProgramWorkMapEdge[] }>()
  for (const edge of dependencies) {
    const key = `${edge.from}->${edge.to}`
    const group = groups.get(key)
    if (group) group.edges.push(edge)
    else groups.set(key, { key, from: edge.from, to: edge.to, edges: [edge] })
  }
  return [...groups.values()]
}

export function ProgramWorkMapView({ boardId }: { boardId: string }) {
  const phone = usePhone()
  const boards = useStore((s) => s.boards)
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const issueTypes = useStore((s) => s.issueTypes)
  const openItem = useStore((s) => s.openItem)
  const selectedItemId = useStore((s) => s.selectedItemId)
  const toggleOpen = (itemId: string, itemBoardId?: string) => {
    if (selectedItemId === itemId) openItem(null)
    else openItem(itemId, itemBoardId)
  }

  const board = boards.find((candidate) => candidate.id === boardId)
  const map = useMemo(
    () =>
      buildProgramWorkMap({
        boardId,
        boards,
        items,
        edges,
        links,
        placements,
        lanes,
        issueTypes,
      }),
    [boardId, boards, items, edges, links, placements, lanes, issueTypes],
  )
  const layout = useMemo(() => layoutProgramWorkMap(map), [map])

  const [view, setView] = useState<'map' | 'list'>(() => (phone ? 'list' : 'map'))
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [selectedDependencyId, setSelectedDependencyId] = useState<string | null>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setSelectedId(null)
    setSelectedDependencyId(null)
    setQuery('')
  }, [boardId])

  const initiativeById = useMemo(() => new Map(map.initiatives.map((node) => [node.id, node])), [map.initiatives])
  const teamById = useMemo(() => new Map(map.teams.map((node) => [node.id, node])), [map.teams])
  const itemsById = useMemo(() => new Map(items.map((item) => [item.id, item])), [items])
  const boardsById = useMemo(() => new Map(boards.map((entry) => [entry.id, entry])), [boards])

  useEffect(() => {
    if (!selectedId) return
    if (!initiativeById.has(selectedId) && !teamById.has(selectedId)) setSelectedId(null)
  }, [initiativeById, selectedId, teamById])
  useEffect(() => {
    if (!selectedDependencyId) return
    if (dependencyEdgesForSelection(map, selectedDependencyId).length === 0) {
      setSelectedDependencyId(null)
    }
  }, [map, selectedDependencyId])

  const matches = useMemo(() => matchProgramWorkMap(map, query), [map, query])
  const trimmedQuery = query.trim()
  const related = useMemo(() => {
    const ids = new Set<string>()
    if (selectedDependencyId) {
      const dependency = dependencyEdgesForSelection(map, selectedDependencyId)[0]
      if (dependency) {
        ids.add(dependency.from)
        ids.add(dependency.to)
      }
      return ids
    }
    if (!selectedId) return ids
    ids.add(selectedId)
    const initiative = map.initiatives.find((node) => node.id === selectedId)
    if (initiative) {
      // A selected program initiative lights its whole delivery and dependency chain.
      for (const edge of map.edges) {
        if (edge.initiativeNodeId !== selectedId) continue
        ids.add(edge.from)
        ids.add(edge.to)
      }
      return ids
    }
    for (const edge of map.edges) {
      if (edge.from === selectedId) ids.add(edge.to)
      if (edge.to === selectedId) ids.add(edge.from)
    }
    return ids
  }, [map.edges, map.initiatives, selectedDependencyId, selectedId])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      const target = event.target as HTMLElement | null
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return
      setSelectedId(null)
      setSelectedDependencyId(null)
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

  const select = (id: string) => {
    setSelectedDependencyId(null)
    setSelectedId((current) => (current === id ? null : id))
  }
  const selectDependency = (id: string) => {
    setSelectedId(null)
    setSelectedDependencyId((current) => {
      const currentPair = dependencyEdgesForSelection(map, current)[0]?.id ?? null
      const nextPair = dependencyEdgesForSelection(map, id)[0]?.id ?? id
      return currentPair === nextPair ? null : nextPair
    })
  }
  // One click completes the whole interaction: map selection changes in the child handler and a
  // work-item open action toggles or switches the card drawer, while any other press dismisses
  // that drawer on the same click rather than on the way down.
  const onWorkMapClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if ((event.target as Element | null)?.closest('[data-workmap-open-dependency], [data-workmap-open-source], [data-workmap-open-initiative], [data-program-open-initiative], [data-program-dependency-source-item], [data-program-dependency-blocker-item]')) return
    if (selectedItemId !== null) openItem(null)
  }
  const empty = map.initiatives.length === 0
  const selectedInitiative = selectedId ? initiativeById.get(selectedId) : undefined
  const selectedTeam = selectedId ? teamById.get(selectedId) : undefined
  const selectedDependencies = dependencyEdgesForSelection(map, selectedDependencyId)
  const selectedDependency = selectedDependencies[0]

  return (
    <div data-workmap data-program-workmap onClick={onWorkMapClick} className="flex h-full min-h-0 flex-col bg-ground text-meta text-slate-700">
      <header className="shrink-0 border-b border-slate-200 bg-surface px-4 py-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-micro font-semibold uppercase tracking-wide text-indigo-700">
              {board?.name ?? 'Program board'} · Work map
            </p>
            <h2 className="mt-0.5 text-heading font-semibold tracking-tight text-slate-900">
              How teams connect to this program
            </h2>
            <p className="mt-1 max-w-2xl text-meta leading-snug text-slate-600">
              The program’s own initiatives and the teams delivering them, with live cross-team dependencies as
              team-to-team connections. People are left out of this reading.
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
                    else {
                      setSelectedId(null)
                      setSelectedDependencyId(null)
                    }
                  }
                  if (event.key === 'Enter') {
                    const first =
                      map.initiatives.find((node) => matches?.initiativeNodeIds.has(node.id))?.id ??
                      map.teams.find((node) => matches?.teamNodeIds.has(node.id))?.id
                    if (first) {
                      setSelectedDependencyId(null)
                      setSelectedId(first)
                    }
                  }
                }}
                placeholder="Find a team or initiative…"
                aria-label="Find a team or initiative"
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
          <strong className="font-semibold tabular-nums text-slate-800">{map.initiatives.length}</strong>{' '}
          {map.initiatives.length === 1 ? 'initiative' : 'initiatives'}
        </span>
        <span aria-hidden>·</span>
        <span data-workmap-count="teams" className="inline-flex items-baseline gap-1">
          <strong className="font-semibold tabular-nums text-slate-800">{map.teams.length}</strong>{' '}
          {map.teams.length === 1 ? 'team' : 'teams'}
        </span>
        <span aria-hidden>·</span>
        <span data-workmap-count="connections" className="inline-flex items-baseline gap-1">
          <strong className="font-semibold tabular-nums text-slate-800">{map.edges.length}</strong>{' '}
          {map.edges.length === 1 ? 'connection' : 'connections'}
        </span>
        <span className="ml-auto inline-flex items-center gap-1 rounded-full border border-slate-200 bg-surface px-2 py-0.5 text-slate-600">
          <Lock size={11} aria-hidden /> Read-only
        </span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto lg:flex-row lg:overflow-hidden">
        <section aria-label="Program Work map" className="flex h-[420px] min-w-0 shrink-0 flex-col lg:h-auto lg:min-h-0 lg:flex-1">
          {empty ? (
            <div
              data-program-workmap-empty
              className="m-3 grid flex-1 place-items-center rounded-xl border border-dashed border-slate-300 bg-surface p-6 text-center"
            >
              <div className="max-w-sm">
                <h3 className="text-title font-semibold text-slate-800">No own initiatives on this program yet</h3>
                <p className="mt-1 text-meta leading-snug text-slate-600">
                  Work on linked boards appears here only when it rolls up beneath an initiative that belongs to
                  this program board.
                </p>
              </div>
            </div>
          ) : view === 'list' ? (
            <ProgramWorkMapList
              map={map}
              matches={matches}
              selectedId={selectedId}
              selectedDependencyId={selectedDependencyId}
              onSelect={select}
              onSelectDependency={selectDependency}
            />
          ) : (
            <ProgramWorkMapCanvas
              map={map}
              layout={layout}
              matches={matches}
              query={trimmedQuery}
              selectedId={selectedId}
              selectedDependencyId={selectedDependencyId}
              related={related}
              onSelect={select}
              onSelectDependency={selectDependency}
              onClear={() => {
                setSelectedId(null)
                setSelectedDependencyId(null)
              }}
            />
          )}
        </section>

        <aside
          data-workmap-inspector
          aria-label="Work map details"
          className="shrink-0 border-t border-slate-300 bg-surface p-4 lg:h-full lg:w-[320px] lg:overflow-y-auto lg:border-l lg:border-t-0"
        >
          {selectedDependency ? (
            <ProgramDependencyInspector
              dependencies={selectedDependencies}
              selectionId={selectedDependencyId}
              itemsById={itemsById}
              boardsById={boardsById}
              initiativeById={initiativeById}
              teamById={teamById}
              onSelectInitiative={select}
              onSelectTeam={select}
              onOpenItem={(itemId) => toggleOpen(itemId)}
            />
          ) : selectedTeam ? (
            <ProgramTeamInspector
              team={selectedTeam}
              map={map}
              initiativeById={initiativeById}
              teamById={teamById}
              selectedId={selectedId}
              selectedDependencyId={selectedDependencyId}
              onSelect={select}
              onSelectDependency={selectDependency}
            />
          ) : selectedInitiative ? (
            <ProgramInitiativeInspector
              initiative={selectedInitiative}
              map={map}
              teamById={teamById}
              selectedId={selectedId}
              selectedDependencyId={selectedDependencyId}
              onSelect={select}
              onSelectDependency={selectDependency}
              onOpenInitiative={(itemId) => toggleOpen(itemId, boardId)}
            />
          ) : (
            <div>
              <p className="text-micro font-semibold uppercase tracking-wide text-slate-600">Program overview</p>
              <p className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-meta leading-snug text-slate-600">
                Select a team or a program initiative to trace how they connect. Click empty space or press Escape to
                clear.
              </p>
              <h3 className="mt-4 text-micro font-semibold uppercase tracking-wide text-slate-600">
                Program initiatives
              </h3>
              {map.initiatives.length === 0 ? (
                <p className="mt-2 text-meta text-slate-600">No own initiatives on this board yet.</p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {map.initiatives.map((node) => (
                    <li key={node.id}>
                      <button
                        type="button"
                        onClick={() => select(node.id)}
                        className="tap flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-left text-meta text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                      >
                        <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STAGE_DOT[node.stage])} aria-hidden />
                        <span className="min-w-0 flex-1 truncate font-medium">{node.title}</span>
                        <span className="shrink-0 text-micro text-slate-600">
                          {node.teamNodeIds.length} {node.teamNodeIds.length === 1 ? 'team' : 'teams'}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {map.teams.length > 0 && (
                <>
                  <h3 className="mt-4 text-micro font-semibold uppercase tracking-wide text-slate-600">Teams</h3>
                  <ul className="mt-2 space-y-1">
                    {map.teams.map((team) => (
                      <li key={team.id}>
                        <button
                          type="button"
                          onClick={() => select(team.id)}
                          className="tap flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-left text-meta text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                        >
                          <Users size={12} aria-hidden className="shrink-0 text-slate-500" />
                          <span className="min-w-0 flex-1 truncate font-medium">{team.name}</span>
                          <span className="shrink-0 text-micro text-slate-600">
                            {team.initiativeNodeIds.length} {team.initiativeNodeIds.length === 1 ? 'initiative' : 'initiatives'}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  )
}

function initiativeTeamRows(map: ProgramWorkMap, initiativeId: string) {
  return map.edges
    .filter((edge) => edge.kind === 'contribution' && edge.to === initiativeId)
    .map((edge) => ({ edge, teamId: edge.from }))
}

function ProgramInitiativeInspector({
  initiative,
  map,
  teamById,
  selectedId,
  selectedDependencyId,
  onSelect,
  onSelectDependency,
  onOpenInitiative,
}: {
  initiative: ProgramWorkMapInitiativeNode
  map: ProgramWorkMap
  teamById: Map<string, ProgramWorkMapTeamNode>
  selectedId: string | null
  selectedDependencyId: string | null
  onSelect: (id: string) => void
  onSelectDependency: (id: string) => void
  onOpenInitiative: (itemId: string) => void
}) {
  const contributions = initiativeTeamRows(map, initiative.id)
  const dependencies = map.edges.filter(
    (edge) => edge.kind === 'dependency' && edge.initiativeNodeId === initiative.id,
  )
  const selectedEdgeIds = new Set(
    dependencyEdgesForSelection(map, selectedDependencyId).map((edge) => edge.id),
  )
  return (
    <div data-program-inspector="initiative" data-program-inspector-initiative={initiative.itemId}>
      <p className="text-micro font-semibold uppercase tracking-wide text-slate-600">Program initiative</p>
      <h3 className="mt-1 break-words text-title font-semibold leading-snug text-slate-900">{initiative.title}</h3>
      <span className={cn('mt-2 inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-micro font-semibold', stageChip(initiative.stage))}>
        <span className={cn('h-1.5 w-1.5 rounded-full', STAGE_DOT[initiative.stage])} aria-hidden />
        {STAGE_LABELS[initiative.stage]}
      </span>
      <div className="mt-3">
        <button
          type="button"
          data-program-open-initiative={initiative.itemId}
          onClick={() => onOpenInitiative(initiative.itemId)}
          title={`Open ${initiative.title} in its full drawer`}
          className="tap inline-flex h-8 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 text-micro font-semibold text-indigo-800 transition hover:border-indigo-300 hover:bg-indigo-100"
        >
          <PanelRight size={13} aria-hidden /> Open initiative
        </button>
      </div>
      <section data-program-initiative-teams={initiative.itemId} className="mt-4">
        <h4 className="text-micro font-semibold uppercase tracking-wide text-slate-600">
          Teams delivering ({contributions.length})
        </h4>
        {contributions.length === 0 ? (
          <p className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-meta text-slate-600">
            No team work below this initiative yet.
          </p>
        ) : (
          <div className="mt-1.5 space-y-1.5">
            {contributions.map(({ edge, teamId }) => {
              const team = teamById.get(teamId)
              if (!team) return null
              const selected = selectedId === team.id
              return (
                <button
                  key={team.id}
                  type="button"
                  data-program-team-row={team.boardId}
                  onClick={() => onSelect(team.id)}
                  aria-pressed={selected}
                  className={cn(
                    'tap flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-meta transition',
                    selected
                      ? 'border-indigo-400 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-200'
                      : 'border-slate-200 bg-surface text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40',
                  )}
                >
                  <Users size={13} aria-hidden className="shrink-0 text-slate-500" />
                  <span className="min-w-0 flex-1 truncate font-semibold">{team.name}</span>
                  <span className="shrink-0 text-micro text-slate-600">
                    {edge.itemIds.length} {edge.itemIds.length === 1 ? 'item' : 'items'}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </section>
      {dependencies.length > 0 && (
        <section data-program-initiative-dependencies={initiative.itemId} className="mt-4">
          <h4 className="text-micro font-semibold uppercase tracking-wide text-rose-700">Team dependencies</h4>
          <ul className="mt-1.5 space-y-1.5">
            {dependencies.map((edge) => {
              const fromTeam = teamById.get(edge.from)
              const toTeam = teamById.get(edge.to)
              return (
                <li key={edge.id}>
                  <button
                    type="button"
                    data-program-dependency-row={edge.id}
                    onClick={() => onSelectDependency(edge.id)}
                    aria-pressed={selectedEdgeIds.has(edge.id)}
                    className={cn(
                      'tap flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-meta transition',
                      selectedEdgeIds.has(edge.id)
                        ? 'border-rose-400 bg-rose-50 text-rose-950 ring-2 ring-rose-200'
                        : 'border-rose-200 bg-rose-50/50 text-slate-700 hover:border-rose-300 hover:bg-rose-50',
                    )}
                  >
                    <Link2 size={12} aria-hidden className="shrink-0 text-rose-700" />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-semibold">{fromTeam?.name ?? 'This initiative'}</span>
                      <span className="mx-1 text-rose-700">depends on</span>
                      <span className="font-semibold">{toTeam?.name ?? 'a team'}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

function ProgramTeamInspector({
  team,
  map,
  initiativeById,
  teamById,
  selectedId,
  selectedDependencyId,
  onSelect,
  onSelectDependency,
}: {
  team: ProgramWorkMapTeamNode
  map: ProgramWorkMap
  initiativeById: Map<string, ProgramWorkMapInitiativeNode>
  teamById: Map<string, ProgramWorkMapTeamNode>
  selectedId: string | null
  selectedDependencyId: string | null
  onSelect: (id: string) => void
  onSelectDependency: (id: string) => void
}) {
  const contributions = map.edges.filter((edge) => edge.kind === 'contribution' && edge.from === team.id)
  const dependsOn = map.edges.filter((edge) => edge.kind === 'dependency' && edge.from === team.id)
  const waitedOnBy = map.edges.filter((edge) => edge.kind === 'dependency' && edge.to === team.id)
  const linkedInitiatives = new Map<string, ProgramWorkMapEdge>()
  for (const edge of contributions) linkedInitiatives.set(edge.initiativeNodeId, edge)
  const groupPairs = (edges: ProgramWorkMapEdge[], keyOf: (edge: ProgramWorkMapEdge) => string) => {
    const groups = new Map<string, { key: string; edges: ProgramWorkMapEdge[] }>()
    for (const edge of edges) {
      const key = keyOf(edge)
      const group = groups.get(key)
      if (group) group.edges.push(edge)
      else groups.set(key, { key, edges: [edge] })
    }
    return [...groups.values()]
  }
  const dependsOnGroups = groupPairs(dependsOn, (edge) => edge.to)
  const waitedOnByGroups = groupPairs(waitedOnBy, (edge) => edge.from)
  const selectedEdgeIds = new Set(
    dependencyEdgesForSelection(map, selectedDependencyId).map((edge) => edge.id),
  )
  return (
    <div data-program-inspector="team" data-program-inspector-team={team.boardId}>
      <p className="text-micro font-semibold uppercase tracking-wide text-slate-600">Team</p>
      <h3 className="mt-1 flex items-center gap-2 break-words text-title font-semibold leading-snug text-slate-900">
        <Users size={16} aria-hidden className="shrink-0 text-slate-500" /> {team.name}
      </h3>
      <section data-program-team-initiatives={team.boardId} className="mt-4">
        <h4 className="text-micro font-semibold uppercase tracking-wide text-slate-600">
          Program initiatives ({linkedInitiatives.size})
        </h4>
        {linkedInitiatives.size === 0 ? (
          <p className="mt-2 rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-meta text-slate-600">
            This team appears only as a dependency team.
          </p>
        ) : (
          <div className="mt-1.5 space-y-1.5">
            {[...linkedInitiatives.entries()].map(([initiativeId, edge]) => {
              const initiative = initiativeById.get(initiativeId)
              if (!initiative) return null
              const selected = selectedId === initiative.id
              return (
                <button
                  key={initiative.id}
                  type="button"
                  data-program-team-initiative-row={initiative.itemId}
                  onClick={() => onSelect(initiative.id)}
                  aria-pressed={selected}
                  className={cn(
                    'tap flex w-full items-start gap-2 rounded-lg border px-2 py-1.5 text-left text-meta transition',
                    selected
                      ? 'border-indigo-400 bg-indigo-50 text-indigo-800 ring-2 ring-indigo-200'
                      : 'border-slate-200 bg-surface text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40',
                  )}
                >
                  <span className={cn('mt-0.5 h-1.5 w-1.5 shrink-0 rounded-full', STAGE_DOT[initiative.stage])} aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{initiative.title}</span>
                    <span className="block text-micro text-slate-600">
                      {edge.itemIds.length} contributing {edge.itemIds.length === 1 ? 'item' : 'items'}
                    </span>
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </section>
      {(dependsOnGroups.length > 0 || waitedOnByGroups.length > 0) && (
        <section data-program-team-dependencies={team.boardId} className="mt-4">
          <h4 className="text-micro font-semibold uppercase tracking-wide text-rose-700">Team dependencies</h4>
          <ul className="mt-1.5 space-y-1.5">
            {dependsOnGroups.map((group) => {
              const targetName = teamById.get(group.key)?.name ?? 'a team'
              const selected = group.edges.some((edge) => selectedEdgeIds.has(edge.id))
              const count = dependencyLinkCount(group.edges)
              return (
                <li key={group.key}>
                  <button
                    type="button"
                    data-program-team-depends-on={group.key.replace('team:', '')}
                    data-program-dependency-count={count}
                    onClick={() => onSelectDependency(group.edges[0].id)}
                    aria-pressed={selected}
                    title={`${count} ${count === 1 ? 'dependency' : 'dependencies'} on ${targetName}`}
                    className={cn(
                      'tap flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-meta transition',
                      selected
                        ? 'border-rose-400 bg-rose-50 text-rose-950 ring-2 ring-rose-200'
                        : 'border-rose-200 bg-rose-50/50 text-slate-700 hover:border-rose-300 hover:bg-rose-50',
                    )}
                  >
                    <Link2 size={12} aria-hidden className="shrink-0 text-rose-700" />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-semibold">Depends on</span> {targetName}
                    </span>
                    <span
                      data-program-dependency-count-badge
                      className="shrink-0 rounded-full bg-rose-100 px-1.5 py-px text-micro font-semibold tabular-nums text-rose-800"
                    >
                      {count}
                    </span>
                  </button>
                </li>
              )
            })}
            {waitedOnByGroups.map((group) => {
              const from = teamById.get(group.key)
              const first = group.edges[0]
              const initiative = initiativeById.get(first.initiativeNodeId)
              const fromLabel = from?.name ?? initiative?.title ?? 'another initiative'
              const selected = group.edges.some((edge) => selectedEdgeIds.has(edge.id))
              const count = dependencyLinkCount(group.edges)
              return (
                <li key={group.key}>
                  <button
                    type="button"
                    data-program-team-waited-on-by={group.key.replace(/^(team|work):/, '')}
                    data-program-dependency-count={count}
                    onClick={() => onSelectDependency(first.id)}
                    aria-pressed={selected}
                    title={`${count} ${count === 1 ? 'dependency' : 'dependencies'} from ${fromLabel}`}
                    className={cn(
                      'tap flex w-full items-center gap-2 rounded-lg border px-2 py-1.5 text-left text-meta transition',
                      selected
                        ? 'border-rose-400 bg-rose-50 text-rose-950 ring-2 ring-rose-200'
                        : 'border-rose-200 bg-rose-50/30 text-slate-700 hover:border-rose-300 hover:bg-rose-50',
                    )}
                  >
                    <Link2 size={12} aria-hidden className="shrink-0 text-rose-600" />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-semibold">Waited on by</span> {fromLabel}
                    </span>
                    <span
                      data-program-dependency-count-badge
                      className="shrink-0 rounded-full bg-rose-100 px-1.5 py-px text-micro font-semibold tabular-nums text-rose-800"
                    >
                      {count}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

function ProgramDependencyInspector({
  dependencies,
  selectionId,
  itemsById,
  boardsById,
  initiativeById,
  teamById,
  onSelectInitiative,
  onSelectTeam,
  onOpenItem,
}: {
  dependencies: ProgramWorkMapEdge[]
  selectionId: string | null
  itemsById: Map<string, import('@/domain/types').Item>
  boardsById: Map<string, import('@/domain/types').Board>
  initiativeById: Map<string, ProgramWorkMapInitiativeNode>
  teamById: Map<string, ProgramWorkMapTeamNode>
  onSelectInitiative: (id: string) => void
  onSelectTeam: (id: string) => void
  onOpenItem: (itemId: string) => void
}) {
  const first = dependencies[0]
  const dependencyId = selectionId ?? first.id
  const directionGroups = dependencyDirectionGroups(dependencies)
  const bothWays = directionGroups.length > 1
  const pairTeamNames = [
    ...new Map(
      dependencies
        .flatMap((dependency) => [dependency.from, dependency.to])
        .map((id) => [id, teamById.get(id)?.name] as const)
        .filter((entry): entry is readonly [string, string] => Boolean(entry[1])),
    ).values(),
  ].sort((a, b) => a.localeCompare(b))
  const firstFromTeam = teamById.get(first.from)
  const firstToTeam = teamById.get(first.to)
  const firstInitiative = initiativeById.get(first.initiativeNodeId)
  const fromLabel = firstFromTeam?.name ?? firstInitiative?.title ?? 'This initiative'
  const toLabel = firstToTeam?.name ?? 'a team'
  const heading = bothWays
    ? `${pairTeamNames[0] ?? fromLabel} and ${pairTeamNames[1] ?? toLabel} depend on each other`
    : `${fromLabel} depends on ${toLabel}`
  return (
    <div data-program-inspector="dependency" data-program-dependency-inspector={dependencyId}>
      <p className="text-micro font-semibold uppercase tracking-wide text-rose-700">Team dependency</p>
      <h3 className="mt-1 break-words text-title font-semibold leading-snug text-slate-900">{heading}</h3>
      {directionGroups.map((direction) => {
        const fromTeam = teamById.get(direction.from)
        const toTeam = teamById.get(direction.to)
        const initiatives = [
          ...new Map(
            direction.edges
              .map((edge) => initiativeById.get(edge.initiativeNodeId))
              .filter((initiative): initiative is ProgramWorkMapInitiativeNode => Boolean(initiative))
              .map((initiative) => [initiative.id, initiative] as const),
          ).values(),
        ]
        const firstGroupInitiative = initiatives[0]
        const fromBoard = fromTeam ? boardsById.get(fromTeam.boardId) : undefined
        const toBoard = toTeam ? boardsById.get(toTeam.boardId) : undefined
        const sourceIds = [...new Set(direction.edges.flatMap((edge) => edge.itemIds))]
        const blockerIds = [...new Set(direction.edges.flatMap((edge) => edge.blockerItemIds ?? []))]
        const sourceItems = sourceIds.map((id) => ({ id, item: itemsById.get(id) })).filter((entry) => entry.item)
        const blockerItems = blockerIds.map((id) => ({ id, item: itemsById.get(id) })).filter((entry) => entry.item)
        const directionFromLabel = fromTeam?.name ?? firstGroupInitiative?.title ?? 'This initiative'
        const waitingOwnerLabel = fromTeam?.name ?? (fromBoard?.name ?? 'Program initiative')
        const blockingOwnerLabel = toTeam?.name ?? (toBoard?.name ?? 'Team')
        return (
          <section
            key={direction.key}
            data-program-dependency-direction={direction.key}
            className="mt-4 rounded-xl border border-rose-200/80 bg-rose-50/25 p-2.5"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              {fromTeam && (
                <button
                  type="button"
                  onClick={() => onSelectTeam(fromTeam.id)}
                  className="tap inline-flex items-center gap-1 rounded-full border border-slate-200 bg-surface px-2 py-0.5 text-micro font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
                >
                  <Users size={11} aria-hidden /> {fromTeam.name}
                </button>
              )}
              <span className="text-micro font-semibold text-rose-700" aria-hidden>
                →
              </span>
              {toTeam && (
                <button
                  type="button"
                  onClick={() => onSelectTeam(toTeam.id)}
                  className="tap inline-flex items-center gap-1 rounded-full border border-rose-200 bg-surface px-2 py-0.5 text-micro font-semibold text-rose-800 transition hover:border-rose-300 hover:bg-rose-50"
                >
                  <Users size={11} aria-hidden /> {toTeam.name}
                </button>
              )}
            </div>
            <p className="mt-1.5 text-meta font-semibold leading-snug text-slate-800">
              {directionFromLabel} <span className="font-normal text-rose-700">depends on</span>{' '}
              {toTeam?.name ?? 'a team'}
            </p>
            {initiatives.length > 0 && (
              <div className="mt-3">
                <p className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                  {initiatives.length === 1 ? 'For program initiative' : 'For program initiatives'}
                </p>
                <div className="mt-1.5 space-y-1.5">
                  {initiatives.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      data-program-dependency-initiative={entry.itemId}
                      onClick={() => onSelectInitiative(entry.id)}
                      className="tap flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-left text-meta text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                    >
                      <span className={cn('h-1.5 w-1.5 shrink-0 rounded-full', STAGE_DOT[entry.stage])} aria-hidden />
                      <span className="min-w-0 flex-1 truncate font-semibold">{entry.title}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
            <section data-program-dependency-waiting={direction.edges[0].id} className="mt-4">
              <h4 className="text-micro font-semibold uppercase tracking-wide text-slate-600">
                Waiting work ({sourceItems.length})
              </h4>
              {sourceItems.length === 0 ? (
                <p className="mt-1.5 rounded-lg border border-dashed border-slate-300 bg-surface p-2.5 text-meta text-slate-600">
                  No live waiting work is recorded for this dependency.
                </p>
              ) : (
                <div className="mt-1.5 space-y-1.5">
                  {sourceItems.map(({ id, item }) => (
                    <button
                      key={id}
                      type="button"
                      data-program-dependency-source-item={id}
                      onClick={() => onOpenItem(id)}
                      title={`Open ${item!.title}`}
                      className="tap flex w-full items-center gap-2 rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-left text-meta text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50/40"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{item!.title}</span>
                        <span className="mt-0.5 block text-micro text-slate-600">{waitingOwnerLabel}</span>
                      </span>
                      <PanelRight size={13} aria-hidden className="shrink-0 text-slate-500" />
                    </button>
                  ))}
                </div>
              )}
            </section>
            <section data-program-dependency-blocking={direction.edges[0].id} className="mt-4">
              <h4 className="text-micro font-semibold uppercase tracking-wide text-rose-700">
                Depends on ({blockerItems.length})
              </h4>
              {blockerItems.length === 0 ? (
                <p className="mt-1.5 rounded-lg border border-rose-200 bg-rose-50/40 p-2.5 text-meta text-slate-600">
                  No work it depends on is recorded for this team dependency.
                </p>
              ) : (
                <div className="mt-1.5 space-y-1.5">
                  {blockerItems.map(({ id, item }) => (
                    <button
                      key={id}
                      type="button"
                      data-program-dependency-blocker-item={id}
                      onClick={() => onOpenItem(id)}
                      title={`Open ${item!.title}`}
                      className="tap flex w-full items-center gap-2 rounded-lg border border-rose-200 bg-rose-50/40 px-2 py-1.5 text-left text-meta text-slate-700 transition hover:border-rose-300 hover:bg-rose-50"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-semibold">{item!.title}</span>
                        <span className="mt-0.5 block text-micro text-slate-600">{blockingOwnerLabel}</span>
                      </span>
                      <PanelRight size={13} aria-hidden className="shrink-0 text-rose-600" />
                    </button>
                  ))}
                </div>
              )}
            </section>
          </section>
        )
      })}
    </div>
  )
}

function ProgramWorkMapList({
  map,
  matches,
  selectedId,
  selectedDependencyId,
  onSelect,
  onSelectDependency,
}: {
  map: ProgramWorkMap
  matches: ReturnType<typeof matchProgramWorkMap>
  selectedId: string | null
  selectedDependencyId: string | null
  onSelect: (id: string) => void
  onSelectDependency: (id: string) => void
}) {
  const teamById = new Map(map.teams.map((team) => [team.id, team]))
  const selectedEdgeIds = new Set(
    dependencyEdgesForSelection(map, selectedDependencyId).map((edge) => edge.id),
  )
  const visible = map.initiatives.filter((initiative) => {
    if (!matches) return true
    if (matches.initiativeNodeIds.has(initiative.id)) return true
    return map.edges.some(
      (edge) =>
        edge.initiativeNodeId === initiative.id &&
        (matches.teamNodeIds.has(edge.from) || matches.teamNodeIds.has(edge.to)),
    )
  })
  if (visible.length === 0) {
    return (
      <div data-workmap-list-empty className="m-3 grid flex-1 place-items-center rounded-xl border border-dashed border-slate-300 bg-surface p-6 text-center">
        <p className="text-meta text-slate-600">No program initiatives or teams match this search.</p>
      </div>
    )
  }
  return (
    <div data-workmap-list className="m-3 min-h-0 flex-1 overflow-y-auto rounded-xl border border-slate-300 bg-surface p-4">
      <div className="grid gap-3 md:grid-cols-2">
        {visible.map((initiative) => {
          const teams = map.edges
            .filter((edge) => edge.kind === 'contribution' && edge.initiativeNodeId === initiative.id)
            .map((edge) => ({ edge, team: teamById.get(edge.from) }))
            .filter((entry): entry is { edge: ProgramWorkMapEdge; team: ProgramWorkMapTeamNode } => Boolean(entry.team))
          const dependencies = map.edges.filter(
            (edge) => edge.kind === 'dependency' && edge.initiativeNodeId === initiative.id,
          )
          const selected = selectedId === initiative.id
          const workMatch = matches?.initiativeNodeIds.has(initiative.id) ?? false
          const teamMatch =
            teams.some(({ team }) => matches?.teamNodeIds.has(team.id)) ||
            dependencies.some(
              (edge) => matches?.teamNodeIds.has(edge.from) || matches?.teamNodeIds.has(edge.to),
            )
          return (
            <article
              key={initiative.id}
              data-program-workmap-list-initiative={initiative.itemId}
              className={cn(
                'rounded-xl border p-3 transition',
                selected ? 'border-indigo-400 bg-indigo-50/40 ring-2 ring-indigo-200' : 'border-slate-200 bg-surface',
                matches && !workMatch && !teamMatch && 'opacity-40',
              )}
            >
              <button
                type="button"
                data-program-workmap-list-open={initiative.itemId}
                onClick={() => onSelect(initiative.id)}
                aria-pressed={selected}
                className="tap flex w-full items-start gap-2 text-left"
              >
                <span className={cn('mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-md', stageChip(initiative.stage))} aria-hidden>
                  <span className={cn('h-1.5 w-1.5 rounded-full', STAGE_DOT[initiative.stage])} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-meta font-semibold leading-snug text-slate-800">{initiative.title}</span>
                  <span className="mt-0.5 block text-micro text-slate-600">
                    {STAGE_LABELS[initiative.stage]} · {teams.length} {teams.length === 1 ? 'team' : 'teams'}
                  </span>
                </span>
              </button>
              <ul data-program-workmap-list-teams={initiative.itemId} className="mt-3 space-y-1 border-t border-slate-100 pt-2">
                {teams.length === 0 ? (
                  <li className="text-micro text-slate-600">No team work beneath this initiative yet.</li>
                ) : (
                  teams.map(({ edge, team }) => (
                    <li key={team.id}>
                      <button
                        type="button"
                        data-program-workmap-list-team={team.boardId}
                        onClick={() => onSelect(team.id)}
                        aria-pressed={selectedId === team.id}
                        className={cn(
                          'tap flex w-full items-center gap-2 rounded-md px-1 py-1 text-left text-micro transition',
                          selectedId === team.id
                            ? 'bg-indigo-100 font-semibold text-indigo-800'
                            : 'text-slate-700 hover:bg-slate-100',
                        )}
                      >
                        <Users size={11} aria-hidden className="shrink-0 text-slate-500" />
                        <span className="min-w-0 flex-1 truncate">{team.name}</span>
                        <span className="shrink-0 text-slate-600">{edge.itemIds.length} items</span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
              {dependencies.length > 0 && (
                <div data-program-workmap-list-dependencies={initiative.itemId} className="mt-2 border-t border-rose-200/70 pt-2">
                  <p className="text-micro font-semibold uppercase tracking-wide text-rose-700">Team dependencies</p>
                  <ul className="mt-1 space-y-1">
                    {dependencies.map((edge) => (
                      <li key={edge.id}>
                        <button
                          type="button"
                          data-program-list-dependency={edge.id}
                          onClick={() => onSelectDependency(edge.id)}
                          aria-pressed={selectedEdgeIds.has(edge.id)}
                          className={cn(
                            'tap flex w-full items-center gap-2 rounded-md px-1 py-1 text-left text-micro transition',
                            selectedEdgeIds.has(edge.id)
                              ? 'bg-rose-100 font-semibold text-rose-950'
                              : 'text-slate-700 hover:bg-rose-50',
                          )}
                        >
                          <Link2 size={11} aria-hidden className="shrink-0 text-rose-700" />
                          <span className="min-w-0 flex-1 truncate">
                            {teamById.get(edge.from)?.name ?? 'Initiative'} → {teamById.get(edge.to)?.name ?? 'team'}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}

function ProgramWorkMapCanvas({
  map,
  layout,
  matches,
  query,
  selectedId,
  selectedDependencyId,
  related,
  onSelect,
  onSelectDependency,
  onClear,
}: {
  map: ProgramWorkMap
  layout: ReturnType<typeof layoutProgramWorkMap>
  matches: ReturnType<typeof matchProgramWorkMap>
  query: string
  selectedId: string | null
  selectedDependencyId: string | null
  related: Set<string>
  onSelect: (id: string) => void
  onSelectDependency: (id: string) => void
  onClear: () => void
}) {
  const coarse = useCoarsePointer()
  const minScale = coarse ? 0.58 : MIN_SCALE
  const viewportRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const transformRef = useRef<Transform>({ x: 0, y: 0, scale: 1 })
  const fitRef = useRef(true)
  const dependencyEdgesByPair = useMemo(() => {
    const groups = new Map<string, ProgramWorkMapEdge[]>()
    for (const edge of map.edges) {
      if (edge.kind !== 'dependency') continue
      const key = dependencyPairKey(edge)
      const group = groups.get(key)
      if (group) group.push(edge)
      else groups.set(key, [edge])
    }
    return groups
  }, [map.edges])
  const drawnEdges = useMemo(() => {
    const seenPairs = new Set<string>()
    return map.edges.filter((edge) => {
      if (edge.kind !== 'dependency') return true
      const pair = dependencyPairKey(edge)
      if (seenPairs.has(pair)) return false
      seenPairs.add(pair)
      return true
    })
  }, [map.edges])
  const edgeShapes = useMemo(
    () =>
      new Map(
        drawnEdges.map((edge) => {
          const shape = workMapEdgeShape(layout, edge)
          const bothWays =
            edge.kind === 'dependency' &&
            Boolean(
              dependencyEdgesByPair
                .get(dependencyPairKey(edge))
                ?.some((other) => other.from === edge.to && other.to === edge.from),
            )
          return [edge.id, { ...shape, bothWays }] as const
        }),
      ),
    [dependencyEdgesByPair, drawnEdges, layout],
  )
  const dependencyMarkers = useMemo(() => {
    const teamById = new Map(map.teams.map((team) => [team.id, team]))
    const groups = new Map<string, { key: string; from: string; to: string; edges: ProgramWorkMapEdge[] }>()
    for (const edge of map.edges) {
      if (edge.kind !== 'dependency') continue
      const key = dependencyPairKey(edge)
      const group = groups.get(key)
      if (group) group.edges.push(edge)
      else groups.set(key, { key, from: edge.from, to: edge.to, edges: [edge] })
    }
    return [...groups.values()]
      .map((group) => {
        const point = workMapEdgeMarkerPoint(
          layout,
          group.edges[0],
          WORKMAP_DEPENDENCY_MARKER_WIDTH,
          WORKMAP_DEPENDENCY_MARKER_HEIGHT,
        )
        if (!point) return undefined
        const initiativeTitleById = new Map(map.initiatives.map((initiative) => [initiative.id, initiative.title]))
        const names = [
          ...new Set(
            [group.from, group.to]
              .map((id) => teamById.get(id)?.name ?? initiativeTitleById.get(id))
              .filter((name): name is string => Boolean(name)),
          ),
        ].sort((a, b) => a.localeCompare(b))
        return {
          ...group,
          point,
          teamNames: names.length > 0 ? names : ['A team', 'a team'],
        }
      })
      .filter((marker): marker is NonNullable<typeof marker> => Boolean(marker))
  }, [layout, map.edges, map.teams])
  const [transform, setTransformState] = useState<Transform>({ x: 0, y: 0, scale: 1 })
  const [animateTransform, setAnimateTransform] = useState(false)
  const pointers = useRef(new Map<number, { x: number; y: number }>())
  const panRef = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null)
  const pinchRef = useRef<{ distance: number; scale: number; mx: number; my: number; worldX: number; worldY: number } | null>(null)

  const setTransform = useCallback((next: Transform) => {
    transformRef.current = next
    setTransformState(next)
  }, [])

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
    const scale = clamp(Math.min((width - 24) / layout.width, (height - 24) / layout.height), minScale, 1.3)
    const scaledWidth = layout.width * scale
    const scaledHeight = layout.height * scale
    setTransform({
      scale,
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

  useEffect(() => {
    const frame = requestAnimationFrame(() => setAnimateTransform(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    const element = viewportRef.current
    if (!element) return
    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      zoomAt(Math.exp(-event.deltaY * 0.0015), event.clientX, event.clientY)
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
      previewTransform({ scale, x: mx - pinch.worldX * scale, y: my - pinch.worldY * scale })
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
      panRef.current = { x: remaining.x, y: remaining.y, tx: transformRef.current.x, ty: transformRef.current.y }
    }
  }

  const selectedInitiative = Boolean(selectedId && map.initiatives.some((node) => node.id === selectedId))
  const selectedDependencies = dependencyEdgesForSelection(map, selectedDependencyId)
  const selectedPair = selectedDependencies[0]
  const selectedPairKey = selectedPair ? dependencyPairKey(selectedPair) : null
  const selectedEdgeIds = new Set(selectedDependencies.map((edge) => edge.id))
  const edgeActive = (edge: ProgramWorkMapEdge) => {
    if (selectedDependencyId) {
      return Boolean(selectedPairKey && edge.kind === 'dependency' && dependencyPairKey(edge) === selectedPairKey)
    }
    if (selectedId) {
      if (!related.has(edge.from) || !related.has(edge.to)) return false
      if (selectedInitiative) return edge.initiativeNodeId === selectedId
      return selectedId === edge.from || selectedId === edge.to
    }
    if (matches) {
      const matchNode = (id: string) => matches.initiativeNodeIds.has(id) || matches.teamNodeIds.has(id)
      return matchNode(edge.from) && matchNode(edge.to)
    }
    return false
  }
  const edgeDim = (edge: ProgramWorkMapEdge) =>
    selectedId || selectedDependencyId || (query && matches) ? !edgeActive(edge) : false
  const nodeDim = (id: string) => {
    if (selectedId || selectedDependencyId) return !related.has(id)
    if (query && matches) return !(matches.initiativeNodeIds.has(id) || matches.teamNodeIds.has(id))
    return false
  }
  const nodeMatch = (id: string) => Boolean(matches && (matches.initiativeNodeIds.has(id) || matches.teamNodeIds.has(id)))

  return (
    <div
      ref={viewportRef}
      data-workmap-canvas
      data-program-workmap-canvas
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
        <svg aria-hidden className="pointer-events-none absolute inset-0 overflow-visible" width={layout.width} height={layout.height} viewBox={`0 0 ${layout.width} ${layout.height}`}>
          {drawnEdges.map((edge) => {
            const active = edgeActive(edge)
            const dim = edgeDim(edge)
            const dependency = edge.kind === 'dependency'
            const shape = edgeShapes.get(edge.id)
            const tone = dependency ? 'rose' : 'indigo'
            const width = active ? 2.4 : 1.5
            return (
              <g key={edge.id}>
                <path
                  data-program-workmap-edge={edge.id}
                  data-program-workmap-edge-kind={edge.kind}
                  data-workmap-edge-active={active ? 'true' : undefined}
                  data-workmap-edge-dim={dim ? 'true' : undefined}
                  d={shape?.d ?? ''}
                  fill="none"
                  strokeWidth={width}
                  strokeLinecap="round"
                  className={cn(
                    'transition-opacity duration-150 motion-reduce:transition-none',
                    dependency
                      ? active
                        ? 'stroke-rose-600 opacity-100'
                        : 'stroke-rose-400 opacity-70'
                      : active
                        ? 'stroke-indigo-600 opacity-100'
                        : 'stroke-indigo-300 opacity-60',
                    dim && 'opacity-15',
                  )}
                />
                {dependency && shape?.bothWays && shape.startArrow && (
                  <WorkMapEdgeArrow
                    edgeId={edge.id}
                    end="start"
                    d={shape.startArrow}
                    tone={tone}
                    active={active}
                    dim={dim}
                    strokeWidth={width}
                  />
                )}
                {dependency && shape?.endArrow && (
                  <WorkMapEdgeArrow
                    edgeId={edge.id}
                    end="end"
                    d={shape.endArrow}
                    tone={tone}
                    active={active}
                    dim={dim}
                    strokeWidth={width}
                  />
                )}
              </g>
            )
          })}
        </svg>

        {dependencyMarkers.map((marker) => {
          const selected = marker.edges.some((edge) => selectedEdgeIds.has(edge.id))
          const active = marker.edges.some((edge) => edgeActive(edge))
          const dim = marker.edges.every((edge) => edgeDim(edge))
          const isMatch = Boolean(matches && active && !selectedId && !selectedDependencyId)
          const count = dependencyLinkCount(marker.edges)
          const pairTeamNames = marker.teamNames.join(' and ')
          const label = `Team dependencies: ${pairTeamNames}${count > 1 ? `, ${count} dependencies` : ''}`
          return (
            <button
              key={marker.key}
              type="button"
              data-workmap-node="dependency"
              data-program-workmap-dependency={`${marker.from}->${marker.to}`}
              data-workmap-selected={selected ? 'true' : undefined}
              data-workmap-match={isMatch ? 'true' : undefined}
              data-workmap-dim={dim ? 'true' : undefined}
              aria-pressed={selected}
              aria-label={label}
              title={label}
              onClick={(event) => {
                event.stopPropagation()
                onSelectDependency(marker.edges[0].id)
              }}
              style={{ left: marker.point.x, top: marker.point.y }}
              className={cn(
                'workmap-node absolute z-[3] flex -translate-x-1/2 -translate-y-1/2 items-center gap-1 rounded-full border-2 bg-surface px-1.5 py-0.5 text-micro font-semibold shadow-sm transition duration-150 motion-reduce:transition-none',
                selected
                  ? 'border-rose-600 bg-rose-50 text-rose-950 ring-2 ring-rose-200'
                  : isMatch
                    ? 'border-amber-400 bg-amber-50 text-amber-900 ring-2 ring-amber-200'
                    : 'border-rose-300 text-rose-800 hover:border-rose-500 hover:bg-rose-50',
                dim && 'opacity-25',
              )}
            >
              <Link2 size={11} aria-hidden className="shrink-0" />
              <span>Dependencies</span>
              {count > 1 && (
                <span
                  data-program-workmap-dependency-count
                  className="rounded-full bg-rose-100 px-1 py-px text-micro font-bold tabular-nums text-rose-900"
                >
                  {count}
                </span>
              )}
            </button>
          )
        })}

        {map.initiatives.map((initiative) => {
          const node = layout.nodes[initiative.id]
          if (!node) return null
          const selected = selectedId === initiative.id
          const dim = nodeDim(initiative.id)
          const isMatch = nodeMatch(initiative.id)
          return (
            <button
              key={initiative.id}
              type="button"
              data-workmap-node="initiative"
              data-workmap-work={initiative.itemId}
              data-workmap-selected={selected ? 'true' : undefined}
              data-workmap-match={isMatch ? 'true' : undefined}
              data-workmap-dim={dim ? 'true' : undefined}
              aria-pressed={selected}
              title={`Program initiative: ${initiative.title}, ${STAGE_LABELS[initiative.stage]}, ${initiative.teamNodeIds.length} ${initiative.teamNodeIds.length === 1 ? 'team' : 'teams'}`}
              onClick={() => onSelect(initiative.id)}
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
              <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-lg', stageChip(initiative.stage))} aria-hidden>
                <span className={cn('h-2 w-2 rounded-full', STAGE_DOT[initiative.stage])} />
              </span>
              <span className="min-w-0 flex-1 truncate text-meta font-semibold text-slate-800">{initiative.title}</span>
              <span aria-hidden className="shrink-0 text-micro tabular-nums text-slate-600">{initiative.teamNodeIds.length}</span>
            </button>
          )
        })}

        {map.teams.map((team) => {
          const node = layout.nodes[team.id]
          if (!node) return null
          const selected = selectedId === team.id
          const dim = nodeDim(team.id)
          const isMatch = nodeMatch(team.id)
          return (
            <button
              key={team.id}
              type="button"
              data-workmap-node="team"
              data-workmap-team={team.boardId}
              data-workmap-selected={selected ? 'true' : undefined}
              data-workmap-match={isMatch ? 'true' : undefined}
              data-workmap-dim={dim ? 'true' : undefined}
              aria-pressed={selected}
              title={`${team.name}, ${team.initiativeNodeIds.length} ${team.initiativeNodeIds.length === 1 ? 'initiative' : 'initiatives'}`}
              onClick={() => onSelect(team.id)}
              style={{ left: node.x, top: node.y, width: node.width, height: node.height }}
              className={cn(
                'workmap-node absolute z-[2] flex flex-col items-center justify-center gap-1 rounded-xl border bg-surface px-2 text-center shadow-sm transition duration-150 motion-reduce:transition-none',
                selected
                  ? 'border-indigo-500 ring-2 ring-indigo-300'
                  : isMatch
                    ? 'border-amber-400 ring-2 ring-amber-200'
                    : 'border-slate-300 hover:border-indigo-300',
                dim && 'opacity-35',
              )}
            >
              <span className="grid h-6 w-6 place-items-center rounded-lg bg-slate-100 text-slate-600" aria-hidden>
                <Users size={13} />
              </span>
              <span className="max-w-full truncate text-micro font-semibold leading-tight text-slate-700">{team.name}</span>
              <span className="text-micro tabular-nums text-slate-500">{team.initiativeNodeIds.length}</span>
            </button>
          )
        })}
      </div>

      <div className="pointer-events-none absolute bottom-3 left-3 z-[4] flex max-w-[calc(100%-1.5rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-lg border border-slate-200 bg-surface/95 px-2.5 py-1.5 text-micro text-slate-600 shadow-md backdrop-blur-sm">
        <span className="inline-flex items-center gap-1.5">
          <span className="grid h-4 w-4 place-items-center rounded bg-slate-100 text-slate-600" aria-hidden>
            <Users size={10} />
          </span>
          Team
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="grid h-4 w-4 place-items-center rounded bg-violet-50 text-violet-800 ring-1 ring-violet-300" aria-hidden>
            <span className="h-1.5 w-1.5 rounded-full bg-solid-violet-600" />
          </span>
          Program initiative
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-0 w-5 border-t-2 border-indigo-400" aria-hidden />
          Contributes
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span data-workmap-legend-line="dependency" className="h-0 w-5 border-t-2 border-rose-500" aria-hidden />
          Depends on
          <span data-workmap-legend-arrow="dependency" aria-hidden className="text-rose-600">
            →
          </span>
        </span>
      </div>

      <div className="absolute right-3 top-3 z-[4] flex items-center gap-1 rounded-lg border border-slate-300 bg-surface/95 p-1 shadow-md backdrop-blur-sm">
        <button type="button" onClick={() => zoomAt(1 / 1.2)} aria-label="Zoom out" title="Zoom out" className="tap grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
          <Minus size={14} aria-hidden />
        </button>
        <span data-workmap-zoom className="min-w-10 text-center text-micro font-semibold tabular-nums text-slate-600">
          {Math.round(transform.scale * 100)}%
        </span>
        <button type="button" onClick={() => zoomAt(1.2)} aria-label="Zoom in" title="Zoom in" className="tap grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
          <Plus size={14} aria-hidden />
        </button>
        <button type="button" onClick={fitMap} aria-label="Fit map" title="Fit map" className="tap grid h-7 w-7 place-items-center rounded-md text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
          <Maximize2 size={13} aria-hidden />
        </button>
      </div>

      {query && matches && matches.initiativeNodeIds.size === 0 && matches.teamNodeIds.size === 0 && (
        <p data-workmap-no-match className="pointer-events-none absolute left-1/2 top-3 z-[4] -translate-x-1/2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-meta font-medium text-amber-900 shadow-sm">
          No program initiatives or teams match “{query}”.
        </p>
      )}
    </div>
  )
}

