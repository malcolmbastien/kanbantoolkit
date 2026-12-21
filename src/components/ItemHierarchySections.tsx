/**
 * The drawer's hierarchy seams: the parent, the strategic impact, and the small section/field
 * primitives they share. Keeping them beside the drawer instead of inside its 3,000-line component
 * makes the next change to the hierarchy local.
 */
import { useMemo, useState } from 'react'
import { CornerLeftUp, Target } from 'lucide-react'
import { canSetParent, parentRefusal, type ParentRefusal } from '@/domain/board'
import { objectiveRollup, type Graph } from '@/domain/derive'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { BoardTarget } from './item-panel/parts'
import type { Board, IssueType, Item, KeyResult, Objective, Period } from '@/domain/types'

export function Section({
  label,
  count,
  aside,
  action,
  children,
}: {
  label: string
  count?: number
  aside?: React.ReactNode
  action?: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <section className="space-y-2">
      <div className="flex min-h-6 items-center gap-2">
        <h3 className="text-micro font-semibold uppercase tracking-wide text-slate-600">{label}</h3>
        {count !== undefined && count > 0 && (
          <span className="rounded-full bg-slate-100 px-1.5 text-micro font-semibold tabular-nums text-slate-600">{count}</span>
        )}
        {(aside || action) && (
          <div className="ml-auto flex shrink-0 items-center gap-2">
            {aside}
            {action}
          </div>
        )}
      </div>
      {children}
    </section>
  )
}

/**
 * A field: what it is called, the value, and — where it helps — why the value is what it is.
 *
 * A field is a `<label>` so its words focus the control inside — except `bare` fields, whose
 * control is a button or select narrower than the field (Type, Kind): a label forwards clicks
 * anywhere on itself to the control, which would make the hit target the whole field width
 * while the box sits at fit-content size. Those render a plain div, so the only hit target
 * is the control itself.
 */
export function Field({
  label,
  hint,
  children,
  className,
  bare = false,
}: {
  label: string
  hint?: string
  children: React.ReactNode
  className?: string
  bare?: boolean
}) {
  const Wrapper = bare ? 'div' : 'label'
  return (
    <Wrapper className={cn('flex min-w-0 flex-col gap-1', className)}>
      <span className="text-meta font-medium text-slate-600">{label}</span>
      {children}
      {hint && <span className="text-micro leading-snug text-slate-600">{hint}</span>}
    </Wrapper>
  )
}

/**
 * How far along an objective is, wherever an objective is read beside work.
 *
 * The number comes from the initiatives attributed to the objective and the leaves below them —
 * the same rollup an initiative uses, so the two can never disagree. An objective nothing serves
 * has no number: 0% would be a worse way of saying that nothing serves it.
 */
export function ObjectiveProgress({ objectiveId }: { objectiveId: string }) {
  const items = useStore((s) => s.items)
  const edges = useStore((s) => s.edges)
  const links = useStore((s) => s.links)
  const placements = useStore((s) => s.placements)
  const lanes = useStore((s) => s.lanes)
  const roll = objectiveRollup(objectiveId, { items, edges, links, placements, lanes })
  if (!roll) return null
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-meta">
        <span className="text-slate-600">Work serving it</span>
        <span className="shrink-0 font-semibold tabular-nums text-slate-700">{roll.percent}%</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-100">
        <div className="h-full bg-solid-indigo-500 transition-all" style={{ width: `${roll.percent}%` }} />
      </div>
      <div className="text-micro text-slate-600">
        {roll.done} of {roll.total} done
      </div>
    </div>
  )
}

