import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { ChevronDown, ChevronRight, ChevronUp, CopyPlus, ExternalLink, MoreHorizontal, Plus, Target, Trash2, TriangleAlert, X } from 'lucide-react'
import { PortfolioObjectiveHealth, PortfolioPeriodSummary } from './PortfolioPeriodSummary'
import { isInitiativeItem, objectiveInitiatives } from '@/domain/board'
import { HEALTH_META } from '@/domain/health'
import { STAGE_LABELS } from '@/domain/lanes'
import { initiativeWarningReading, objectiveInitiativeRows, objectiveInitiativeStatus, periodPortfolioSummary, portfolioHeatmap, type ObjectiveInitiativeRow } from '@/domain/portfolio'
import { lineageOf, okrCoverage, type Graph } from '@/domain/derive'
import { focusPeriod, periodById, periodProgress, periodRank, periodsInOrder } from '@/domain/periods'
import { splitKeyResultTitle } from '@/domain/keyResultDisplay'
import { stageChip } from '@/lib/colors'
import { BAND_STYLES } from './BandBadge'
import { PersonAvatar } from './PersonAvatar'
import { StageProgressBar, stageCountsOf } from './StageProgressBar'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { useMay } from '@/lib/permissions'
import { ItemPicker } from './ItemPicker'
import { PeriodPicker } from './PeriodPicker'
import type { Item, Objective } from '@/domain/types'

// The Add objective bar is only drawn while editing objectives, so it loads when that mode is
// entered rather than with the board's first paint.
const PeriodToolbar = lazy(() => import('./PeriodToolbar').then((module) => ({ default: module.PeriodToolbar })))

const INSPECTOR_NO_COVERAGE = 'bg-amber-50 text-amber-800 ring-amber-300'

/**
 * The Strategy map — a portfolio board's surface, and the portfolio's own initiatives flow.
 *
 * An objective is not a report on the work; it is *where the work is read from*. So each objective
 * heads its own **initiatives workflow** — this board's own typed columns, exactly the flow the
 * team boards show, narrowed to the initiatives mapped to it. The connection is
 * containment: an initiative appears under the objective it is attributed to, in the column its
 * own work puts it in, with the progress and health it has everywhere else. Move it between cells
 * on its own board and it moves here; map it to another objective and it appears there too, because
 * attribution is a relation and not a container.
 *
 * The coverage gap is first-class and inline: an objective no initiative serves says so in words
 * instead of drawing four empty columns. A portfolio reads only the initiatives mapped to its
 * objectives; nothing comes in through a board link. Mapped initiatives are read as one row per
 * initiative, each with its own stage badge and expandable rolled-up issues, never filed under
 * status groups.
 *
 * Attribution edges are the same ones the portfolio board edits ("one relation, two homes"). With
 * `objective.write`, each objective maps eligible root initiatives directly in read mode;
 * **Edit objectives** switches the same right-hand panel to plain fields for the selected
 * objective's title, description, key results, period and ordering while the rail and period
 * summary stay in place. A mapped initiative is unmapped from the drawer's Parent selector, not
 * from this card.
 * Parent relationships stay on the initiative's own board. An objective has no score of its own:
 * how far along it is comes from the work that serves it, and it is due when its period ends
 * rather than on a date somebody typed for it.
 */
