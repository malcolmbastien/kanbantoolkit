/**
 * The drawer's hierarchy seams: the parent, the strategic impact, and the small section/field
 * primitives they share. Keeping them beside the drawer instead of inside its 3,000-line component
 * makes the next change to the hierarchy local.
 */
import { Target } from 'lucide-react'
import { objectiveRollup } from '@/domain/derive'
import { cn } from '@/lib/utils'
import { useStore } from '@/store'
import { BoardTarget } from './item-panel/parts'
import type { Board, KeyResult, Objective, Period } from '@/domain/types'

export function Section({
  label,
  count,
  aside,
  action,
  headingLevel: Heading = 'h3',
  children,
}: {
  label: string
  count?: number
  aside?: React.ReactNode
  action?: React.ReactNode
  headingLevel?: 'h2' | 'h3' | 'h4'
  children: React.ReactNode
}) {
  return (
    <section className="space-y-1.5">
      <div className="flex min-h-5 items-center gap-2">
        <Heading className="text-micro font-semibold uppercase tracking-wide text-slate-600">{label}</Heading>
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
 * contents are a group of controls or a control narrower than the field (Type, Kind, Parent,
 * People, Tags): a label forwards clicks anywhere on itself to the first labelable descendant,
 * which would make a click on a chip's words press its remove button or make the hit target the
 * whole field width while the box sits at fit-content size. Those render a plain div, so the only
 * controls that answer are the controls themselves.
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
    <Wrapper data-field={label} className={cn('flex min-w-0 flex-col gap-0.5', className)}>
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
        <div className="motion-progress-seg h-full bg-solid-indigo-500" style={{ width: `${roll.percent}%` }} />
      </div>
      <div className="text-micro text-slate-600">
        {roll.done} of {roll.total} done
      </div>
    </div>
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
        'group flex w-full items-center gap-3 bg-indigo-50 py-3 pl-3 pr-2.5 text-left transition',
        portfolioBoard ? 'hover:bg-indigo-100/70 pointer-coarse:min-h-11' : 'cursor-default',
      )}
    >
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-solid-indigo-600 text-white shadow-sm">
        <Target size={16} aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block break-words text-body font-semibold leading-snug text-indigo-950">{objective.title}</span>
        {/* The board link shares the chain rows' right edge: the same 10px inset as their px-2.5
            row padding, so every board chip in the table lines up down the right side. */}
        <span className="mt-1 flex items-center justify-between gap-2 text-micro text-indigo-800">
          <span className="min-w-0 truncate">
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
 * A root initiative's objective is chosen from the Overview Parent field; here it reads as the
 * headline, with its key results and progress. A nested initiative or card inherits its root's
 * objective as a prominent way into the portfolio board. With no connected objective there is no
 * section at all.
 */
export function ObjectiveSection({
  canServe,
  attributed,
  lineageObjectives,
  periods,
  keyResults,
  portfolioBoard,
  onPortfolioBoard,
  onShowObjective,
  chain,
}: {
  canServe: boolean
  attributed: Objective[]
  lineageObjectives: Objective[]
  periods: Period[]
  keyResults: KeyResult[]
  portfolioBoard?: Board
  onPortfolioBoard: boolean
  onShowObjective: (objectiveId: string) => void
  /** The initiative chain rows rendered directly beneath the objective inside the same table. */
  chain?: React.ReactNode
}) {
  const periodNameOf = (id: string | undefined) => periods.find((period) => period.id === id)?.name ?? 'No period'
  const connected = canServe ? attributed : lineageObjectives
  if (connected.length === 0) return null

  return (
    <Section label="Rolls up to">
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
        {canServe && attributed.length > 0 && (
          <div className={cn('space-y-2 bg-indigo-50/60 p-3', connected.length > 0 && 'border-t border-indigo-100')}>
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