/** The direct parent, and the one hierarchy edit the drawer offers. */
export function ParentSection({
  item,
  parent,
  parentKind,
  graph,
  issueTypes,
  boardNameOf,
  attributed,
  onSetParent,
  onClearObjective,
  onOpenParent,
}: {
  item: Item
  parent?: Item
  parentKind?: string
  graph: Graph
  issueTypes: IssueType[]
  boardNameOf: (id: string) => string | undefined
  attributed: Objective[]
  onSetParent: (parentId: string | null) => void
  onClearObjective: () => void
  onOpenParent: (itemId: string) => void
}) {
  const [editorOpen, setEditorOpen] = useState(false)
  const [choice, setChoice] = useState('')
  const lock: ParentRefusal | undefined = parentRefusal(item.id, null, graph, issueTypes)
  const candidates = useMemo(
    () => (editorOpen ? graph.items.filter((i) => canSetParent(item.id, i.id, graph, issueTypes)) : []),
    [editorOpen, graph, issueTypes, item.id],
  )

  return (
    <Section
      label="Parent"
      action={
        lock ? undefined : (
          <button
            onClick={() => {
              setEditorOpen((open) => !open)
              setChoice('')
            }}
            className="tap -my-2 text-micro font-medium text-indigo-600 transition hover:text-indigo-500"
          >
            {editorOpen ? 'Cancel' : 'Change parent'}
          </button>
        )
      }
    >
      {lock === 'serves_objective' ? (
        <div className="rounded-xl bg-indigo-50/60 p-3 text-meta text-slate-700 ring-1 ring-indigo-100">
          <p className="font-medium text-slate-800">Serves {attributed[0]?.title ?? 'an objective'}.</p>
          <p className="mt-1">
            A mapped initiative stays top-level so its work counts once. Clear its objective to roll it up
            under another initiative.
          </p>
          <button
            onClick={() => {
              if (!attributed[0]) return
              onClearObjective()
              setEditorOpen(true)
            }}
            className="tap mt-2 rounded-lg bg-solid-indigo-600 px-2.5 py-1 text-meta font-medium text-white transition hover:bg-solid-indigo-500"
          >
            Clear objective
          </button>
        </div>
      ) : editorOpen ? (
        <div className="space-y-2 rounded-xl bg-slate-50 p-2.5 ring-1 ring-slate-200">
          {candidates.length === 0 ? (
            <p className="text-meta text-slate-600">No other initiative can be its parent.</p>
          ) : (
            <select
              data-parent-picker
              value={choice}
              onChange={(event) => setChoice(event.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-surface px-2 py-1.5 text-meta outline-none transition focus:ring-2 focus:ring-indigo-400 pointer-coarse:min-h-11"
            >
              <option value="">Choose an initiative…</option>
              {candidates.map((candidate) => (
                <option key={candidate.id} value={candidate.id}>{candidate.title}</option>
              ))}
            </select>
          )}
          <div className="flex items-center gap-1.5">
            <button
              disabled={!choice}
              onClick={() => {
                onSetParent(choice)
                setChoice('')
                setEditorOpen(false)
              }}
              className="tap rounded-lg bg-solid-indigo-600 px-2.5 py-1 text-meta font-medium text-white transition hover:bg-solid-indigo-500 disabled:pointer-events-none disabled:opacity-40"
            >
              Set parent
            </button>
            {parent && (
              <button
                onClick={() => {
                  onSetParent(null)
                  setEditorOpen(false)
                }}
                className="tap rounded-lg px-2 py-1 text-meta font-medium text-slate-600 transition hover:bg-slate-200 hover:text-slate-900"
              >
                Remove parent
              </button>
            )}
          </div>
          <p className="text-micro text-slate-600">A parent must be another initiative.</p>
        </div>
      ) : parent ? (
        <button
          onClick={() => onOpenParent(parent.id)}
          title={`Open ${parent.title}`}
          className="flex w-full items-center gap-2.5 rounded-xl bg-slate-50 px-3 py-2.5 text-left ring-1 ring-slate-200 transition hover:bg-slate-100 pointer-coarse:min-h-11"
        >
          <CornerLeftUp size={15} className="shrink-0 text-slate-400" />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-meta font-semibold text-slate-800">{parent.title}</span>
            <span className="block truncate text-micro text-slate-600">{parentKind}</span>
          </span>
          <span className="shrink-0 rounded-full bg-surface px-2 py-0.5 text-micro font-medium text-slate-600 ring-1 ring-slate-200">
            {boardNameOf(parent.id) ?? 'Not on a board'}
          </span>
        </button>
      ) : (
        <p className="rounded-xl bg-slate-50 p-3 text-meta text-slate-600 ring-1 ring-slate-200">No parent.</p>
      )}
    </Section>
  )
}

/** A connected objective, read as the headline relationship it is. */
function ObjectiveLink({
  objective,
  periodName,
  portfolioBoard,
  onPortfolioBoard,
  onShowObjective,
}: {
  objective: Objective
  periodName: string
  portfolioBoard?: Board
  onPortfolioBoard: boolean
  onShowObjective: (objectiveId: string) => void
}) {
  return (
    <button
      type="button"
      data-lineage-objective={objective.id}
      onClick={() => onShowObjective(objective.id)}
      disabled={!portfolioBoard}
      title={
        portfolioBoard
          ? onPortfolioBoard
            ? 'Show this objective on the board'
            : `Open ${portfolioBoard.name} at this objective`
          : 'Objectives live on a portfolio board'
      }
      className={cn(
        'group flex w-full items-center gap-3 bg-indigo-50 px-3 py-3 text-left transition',
        portfolioBoard ? 'hover:bg-indigo-100/70 pointer-coarse:min-h-11' : 'cursor-default',
      )}
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-solid-indigo-600 text-white shadow-sm">
        <Target size={16} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-body font-semibold leading-snug text-indigo-950">{objective.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-micro text-indigo-800">
          <span>
            <span className="font-semibold">Objective</span> · {periodName}
          </span>
          {portfolioBoard && <BoardTarget name={portfolioBoard.name} away={!onPortfolioBoard} />}
        </span>
      </span>
    </button>
  )
}

/**
 * The objective a card or initiative connects to.
 *
 * A root initiative can edit its own objective; a nested initiative or card inherits its root's
 * and reads that objective here as a prominent way into the portfolio board. A nested item with
 * no inherited objective has no section at all — there is nothing to show and no reason to
 * explain the hierarchy rules twice.
 */
export function ObjectiveSection({
  canServe,
  attributed,
  lineageObjectives,
  objectives,
  periods,
  keyResults,
  portfolioBoard,
  onPortfolioBoard,
  onSetAttribution,
  onShowObjective,
  chain,
}: {
  canServe: boolean
  attributed: Objective[]
  lineageObjectives: Objective[]
  objectives: Objective[]
  periods: Period[]
  keyResults: KeyResult[]
  portfolioBoard?: Board
  onPortfolioBoard: boolean
  onSetAttribution: (objectiveId: string, on: boolean) => void
  onShowObjective: (objectiveId: string) => void
  /** The initiative chain rows rendered directly beneath the objective inside the same table. */
  chain?: React.ReactNode
}) {
  const periodNameOf = (id: string | undefined) => periods.find((period) => period.id === id)?.name ?? 'No period'
  const connected = canServe ? attributed : lineageObjectives
  if (!canServe && connected.length === 0) return null

  return (
    <Section label="Roll up into">
      <div data-objective-table className="overflow-hidden rounded-xl bg-surface shadow-sm ring-1 ring-slate-200">
        {connected.length > 0 && (
          <div className="divide-y divide-indigo-100">
            {connected.map((objective) => (
              <ObjectiveLink
                key={objective.id}
                objective={objective}
                periodName={periodNameOf(objective.periodId)}
                portfolioBoard={portfolioBoard}
                onPortfolioBoard={onPortfolioBoard}
                onShowObjective={onShowObjective}
              />
            ))}
          </div>
        )}
        {canServe && (
          <div className={cn('space-y-2 bg-indigo-50/60 p-3', connected.length > 0 && 'border-t border-indigo-100')}>
            <Field label={attributed.length === 0 ? 'Choose an objective' : 'Change objective'}>
              <select
                aria-label="Objective"
                value={attributed[0]?.id ?? ''}
                onChange={(event) => {
                  const next = event.target.value
                  if (next) onSetAttribution(next, true)
                  else if (attributed[0]) onSetAttribution(attributed[0].id, false)
                }}
                title="One objective. Choosing another moves the initiative."
                className="w-full rounded-lg border border-indigo-200 bg-surface px-2 py-1.5 text-meta font-medium text-slate-700 outline-none transition focus:ring-2 focus:ring-indigo-400 pointer-coarse:min-h-11"
              >
                <option value="">No objective</option>
                {objectives.map((objective) => (
                  <option key={objective.id} value={objective.id}>
                    {objective.title} · {periodNameOf(objective.periodId)}
                  </option>
                ))}
              </select>
            </Field>

            {attributed.length === 0 ? (
              <p className="text-meta text-slate-600">No objective yet.</p>
            ) : (
              <>
                {keyResults.filter((keyResult) => keyResult.objectiveId === attributed[0].id).length === 0 ? (
                  <p className="text-meta text-slate-600">No key results yet.</p>
                ) : (
                  <ul className="space-y-0.5">
                    {keyResults
                      .filter((keyResult) => keyResult.objectiveId === attributed[0].id)
                      .map((keyResult) => (
                        <li key={keyResult.id} className="flex items-start gap-1.5 text-meta text-slate-700" title={keyResult.title}>
                          <Target size={11} className="mt-0.5 shrink-0 text-indigo-400" />
                          <span className="min-w-0 flex-1">{keyResult.title}</span>
                        </li>
                      ))}
                  </ul>
                )}
                <ObjectiveProgress objectiveId={attributed[0].id} />
              </>
            )}
          </div>
        )}
        {chain && <div data-objective-chain className="divide-y divide-slate-100 border-t border-indigo-100">{chain}</div>}
      </div>
      {connected.length > 0 && !portfolioBoard && (
        <p className="mt-1.5 text-micro text-slate-600">Objectives live on a portfolio board.</p>
      )}
    </Section>
  )
}