export function StrategyMap({
  boardId,
  editing = false,
  selectedPeriodId,
  onSelectPeriod,
}: {
  boardId: string
  editing?: boolean
  selectedPeriodId?: string
  onSelectPeriod: (id: string) => void
}) {
  const items = useStore((s) => s.items)
  const storedEdges = useStore((s) => s.edges)
  const placements = useStore((s) => s.placements)
  const issueTypes = useStore((s) => s.issueTypes)
  const links = useStore((s) => s.links)
  const lanes = useStore((s) => s.lanes)
  const storedObjectives = useStore((s) => s.objectives)
  const storedPeriods = useStore((s) => s.periods)
  const storedKeyResults = useStore((s) => s.keyResults)
  const objectiveDraft = useStore((s) => s.objectiveDraft)
  const objectiveFocusId = useStore((s) => s.objectiveFocusId)
  const focusObjective = useStore((s) => s.focusObjective)
  const boards = useStore((s) => s.boards)
  const users = useStore((s) => s.users)
  const setAttribution = useStore((s) => s.setAttribution)
  const selectBoard = useStore((s) => s.selectBoard)
  const openCardMenu = useStore((s) => s.openCardMenu)
  const updateObjective = useStore((s) => s.updateObjective)
  const moveObjective = useStore((s) => s.moveObjective)
  const moveObjectiveToPeriod = useStore((s) => s.moveObjectiveToPeriod)
  const copyObjectiveToPeriod = useStore((s) => s.copyObjectiveToPeriod)
  const removeObjective = useStore((s) => s.removeObjective)
  const addKeyResult = useStore((s) => s.addKeyResult)
  const updateKeyResult = useStore((s) => s.updateKeyResult)
  const removeKeyResult = useStore((s) => s.removeKeyResult)
  const may = useMay()
  const boardArchived = Boolean(boards.find((b) => b.id === boardId)?.archived)
  const canMap = may('objective.write') && !boardArchived
  const [krDraft, setKrDraft] = useState<Record<string, string>>({})
  const [selectedObjectiveId, setSelectedObjectiveId] = useState<string | undefined>(() => useStore.getState().objectiveFocusId)
  const [expandedInitiativeIds, setExpandedInitiativeIds] = useState<ReadonlySet<string>>(new Set())
  const [expandedDescriptions, setExpandedDescriptions] = useState<ReadonlySet<string>>(new Set())
  // The draft belongs to Edit objectives only; reading mode stays on the live workspace and
  // never previews unsaved edits.
  const draft = editing ? objectiveDraft : null
  const periods = draft?.periods ?? storedPeriods
  const objectives = draft?.objectives ?? storedObjectives
  const keyResults = draft?.keyResults ?? storedKeyResults
  const edges = useMemo(() => {
    const removed = draft?.removedAttribution
    if (!removed?.length) return storedEdges
    const ids = new Set(removed.map((edge) => edge.id))
    return storedEdges.filter((edge) => !ids.has(edge.id))
  }, [storedEdges, draft])

  const graph: Graph = { items, edges, links, placements, lanes }

  // The map's readings, made once per change to the workspaces it draws. The per-objective rollups
  // are the expensive part: each walks the work beneath an outcome, and every render used to walk
  // them all again.
  const reading = useMemo(() => {
    const attribution = edges.filter((e) => e.kind === 'attribution')
    // Every initiative that can serve an objective — a root, wherever its board sits. Linking names
    // the outcome; it does not move the work onto this board.
    const candidates = objectiveInitiatives(graph, issueTypes)
    // One pass over the attribution edges: every objective's mapped ids, and the items they name, so
    // a map of many objectives does not rescan the workspace once per card.
    const attributedByObjective = new Map<string, string[]>()
    for (const edge of attribution) {
      const ids = attributedByObjective.get(edge.from)
      if (ids) ids.push(edge.to)
      else attributedByObjective.set(edge.from, [edge.to])
    }
    const itemById = new Map(items.map((item) => [item.id, item]))
    const now = Date.now()

    // The portfolio's risk reading, from the same attribution edges the flows below draw, with
    // each objective's key results read beside its coverage and progress.
    const heatmap = portfolioHeatmap(objectives, periods, graph, now, keyResults)
    const focused = focusPeriod(periods, now)
    const objectiveRows = new Map(heatmap.rows.map((row) => [row.objective.id, row]))

    // An objective with no mapped initiative is the coverage gap this portfolio shows.
    const { unserved } = okrCoverage(candidates, objectives, edges)
    const unservedIds = new Set(unserved.map((o) => o.id))

    // Periods read in their own order — a start date when they have one, the name when they do not —
    // so a map of two periods is a calendar, not the order somebody happened to type them in.
    const ordered = [...objectives].sort(
      (a, b) =>
        periodRank(periods, a.periodId) - periodRank(periods, b.periodId) ||
        (a.order ?? 0) - (b.order ?? 0) ||
        a.title.localeCompare(b.title),
    )
    return {
      attribution,
      attributedByObjective,
      itemById,
      candidates,
      heatmap,
      focused,
      objectiveRows,
      unservedIds,
      ordered,
      now,
    }
  }, [items, edges, links, placements, lanes, boards, issueTypes, objectives, periods, keyResults])
  const {
    attribution,
    attributedByObjective,
    itemById,
    candidates,
    heatmap,
    focused,
    objectiveRows,
    unservedIds,
    ordered,
    now,
  } = reading

  const orderedPeriods = periodsInOrder(periods)
  const selectedPeriod =
    periodById(periods, selectedPeriodId) ?? focused?.period ?? orderedPeriods[0]
  const selectedProgress = selectedPeriod ? periodProgress(selectedPeriod, now) : undefined
  const selectedSummary = selectedPeriod ? periodPortfolioSummary(heatmap.rows, selectedPeriod.id) : undefined
  const visibleObjectives = selectedPeriod
    ? ordered.filter((objective) => objective.periodId === selectedPeriod.id)
    : []
  const selectedObjective =
    visibleObjectives.find((objective) => objective.id === selectedObjectiveId) ?? visibleObjectives[0]

  // A portfolio search result (or another link) asks for one objective by id. Move to its period
  // when needed, focus its rail item and detail, and scroll it into view once it has painted.
  useEffect(() => {
    if (!objectiveFocusId) return
    const target = objectives.find((objective) => objective.id === objectiveFocusId)
    if (!target) {
      focusObjective(undefined)
      return
    }
    if (selectedPeriod?.id !== target.periodId) onSelectPeriod(target.periodId)
    setSelectedObjectiveId(target.id)
    focusObjective(undefined)
    requestAnimationFrame(() => {
      document.getElementById(`objective-${target.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    })
  }, [objectiveFocusId, objectives, selectedPeriod?.id, onSelectPeriod, focusObjective])

  const selectPeriodFromSummary = (id: string) => {
    setSelectedObjectiveId(undefined)
    onSelectPeriod(id)
  }

  const toggleInitiativeExpanded = (id: string) => {
    setExpandedInitiativeIds((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const openItemInBoard = (itemId: string) => {
    const origin = originOf(itemId)
    if (!origin) return
    selectBoard(origin.id)
    useStore.getState().openItem(itemId, origin.id)
  }

  /** The board an initiative is carried by, and its band label, for origin and the picker. */
  const originOf = (itemId: string) => {
    const placement = placements.find((p) => p.itemId === itemId)
    const board = placement ? boards.find((b) => b.id === placement.boardId) : undefined
    return board
      ? { id: board.id, name: board.name, band: BAND_STYLES[board.band]?.label ?? board.band, bandKey: board.band }
      : undefined
  }
  const boardNameOf = (itemId: string): string | undefined => originOf(itemId)?.name

  /** Everything attributed to an objective — the initiatives whose outcome it names. */
  const serving = (objectiveId: string): Item[] =>
    (attributedByObjective.get(objectiveId) ?? [])
      .map((id) => itemById.get(id))
      .filter((item): item is Item => item !== undefined && !item.archived)

  const subLabel = 'mb-1 text-micro font-bold uppercase tracking-wide text-slate-700'

  const objectiveRailItem = (o: Objective) => {
    const row = objectiveRows.get(o.id)
    if (!row) return null
    const level = row.health.level
    const healthLabel = level === 'none' ? 'No coverage' : HEALTH_META[level].label
    const healthChip = level === 'none' ? INSPECTOR_NO_COVERAGE : HEALTH_META[level].chip
    const roll = row.rollup
    const selected = selectedObjective?.id === o.id
    return (
      <button
        key={o.id}
        type="button"
        data-objective-rail-item={o.id}
        data-objective-rail-health={level}
        data-objective-rail-progress={roll?.percent}
        data-objective-rail-selected={selected ? '' : undefined}
        aria-pressed={selected}
        title={o.title}
        onClick={() => setSelectedObjectiveId(o.id)}
        className={cn(
          'flex h-24 w-full shrink-0 flex-col justify-between rounded-lg border px-3 py-2 text-left transition',
          selected
            ? 'border-indigo-400 bg-violet-50/40 ring-1 ring-indigo-200'
            : 'border-slate-200 bg-surface hover:border-indigo-300 hover:bg-slate-50',
        )}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span data-objective-rail-title className="min-w-0 flex-1 truncate text-title font-bold leading-tight text-slate-900">{o.title}</span>
          <span className={cn('shrink-0 rounded-full px-2 py-0.5 text-micro font-bold uppercase tracking-wide ring-1', healthChip)}>
            {healthLabel}
          </span>
        </span>
        {roll ? (
          <StageProgressBar counts={stageCountsOf(roll)} className="w-full" height="h-1.5" />
        ) : (
          <span aria-hidden="true" className="block h-1.5 w-full rounded-full bg-slate-200" />
        )}
        <span className="flex min-w-0 items-center justify-between gap-2">
          <span className="min-w-0 truncate text-meta font-semibold tabular-nums text-indigo-700">
            {roll ? `${roll.percent}% · ${roll.done}/${roll.total} done` : 'No mapped work'}
          </span>
          <span className="inline-flex shrink-0 items-center rounded-md border border-slate-200 bg-surface px-2 py-0.5 text-micro font-bold text-slate-700">
            {row.serving.length} Initiative{row.serving.length === 1 ? '' : 's'}
          </span>
        </span>
      </button>
    )
  }

  const toggleDescription = (id: string) => {
    setExpandedDescriptions((current) => {
      const next = new Set(current)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const objectiveGroup = (o: Objective) => {
    const krs = keyResults.filter((k) => k.objectiveId === o.id)
    const description = o.description?.trim() ?? ''
    const hasDescription = description.length > 0
    const descriptionExpanded = expandedDescriptions.has(o.id)
    const descriptionLong = description.length > 140
    const peers = ordered.filter((peer) => peer.periodId === o.periodId)
    const peerIndex = peers.findIndex((peer) => peer.id === o.id)
    const periodIndex = orderedPeriods.findIndex((period) => period.id === o.periodId)
    const nextPeriod = periodIndex >= 0 ? orderedPeriods[periodIndex + 1] : undefined

    if (editing) {
      const field =
        'w-full rounded-md border border-slate-200 bg-surface px-2 py-1 text-body font-medium text-slate-800 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-violet-200'
      return (
        <div
          key={o.id}
          id={`objective-${o.id}`}
          data-objective-id={o.id}
          data-objective-group={o.title}
          data-dense
          className="rounded-lg border border-slate-200 bg-surface p-3 shadow-sm"
        >
          <div className="flex items-start gap-2">
            <label className="flex min-w-0 flex-1 flex-col gap-1">
              <span className={subLabel}>Objective name</span>
              <input
                value={o.title}
                onChange={(e) => updateObjective(o.id, { title: e.target.value })}
                aria-label={`Title of ${o.title}`}
                className="w-full max-w-lg rounded-md border border-slate-200 bg-surface px-2 py-1 text-title font-bold tracking-tight text-slate-900 outline-none focus:border-indigo-300 focus:ring-2 focus:ring-violet-200"
              />
            </label>
            <div data-objective-edit-controls className="flex shrink-0 items-center gap-1.5 pt-5">
              <span className="inline-flex overflow-hidden rounded-md border border-slate-300 bg-surface shadow-sm">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedObjectiveId(o.id)
                    moveObjective(o.id, -1)
                  }}
                  disabled={peerIndex <= 0}
                  aria-label={`Move ${o.title} up`}
                  title="Move this objective up"
                  className="flex h-8 min-w-8 items-center justify-center gap-1 border-r border-slate-200 px-2 text-micro font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-800 disabled:pointer-events-none disabled:opacity-35"
                >
                  <ChevronUp size={14} strokeWidth={2.5} aria-hidden />
                  <span className="hidden sm:inline">Move up</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedObjectiveId(o.id)
                    moveObjective(o.id, 1)
                  }}
                  disabled={peerIndex < 0 || peerIndex >= peers.length - 1}
                  aria-label={`Move ${o.title} down`}
                  title="Move this objective down"
                  className="flex h-8 min-w-8 items-center justify-center gap-1 px-2 text-micro font-semibold text-slate-700 transition hover:bg-indigo-50 hover:text-indigo-800 disabled:pointer-events-none disabled:opacity-35"
                >
                  <ChevronDown size={14} strokeWidth={2.5} aria-hidden />
                  <span className="hidden sm:inline">Move down</span>
                </button>
              </span>
              <button
                type="button"
                onClick={() => removeObjective(o.id)}
                aria-label={`Delete ${o.title}`}
                title="Delete this objective"
                className="flex h-8 min-w-8 items-center justify-center gap-1 rounded-md border border-rose-300 bg-rose-50 px-2 text-micro font-semibold text-rose-700 shadow-sm transition hover:border-rose-400 hover:bg-rose-100 hover:text-rose-800"
              >
                <Trash2 size={14} aria-hidden />
                <span className="hidden sm:inline">Delete</span>
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-col gap-3">
            <label className="flex max-w-xl flex-col gap-1">
              <span className={subLabel}>Description</span>
              <textarea
                value={o.description ?? ''}
                onChange={(e) => updateObjective(o.id, { description: e.target.value })}
                aria-label={`Description of ${o.title}`}
                placeholder="What this objective means…"
                rows={2}
                className={cn(field, 'min-w-0 w-full resize-y')}
              />
            </label>

            <div className="max-w-xl">
              <div className={subLabel}>Key results</div>
              <div className="space-y-1">
                {krs.map((k) => (
                  <div key={k.id} className="flex items-center gap-2">
                    <input
                      value={k.title}
                      onChange={(e) => updateKeyResult(k.id, { title: e.target.value })}
                      aria-label={`Key result ${k.title}`}
                      className={cn(field, 'min-w-0 flex-1')}
                    />
                    <button
                      onClick={() => removeKeyResult(k.id)}
                      className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"
                      title="Remove this key result"
                      aria-label={`Remove key result ${k.title}`}
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="mt-1 flex items-center gap-1">
                <input
                  value={krDraft[o.id] ?? ''}
                  onChange={(e) => setKrDraft((draft) => ({ ...draft, [o.id]: e.target.value }))}
                  placeholder="Add a key result…"
                  className={cn(field, 'min-w-0 flex-1')}
                />
                <button
                  disabled={(krDraft[o.id] ?? '').trim().length < 2}
                  onClick={() => {
                    addKeyResult(o.id, (krDraft[o.id] ?? '').trim())
                    setKrDraft((draft) => ({ ...draft, [o.id]: '' }))
                  }}
                  className="flex items-center gap-1 rounded-md bg-solid-slate-800 px-2 py-1 text-meta font-semibold text-white disabled:opacity-40"
                >
                  <Plus size={11} /> Add
                </button>
              </div>
            </div>

            <details data-objective-period-options className="text-meta">
              <summary
                aria-label={`Move or copy ${o.title} to another period`}
                title="Move or copy to another period"
                className="inline-flex h-6 w-6 cursor-pointer list-none items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <MoreHorizontal size={14} aria-hidden />
              </summary>
              <div className="mt-2 flex flex-wrap items-end gap-2">
                <div className="min-w-0">
                  <div className={subLabel}>Period</div>
                  <PeriodPicker
                    periods={periods}
                    value={o.periodId}
                    onChange={(periodId) => moveObjectiveToPeriod(o.id, periodId)}
                  />
                </div>
                {nextPeriod && (
                  <button
                    type="button"
                    onClick={() => copyObjectiveToPeriod(o.id, nextPeriod.id)}
                    title={`Copy ${o.title} into ${nextPeriod.name}`}
                    className="tap flex items-center gap-1 rounded-md border border-slate-200 bg-surface px-2 py-1 text-meta font-semibold text-slate-700 transition hover:border-violet-300 hover:text-violet-700"
                  >
                    <CopyPlus size={12} aria-hidden /> Copy to next period
                  </button>
                )}
              </div>
            </details>
          </div>
        </div>
      )
    }

    const rows = serving(o.id)
    const available = candidates.filter((i) => !rows.some((r) => r.id === i.id))
    // Initiatives a search may expect but which cannot serve this objective, with the reason that
    // keeps the hierarchy a partition. Nested work is disabled and names the root to map instead.
    const unavailable: Array<{ item: Item; reason: string }> = []
    for (const item of items) {
      if (!isInitiativeItem(item, issueTypes)) continue
      if (rows.some((row) => row.id === item.id)) {
        unavailable.push({ item, reason: 'Already mapped to this objective' })
        continue
      }
      if (available.some((candidate) => candidate.id === item.id)) continue
      if (item.archived) {
        unavailable.push({ item, reason: 'Archived' })
        continue
      }
      const root = lineageOf(item.id, graph)[0]
      if (root) {
        unavailable.push({ item, reason: `Nested under ${root.title} — map ${root.title} instead` })
      }
    }
    const pickerNote =
      'Only initiatives without a parent can serve an objective. Nested initiatives inherit their parent’s objective.'
    const mapped = objectiveInitiativeRows(rows, graph, now)
    const shortDay = (at: number) => new Date(at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })

    const initiativeRow = (row: ObjectiveInitiativeRow) => {
      const { item, rollup, health, stage, tone } = row
      const origin = originOf(item.id)
      const bandStyle = origin ? (BAND_STYLES[origin.bandKey] ?? BAND_STYLES.team) : undefined
      const OriginIcon = bandStyle?.icon
      const expanded = expandedInitiativeIds.has(item.id)
      const warningReading = initiativeWarningReading(health, itemById)
      const hasWarnings =
        warningReading.own.length + warningReading.issues.length + warningReading.general.length > 0
      // A warning section names a shared issue board once (in its heading when it differs from the
      // mapped initiative's own board, otherwise not at all); per-row origins return only when the
      // issues really sit on more than one board.
      const issueOrigins = warningReading.issues.map(({ item: issue }) => originOf(issue.id))
      const distinctIssueOrigins = new Map(
        issueOrigins.filter((entry): entry is NonNullable<typeof entry> => Boolean(entry)).map((entry) => [entry.id, entry]),
      )
      const sharedIssueOrigin =
        issueOrigins.length > 0 && issueOrigins.every(Boolean) && distinctIssueOrigins.size === 1
          ? [...distinctIssueOrigins.values()][0]
          : undefined
      const sectionIssueOrigin = sharedIssueOrigin && sharedIssueOrigin.id !== origin?.id ? sharedIssueOrigin : undefined
      const sectionIssueBandStyle = sectionIssueOrigin
        ? (BAND_STYLES[sectionIssueOrigin.bandKey] ?? BAND_STYLES.team)
        : undefined
      const SectionIssueOriginIcon = sectionIssueBandStyle?.icon
      const showIssueRowOrigins = !sharedIssueOrigin
      const assignees = (item.assignees ?? []).map((id) => users.find((user) => user.id === id))
      const statusText =
        row.state === 'completed' && row.completedAt !== undefined
          ? `${objectiveInitiativeStatus(row)} ${shortDay(row.completedAt)}`
          : objectiveInitiativeStatus(row)
      const statusTone = {
        risk: 'text-rose-700',
        watch: 'text-amber-700',
        done: 'text-emerald-700',
        healthy: 'text-emerald-700',
        muted: 'text-slate-500',
      }[tone]
      const rollupTone =
        tone === 'risk'
          ? 'border-rose-200 bg-rose-50/70 text-rose-800'
          : tone === 'watch'
            ? 'border-amber-200 bg-amber-50/70 text-amber-800'
            : 'border-slate-200 bg-slate-50 text-slate-700'

      return (
        <li
          key={item.id}
          data-inspector-initiative={item.id}
          data-inspector-initiative-stage={stage}
          data-inspector-initiative-state={row.state}
          className="bg-surface"
        >
          <div
            onClick={() => {
              if (hasWarnings) toggleInitiativeExpanded(item.id)
            }}
            onContextMenu={(event) => {
              event.preventDefault()
              event.stopPropagation()
              openCardMenu(item.id, event.clientX, event.clientY, boardId)
            }}
            className={cn(
              'flex flex-wrap items-center gap-x-2 gap-y-1 px-2.5 py-2 transition lg:grid lg:grid-cols-[1.25rem_6.5rem_minmax(0,1fr)_8.5rem_3.5rem_2.25rem_8.5rem_2.5rem] lg:flex-nowrap lg:items-center lg:gap-x-1.5 lg:gap-y-0',
              hasWarnings && 'cursor-pointer hover:bg-slate-50',
            )}
          >
            {hasWarnings ? (
              <button
                type="button"
                aria-expanded={expanded}
                aria-label={`${expanded ? 'Collapse' : 'Expand'} warnings for ${item.title}`}
                onClick={(event) => {
                  event.stopPropagation()
                  toggleInitiativeExpanded(item.id)
                }}
                className="grid h-6 w-6 shrink-0 place-items-center rounded-md text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <ChevronRight size={14} aria-hidden className={cn('transition-transform', expanded && 'rotate-90')} />
              </button>
            ) : (
              <span aria-hidden="true" className="h-6 w-6 shrink-0" />
            )}
            <span
              data-inspector-stage-badge
              className={cn('shrink-0 whitespace-nowrap rounded-md px-1.5 py-px text-micro font-bold uppercase tracking-wide ring-1 lg:justify-self-start', stageChip(stage))}
            >
              {STAGE_LABELS[stage]}
            </span>
            <span
              data-card-id={item.id}
              title={item.title}
              className="flex min-h-6 min-w-24 max-w-full flex-1 basis-40 items-center truncate text-left text-body font-bold text-slate-900 lg:min-w-0 lg:flex-none lg:basis-auto"
            >
              {item.title}
            </span>
            {origin && OriginIcon && bandStyle && (
              <button
                type="button"
                data-inspector-origin
                data-open-in-board={item.id}
                onClick={(event) => {
                  event.stopPropagation()
                  openItemInBoard(item.id)
                }}
                title={`Open ${item.title} in ${origin.name}`}
                aria-label={`Open ${item.title} in ${origin.name}`}
                className="inline-flex min-w-0 max-w-36 shrink cursor-pointer items-center gap-1 rounded-md text-micro font-medium text-slate-600 transition hover:text-indigo-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 pointer-coarse:min-h-6 lg:w-full lg:max-w-none lg:justify-self-start"
              >
                <OriginIcon size={11} aria-hidden className={cn('shrink-0', bandStyle.iconClass)} />
                <span className="min-w-0 truncate">{origin.name}</span>
                <ExternalLink size={10} aria-hidden className="shrink-0 opacity-70" />
              </button>
            )}
            <span
              role="progressbar"
              data-inspector-progress
              aria-label={`${item.title} work progress`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={rollup.percent}
              className="block h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-slate-200 lg:w-full"
            >
              <span className="block h-full rounded-full bg-chart-done" style={{ width: `${rollup.percent}%` }} />
            </span>
            <span
              data-inspector-percent
              className="w-8 shrink-0 text-right text-meta font-semibold tabular-nums text-slate-800 lg:w-full"
            >
              {rollup.percent}%
            </span>
            <span
              data-inspector-status
              className={cn(
                'inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-meta font-semibold lg:w-full lg:justify-self-start',
                statusTone,
              )}
            >
              {(tone === 'risk' || tone === 'watch') && <TriangleAlert size={11} aria-hidden />}
              {statusText}
            </span>
            {assignees.length > 0 ? (
              <span
                data-inspector-avatar
                className="flex shrink-0 items-center -space-x-1 lg:justify-self-end"
                title={assignees.map((person) => person?.name ?? 'Former member').join(', ')}
              >
                {assignees.slice(0, 2).map((person, index) =>
                  person ? (
                    <PersonAvatar key={person.id} user={person} className="ring-2 ring-surface" />
                  ) : (
                    <PersonAvatar key={`gone-${index}`} user={{ name: 'Former member' }} gone className="ring-2 ring-surface" />
                  ),
                )}
                {assignees.length > 2 && <span className="ml-2 text-micro font-medium text-slate-600">+{assignees.length - 2}</span>}
              </span>
            ) : (
              <span
                data-inspector-unassigned
                data-inspector-avatar
                title="Unassigned"
                aria-label="Unassigned"
                className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-slate-200 text-micro font-bold text-slate-600 lg:justify-self-end"
              >
                —
              </span>
            )}
          </div>
          {expanded && hasWarnings && (
            <div data-inspector-rollup className={cn('@container mx-1 mb-1.5 rounded-lg border px-[5px] py-1.5', rollupTone)}>
              <div data-inspector-risks className="space-y-1.5">
                {warningReading.own.length > 0 && (
                  <section data-inspector-own-warnings className="space-y-1">
                    <div className="text-body font-bold leading-tight text-slate-800">Initiative warnings</div>
                    <ul data-inspector-own-risks className="space-y-0.5">
                      {warningReading.own.map((warning) => (
                        <li
                          key={warning.flag}
                          data-inspector-own-warning={warning.flag}
                          title={warning.why}
                          className={cn(
                            'flex items-start gap-1.5 text-body font-medium leading-snug',
                            warning.tone === 'risk' ? 'text-rose-800' : 'text-amber-800',
                          )}
                        >
                          <TriangleAlert size={12} aria-hidden className="mt-0.5 shrink-0" />
                          <span>
                            <span className="font-bold">{warning.label}</span>
                            <span> — {warning.why}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
                {warningReading.issues.length > 0 && (
                  <section data-inspector-issue-section className="space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                      <div className="text-body font-bold leading-tight text-slate-800">Work below with warnings</div>
                      {sectionIssueOrigin && (
                        <span
                          data-inspector-issue-section-origin={sectionIssueOrigin.id}
                          title={`Issues on ${sectionIssueOrigin.name}`}
                          className="inline-flex min-w-0 items-center gap-1 text-meta font-medium text-slate-600"
                        >
                          {SectionIssueOriginIcon && sectionIssueBandStyle && (
                            <SectionIssueOriginIcon
                              size={11}
                              aria-hidden
                              className={cn('shrink-0', sectionIssueBandStyle.iconClass)}
                            />
                          )}
                          <span className="min-w-0 truncate">{sectionIssueOrigin.name}</span>
                        </span>
                      )}
                    </div>
                    <ul data-inspector-issue-list className="space-y-0.5">
                      {warningReading.issues.map(({ item: issue, warnings }) => {
                        const issueOrigin = originOf(issue.id)
                        const issueBandStyle = issueOrigin
                          ? (BAND_STYLES[issueOrigin.bandKey] ?? BAND_STYLES.team)
                          : undefined
                        const IssueOriginIcon = issueBandStyle?.icon
                        return (
                          <li
                            key={issue.id}
                            data-inspector-issue={issue.id}
                            className={cn(
                              'flex flex-wrap items-center gap-x-2 gap-y-0.5 @[44rem]:grid @[44rem]:gap-x-3 @[56rem]:gap-x-1.5',
                              showIssueRowOrigins
                                ? '@[44rem]:grid-cols-[16rem_minmax(0,1fr)_8rem] @[56rem]:grid-cols-[24rem_minmax(0,1fr)_8.5rem]'
                                : '@[44rem]:grid-cols-[16rem_minmax(0,1fr)] @[56rem]:grid-cols-[24rem_minmax(0,1fr)]',
                            )}
                          >
                            <span className="flex min-w-0 flex-wrap items-center gap-1 @[44rem]:col-start-1 @[44rem]:row-start-1 @[44rem]:flex-nowrap">
                              {warnings.map((warning) => (
                                <span
                                  key={warning.flag}
                                  title={warning.why}
                                  data-inspector-issue-warning={warning.flag}
                                  className={cn(
                                    'inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-px text-meta font-bold leading-tight ring-1',
                                    warning.tone === 'risk'
                                      ? 'bg-rose-50 text-rose-700 ring-rose-200'
                                      : 'bg-amber-50 text-amber-800 ring-amber-200',
                                  )}
                                >
                                  <span
                                    aria-hidden="true"
                                    className={cn(
                                      'h-2 w-2 shrink-0 rounded-full',
                                      warning.tone === 'risk' ? 'bg-solid-rose-500' : 'bg-solid-amber-500',
                                    )}
                                  />
                                  {warning.label}
                                </span>
                              ))}
                            </span>
                            <button
                              type="button"
                              data-card-id={issue.id}
                              data-open-in-board={issue.id}
                              title={`Open ${issue.title}${issueOrigin ? ` in ${issueOrigin.name}` : ''}`}
                              onClick={(event) => {
                                event.stopPropagation()
                                openItemInBoard(issue.id)
                              }}
                              className="flex min-h-5 min-w-0 max-w-full flex-1 basis-36 cursor-pointer items-center gap-1 rounded-sm text-left text-body font-semibold text-indigo-700 transition hover:underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500 pointer-coarse:min-h-6 @[44rem]:col-start-2 @[44rem]:row-start-1 @[44rem]:basis-auto"
                            >
                              <span className="min-w-0 break-words @[44rem]:truncate">{issue.title}</span>
                              <ExternalLink size={11} aria-hidden className="shrink-0" />
                            </button>
                            {showIssueRowOrigins && issueOrigin && (
                              <span
                                data-inspector-issue-origin={issue.id}
                                title={issueOrigin.name}
                                className="inline-flex min-w-0 shrink-0 items-center gap-1 text-meta font-medium text-slate-600 @[44rem]:col-start-3 @[44rem]:row-start-1 @[44rem]:w-full @[44rem]:justify-self-start"
                              >
                                {IssueOriginIcon && issueBandStyle && (
                                  <IssueOriginIcon
                                    size={11}
                                    aria-hidden
                                    className={cn('shrink-0', issueBandStyle.iconClass)}
                                  />
                                )}
                                <span className="min-w-0 truncate">{issueOrigin.name}</span>
                              </span>
                            )}
                          </li>
                        )
                      })}
                    </ul>
                  </section>
                )}
                {warningReading.general.length > 0 && (
                  <section data-inspector-general-section className="space-y-1">
                    <div className="text-body font-bold leading-tight text-slate-800">General warnings</div>
                    <ul data-inspector-general-risks className="space-y-0.5">
                      {warningReading.general.map((warning) => (
                        <li
                          key={warning.flag}
                          data-inspector-flag={warning.flag}
                          className={cn(
                            'flex items-start gap-1.5 text-body font-medium leading-snug',
                            warning.tone === 'risk' ? 'text-rose-800' : 'text-amber-800',
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cn(
                              'mt-1.5 h-2 w-2 shrink-0 rounded-full',
                              warning.tone === 'risk' ? 'bg-solid-rose-500' : 'bg-solid-amber-500',
                            )}
                          />
                          <span>
                            <span className="font-bold">{warning.label}</span>
                            <span> — {warning.why}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </div>
            </div>
          )}
        </li>
      )
    }

    return (
      <div
        key={o.id}
        id={`objective-${o.id}`}
        data-objective-id={o.id}
        data-objective-group={o.title}
        data-objective-detail
        className="flex scroll-mt-2 flex-col overflow-hidden rounded-lg border border-slate-300 bg-surface shadow-sm"
      >
        <div className="flex items-center gap-2 border-b border-violet-100 bg-violet-50/70 px-3 py-2">
          <Target size={15} className="shrink-0 text-violet-600" />
          <span data-objective-detail-title className="min-w-0 flex-1 truncate text-left text-heading font-bold tracking-tight text-slate-900">
            {o.title}
          </span>
        </div>

        <div className="flex flex-1 flex-col gap-2 p-3">
          {(hasDescription || krs.length > 0) && (
            <div
              data-objective-static
              className={cn(
                'grid grid-cols-1 items-stretch gap-3',
                hasDescription && krs.length > 0 && 'lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]',
              )}
            >
              {hasDescription && (
                <section
                  data-objective-description-card
                  className="flex min-w-0 flex-col rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={cn(subLabel, 'mb-0')}>Description</span>
                    {descriptionLong && (
                      <button
                        type="button"
                        data-description-toggle={o.id}
                        aria-expanded={descriptionExpanded}
                        onClick={() => toggleDescription(o.id)}
                        className="tap -my-1 rounded px-1 text-meta font-medium text-indigo-700 transition hover:underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500"
                      >
                        {descriptionExpanded ? 'Show less' : 'Show more'}
                      </button>
                    )}
                  </div>
                  <p
                    data-objective-description
                    className={cn(
                      'mt-1 whitespace-pre-line text-body font-medium leading-relaxed text-slate-700',
                      descriptionLong && !descriptionExpanded && 'line-clamp-3',
                    )}
                  >
                    {description}
                  </p>
                </section>
              )}

              {krs.length > 0 && (
                <section
                  data-objective-key-results
                  className="flex min-w-0 flex-col rounded-lg border border-slate-200 bg-slate-50/60 px-3 py-2.5"
                >
                  <div>
                    <span className={cn(subLabel, 'mb-0')}>Key results</span>
                  </div>
                  <ul className="mt-2 grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-1.5">
                    {krs.map((k) => {
                      const shown = splitKeyResultTitle(k.title)
                      return (
                        <li
                          key={k.id}
                          data-key-result={k.id}
                          title={shown.target ? `${shown.statement} — ${shown.target}` : shown.statement}
                          className="flex min-h-9 min-w-0 items-center gap-2 rounded-md border border-slate-200 bg-surface px-2.5 py-1.5 text-body font-medium text-slate-800"
                        >
                          <Target size={13} aria-hidden className="shrink-0 text-violet-600" />
                          <span className="min-w-0 flex-1 break-words leading-snug">{shown.statement}</span>
                          {shown.target && (
                            <>
                              {' '}
                              <span
                                data-key-result-target
                                className="shrink-0 rounded-md border border-indigo-200 bg-indigo-50 px-1.5 py-0.5 text-micro font-bold tabular-nums text-indigo-700"
                              >
                                {shown.target}
                              </span>
                            </>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}
            </div>
          )}

          <div data-objective-initiatives className="mt-auto space-y-2 border-t border-slate-100 pt-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <span className="text-meta font-bold uppercase tracking-wide text-slate-700">
                  Mapped initiatives ({rows.length})
                </span>
              </div>
              {canMap && (
                <div data-objective-connect>
                  <ItemPicker
                    items={available}
                    unavailable={unavailable}
                    note={pickerNote}
                    boardOf={boardNameOf}
                    movesFrom={(itemId) =>
                      ordered.find((objective) =>
                        attribution.some((e) => e.from === objective.id && e.to === itemId),
                      )?.title
                    }
                    onPick={(itemId) => setAttribution(itemId, o.id, true)}
                    triggerClassName="w-full sm:w-48"
                  />
                </div>
              )}
            </div>

            {unservedIds.has(o.id) && (
              <div className="flex w-fit max-w-full items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1 text-meta font-medium text-amber-800">
                <TriangleAlert size={11} className="shrink-0" /> No initiative is mapped to this objective.
              </div>
            )}

            {mapped.length > 0 && (
              <ul
                data-objective-initiative-list
                data-dense
                aria-label="Mapped initiatives"
                className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200"
              >
                {mapped.map(initiativeRow)}
              </ul>
            )}
          </div>
        </div>
      </div>
    )
  }
  return (
    <div className={editing ? 'space-y-3' : 'space-y-2 p-2'}>
      {selectedPeriod && selectedProgress && selectedSummary && (
        <PortfolioPeriodSummary
          period={selectedPeriod}
          periods={periods}
          progress={selectedProgress}
          isFocused={selectedPeriod.id === focused?.period.id}
          onSelectPeriod={selectPeriodFromSummary}
        />
      )}

      {editing && (
        <Suspense fallback={null}>
          <PeriodToolbar
            periods={periods}
            periodId={selectedPeriod?.id ?? ''}
            onAdded={(id) => setSelectedObjectiveId(id)}
          />
        </Suspense>
      )}

      {visibleObjectives.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 bg-surface p-6 text-center text-meta font-medium text-slate-600">
          {periods.length === 0
            ? editing
              ? 'No periods yet. Cancel editing and open Periods to add one.'
              : 'No periods yet. Open Periods to add one, then choose Edit objectives to add an objective.'
            : editing
              ? `No objectives in ${selectedPeriod?.name ?? 'this period'} yet — add one above.`
              : `No objectives in ${selectedPeriod?.name ?? 'this period'} yet — choose Edit objectives to add one.`}
        </div>
      )}

      {visibleObjectives.length > 0 && (
        <div data-portfolio-inspector className="flex flex-col gap-3 lg:flex-row lg:items-start">
          <aside data-objective-rail aria-label="Objectives" className="flex w-full shrink-0 flex-col gap-2 lg:w-80 xl:w-[22rem]">
            {selectedSummary && <PortfolioObjectiveHealth summary={selectedSummary} />}
            <div className="flex items-center justify-between px-1 text-meta font-bold uppercase tracking-wide text-slate-600">
              <span>Objectives</span>
              <span>{visibleObjectives.length}</span>
            </div>
            <div className="flex flex-col gap-1.5">
              {visibleObjectives.map((o) => objectiveRailItem(o))}
            </div>
          </aside>
          <div className="min-w-0 flex-1">
            {selectedObjective && objectiveGroup(selectedObjective)}
          </div>
        </div>
      )}
    </div>
  )
}
