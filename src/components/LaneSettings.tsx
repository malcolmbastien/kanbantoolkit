import { useTapToggle } from '@/lib/useTapToggle'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { Info, Plus, Trash2 } from 'lucide-react'
import { MAX_CRITERION_TEXT, MAX_EXIT_CRITERIA } from '@/domain/exitCriteria'
import type { ExitCriterion, Lane, LaneKind } from '@/domain/types'
import { cn, uid } from '@/lib/utils'

/** The settings panel's own width (`w-72`) — the popover clamps against it. */
const PANEL_W = 288

/**
 * A lane's info, revealed by hovering (or focusing) the info icon in the lane header: its policy
 * and, below it, the exit criteria the cell lists. Positioned `fixed` so the lane's rounded
 * clipping can't cut it off.
 */
export function LaneInfo({
  policy,
  criteria = [],
  onDark = false,
}: {
  policy?: string
  criteria?: ExitCriterion[]
  onDark?: boolean
}) {
  const ref = useRef<HTMLButtonElement>(null)
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null)

  const place = () => {
    const r = ref.current?.getBoundingClientRect()
    if (r) setPos({ top: r.bottom + 4, right: Math.max(8, window.innerWidth - r.right) })
  }
  const tap = useTapToggle(ref, pos !== null, (open) => (open ? place() : setPos(null)))
  // Hover and focus are a mouse's and a keyboard's; while a finger is in charge the tap decides.
  const show = () => {
    if (!tap.byTouch()) place()
  }
  const hide = () => {
    if (!tap.byTouch()) setPos(null)
  }

  return (
    <>
      <button
        ref={ref}
        type="button"
        onMouseEnter={show}
        onFocus={show}
        onMouseLeave={hide}
        onBlur={hide}
        onPointerEnter={tap.onPointerEnter}
        onPointerDown={tap.onPointerDown}
        onClick={(e) => {
          e.stopPropagation()
          tap.onClick()
        }}
        className={cn(
          'tap grid h-6 w-6 shrink-0 place-items-center rounded-md transition',
          onDark
            ? 'text-white hover:bg-white/20'
            : 'text-slate-600 hover:bg-slate-200 hover:text-slate-800',
        )}
        title="Lane info"
        aria-label="Lane info"
      >
        <Info size={15} strokeWidth={2.25} />
      </button>
      {pos && (
        <div
          role="tooltip"
          style={{ top: pos.top, right: pos.right }}
          className="fixed z-50 max-h-[min(24rem,calc(100vh-4rem))] w-64 overflow-y-auto rounded-md border border-slate-200 bg-surface px-2.5 py-2 text-meta leading-relaxed text-slate-700 shadow-xl"
        >
          {policy && (
            <div data-lane-info-section="policy">
              <div className="mb-0.5 text-micro font-bold uppercase tracking-wide text-slate-600">Policy</div>
              <p className="whitespace-pre-wrap">{policy}</p>
            </div>
          )}
          {criteria.length > 0 && (
            <div data-lane-info-section="exit-criteria" className={cn(policy && 'mt-2 border-t border-slate-200 pt-2')}>
              <div className="mb-0.5 text-micro font-bold uppercase tracking-wide text-slate-600">Exit criteria</div>
              <ul className="list-disc space-y-0.5 pl-4">
                {criteria.map((criterion) => (
                  <li key={criterion.id} className="whitespace-pre-wrap break-words">
                    {criterion.text}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </>
  )
}

interface LaneSettingsProps {
  /** Structural on purpose: a template lane edits through this same popover. */
  lane: Pick<Lane, 'name' | 'wipLimit' | 'description'> & Partial<Pick<Lane, 'kind' | 'exitCriteria'>>
  /**
   * Top-level typed columns: their name is the team's own, so it is editable here like any
   * other lane's — only removal is unavailable, because a board must keep one column per stage.
   */
  top: boolean
  /** The settings button, to anchor the popover. */
  anchorRef: RefObject<HTMLButtonElement | null>
  onClose: () => void
  rename: (name: string) => void
  setWip: (wipLimit: number | undefined) => void
  /**
   * Queue or Active. Offered only where the caller gives it — on a board's cards-flow lanes;
   * the initiatives flow and the template editor do not offer it.
   */
  setKind?: (kind: LaneKind) => void
  /** The lane's current kind after inheritance and the stage default. */
  effectiveKind?: LaneKind
  /** Exit criteria. Offered, like kind, only where the caller gives it (board cells, not templates). */
  setCriteria?: (criteria: ExitCriterion[]) => void
  setPolicy: (text: string | undefined) => void
  remove: () => void
  /** False when the lane may not be removed — a cards lane with work in it. */
  canRemove?: boolean
  /** Why removal is refused, said beside the disabled button. */
  removeReason?: string
  /** A fixed section's name is the stage's, so it is not edited here. */
  nameFixed?: boolean
  /** A flow that does not use WIP limits — the initiatives flow — hides the field. */
  wipHidden?: boolean
}

/**
 * The lane settings popover: name, WIP limit, kind, policy, exit criteria and remove.
 * Fields commit on blur / Enter; it closes on Escape, a click away, or Done.
 */
export function LaneSettings({
  lane,
  top,
  anchorRef,
  onClose,
  rename,
  setWip,
  setKind,
  effectiveKind,
  setCriteria,
  setPolicy,
  remove,
  canRemove = true,
  removeReason,
  nameFixed = false,
  wipHidden = false,
}: LaneSettingsProps) {
  const [name, setNameDraft] = useState(lane.name)
  const [wip, setWipDraft] = useState(lane.wipLimit !== undefined ? String(lane.wipLimit) : '')
  const [policy, setPolicyDraft] = useState(lane.description ?? '')
  const [criteria, setCriteriaDraft] = useState<ExitCriterion[]>(lane.exitCriteria ?? [])
  const [newCriterion, setNewCriterion] = useState('')
  const panelRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null)

  // Anchor under the settings button; keep it in place while the board scrolls. It is clamped
  // to the viewport on both axes — a popover taller than the room below the button would put
  // its own Done button out of reach.
  const update = useCallback(() => {
    const r = anchorRef.current?.getBoundingClientRect()
    if (!r) return
    const h = panelRef.current?.offsetHeight ?? 0
    const next = {
      top: Math.max(8, Math.min(r.bottom + 4, h ? window.innerHeight - h - 8 : r.bottom + 4)),
      left: Math.max(8, Math.min(r.left, window.innerWidth - PANEL_W - 8)),
    }
    setPos((prev) => (prev && prev.top === next.top && prev.left === next.left ? prev : next))
  }, [anchorRef])

  useEffect(() => {
    update()
    window.addEventListener('scroll', update, true)
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update, true)
      window.removeEventListener('resize', update)
    }
  }, [update])

  // Measured once it is on screen — and on every change after that, so a policy being typed
  // into is a panel that re-clamps rather than one that walks off the bottom of the window.
  useLayoutEffect(update)

  // Close on Escape or a click outside.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    const onDown = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) return
      onClose()
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [anchorRef, onClose])

  if (!pos) return null

  // One field style and one label style, and they are the app's: this popover used to be a dark
  // panel of its own, which put its text a step below the rest of the interface and left the
  // labels darker than the surface they sat on.
  const field =
    'w-full rounded border border-slate-200 px-2 py-1.5 text-body text-slate-800 outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-indigo-400'
  const label = 'mb-1 block text-micro font-bold uppercase tracking-wide text-slate-600'
  const hint = 'mt-1 text-meta text-slate-600'

  return (
    <div
      ref={panelRef}
      data-lane-settings
      style={{ top: pos.top, left: pos.left }}
      className="fixed z-50 w-72 space-y-3 rounded-lg border border-slate-200 bg-surface p-3 text-meta text-slate-800 shadow-2xl"
    >
      {!nameFixed && (
        <div>
          <label className={label} htmlFor="lane-name">
            Name
          </label>
          <input
            id="lane-name"
            value={name}
            onChange={(e) => {
              setNameDraft(e.target.value)
              const v = e.target.value.trim()
              if (v) rename(v)
            }}
            onBlur={() => {
              if (!name.trim()) setNameDraft(lane.name)
            }}
            className={field}
          />
        </div>
      )}

      {!wipHidden && (
        <div>
          <label className={label} htmlFor="lane-wip">
            WIP limit
          </label>
          <input
            id="lane-wip"
            type="number"
            min={0}
            value={wip}
            onChange={(e) => {
              setWipDraft(e.target.value)
              const v = e.target.value.trim()
              setWip(v === '' ? undefined : Math.max(0, Math.floor(Number(v) || 0)))
            }}
            placeholder="none"
            className={`${field} w-20`}
          />
        </div>
      )}

      {setKind && (
        <div>
          <label className={label} htmlFor="lane-kind">
            Kind
          </label>
          <select
            id="lane-kind"
            value={effectiveKind ?? lane.kind ?? 'active'}
            onChange={(e) => setKind(e.target.value as LaneKind)}
            className={field}
          >
            <option value="active">Active — work is done here</option>
            <option value="queue">Queue — work waits here</option>
          </select>
        </div>
      )}

      <div>
        <label className={label} htmlFor="lane-policy">
          Policy
        </label>
        <textarea
          id="lane-policy"
          value={policy}
          onChange={(e) => {
            const v = e.target.value
            setPolicyDraft(v)
            setPolicy(v.trim() ? v : undefined)
          }}
          rows={3}
          placeholder="Rules of play: entry and exit criteria…"
          className={`${field} resize-y leading-relaxed`}
        />
      </div>

      {setCriteria && (
        <div>
          <span className={label}>Exit criteria</span>
          <ul className="space-y-1">
            {criteria.map((criterion, index) => (
              <li key={criterion.id} className="flex items-center gap-1">
                <input
                  aria-label={`Exit criterion ${index + 1}`}
                  value={criterion.text}
                  maxLength={MAX_CRITERION_TEXT}
                  onChange={(e) => setCriteriaDraft(criteria.map((c) => (c.id === criterion.id ? { ...c, text: e.target.value } : c)))}
                  onBlur={() => setCriteria(criteria)}
                  className={field}
                />
                <button
                  type="button"
                  onClick={() => {
                    const rest = criteria.filter((c) => c.id !== criterion.id)
                    setCriteriaDraft(rest)
                    setCriteria(rest)
                  }}
                  title="Remove this criterion"
                  aria-label={`Remove exit criterion ${index + 1}`}
                  className="grid h-7 w-7 shrink-0 place-items-center rounded text-slate-600 transition hover:bg-rose-50 hover:text-rose-700"
                >
                  <Trash2 size={12} />
                </button>
              </li>
            ))}
          </ul>
          {criteria.length < MAX_EXIT_CRITERIA && (
            <form
              className="mt-1 flex items-center gap-1"
              onSubmit={(e) => {
                e.preventDefault()
                const text = newCriterion.trim()
                if (!text) return
                const next = [...criteria, { id: uid(), text }]
                setCriteriaDraft(next)
                setCriteria(next)
                setNewCriterion('')
              }}
            >
              <input
                aria-label="New exit criterion"
                value={newCriterion}
                maxLength={MAX_CRITERION_TEXT}
                onChange={(e) => setNewCriterion(e.target.value)}
                placeholder="Add a criterion…"
                className={field}
              />
              <button
                type="submit"
                title="Add this criterion"
                aria-label="Add exit criterion"
                className="grid h-7 w-7 shrink-0 place-items-center rounded text-slate-600 transition hover:bg-slate-200 hover:text-slate-700"
              >
                <Plus size={12} />
              </button>
            </form>
          )}
          <p className={hint}>Items must complete these steps before moving forward.</p>
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-slate-200 pt-2">
        {top ? (
          <span />
        ) : (
          <button
            onClick={remove}
            disabled={!canRemove}
            title={canRemove ? 'Remove this lane' : removeReason ?? 'This lane cannot be removed'}
            className="flex items-center gap-1 rounded border border-rose-200 px-2 py-1 font-medium text-rose-700 transition hover:bg-rose-50 disabled:pointer-events-none disabled:border-slate-200 disabled:text-slate-400"
          >
            <Trash2 size={11} /> Remove lane
          </button>
        )}
        <button onClick={onClose} className="rounded bg-solid-indigo-600 px-2.5 py-1 font-medium text-white transition hover:bg-solid-indigo-700">
          Done
        </button>
      </div>
    </div>
  )
}
