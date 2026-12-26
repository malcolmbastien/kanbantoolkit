import { Pencil } from 'lucide-react'
import { flowColor, flowTitle } from '@/domain/flows'
import { flowIconKey, typeIconKey } from '@/domain/typeIcons'
import { useStore } from '@/store'
import { cn } from '@/lib/utils'
import type { BoardBand, BoardFlow } from '@/domain/types'
import { TypeIcon } from './TypeIcon'
import { AppearancePicker } from './AppearancePicker'

/**
 * A workflow's mark: a coloured glyph. Workflows resolve to their default Card or Initiative glyph
 * through `flowIconKey`, so no workflow header falls back to a plain dot.
 */
export function FlowMark({
  color,
  icon,
  size = 16,
}: {
  color: string
  icon?: string
  size?: number
}) {
  const glyph = typeIconKey(icon)
  if (!glyph) return null
  return (
    <span
      data-flow-mark
      data-flow-color={color}
      data-flow-icon={glyph}
      className="inline-flex h-5 w-5 shrink-0 items-center justify-center"
    >
      <TypeIcon icon={glyph} size={size} strokeWidth={2.35} style={{ color }} />
    </span>
  )
}

/**
 * The workflow's appearance control while Edit layout is open. Where the name is editable it is
 * one control containing the mark and name; pressing it opens one panel for the Name field, colour
 * presets and icon choices. Linked or fixed-name bands use only the mark as the appearance trigger.
 */
export function FlowAppearancePicker({
  flow,
  band,
  name,
  onRename,
}: {
  flow: BoardFlow
  band?: BoardBand
  /** The editable heading shown with the mark inside the single control. */
  name?: string
  onRename?: (name: string) => void
}) {
  const setFlowColor = useStore((s) => s.setFlowColor)
  const setFlowIcon = useStore((s) => s.setFlowIcon)
  const color = flowColor(flow, band)
  const glyph = flowIconKey(flow)
  const label = flowTitle(flow)
  const fallback = flow.kind === 'initiatives' ? 'initiative' : 'card'
  const combined = Boolean(name !== undefined && onRename)
  return (
    <AppearancePicker
      color={color}
      icon={flow.icon}
      fallback={fallback}
      label={label}
      name={name}
      onRename={onRename}
      onChangeColor={(next) => setFlowColor(flow.id, next)}
      onChangeIcon={(next) => setFlowIcon(flow.id, next)}
      buttonLabel={combined ? `Edit workflow ${label}` : `Edit ${label} appearance`}
      buttonTitle={combined ? 'Edit name, colour and icon' : 'Edit workflow appearance'}
      buttonAttrs={{ 'data-flow-appearance-trigger': '' }}
      buttonClassName={(open) =>
        combined
          ? cn(
              'inline-flex min-w-0 max-w-full shrink-0 items-center gap-1.5 rounded-md border border-dashed border-indigo-300 bg-indigo-50/60 px-1.5 py-0.5 text-left transition hover:border-indigo-400 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500',
              open && 'border-solid border-indigo-500 bg-indigo-100',
            )
          : cn(
              'relative inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-dashed border-indigo-300 bg-indigo-50/60 transition hover:border-indigo-400 hover:bg-indigo-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-indigo-500',
              open && 'border-solid border-indigo-500 bg-indigo-100',
            )
      }
    >
      {({ color: current, open }) => (
        <>
          <span
            data-flow-mark
            data-flow-color={current}
            data-flow-icon={glyph}
            className="relative inline-flex h-5 w-5 shrink-0 items-center justify-center"
          >
            <TypeIcon icon={glyph} size={16} strokeWidth={2.35} style={{ color: current }} />
            {!combined && (
              <span
                aria-hidden
                data-flow-mark-edit-cue=""
                className="pointer-events-none absolute -bottom-1.5 -right-1.5 grid h-3 w-3 place-items-center rounded-full border border-indigo-300 bg-surface text-indigo-600 shadow-xs"
              >
                <Pencil size={8} strokeWidth={2.5} />
              </span>
            )}
          </span>
          {combined && (
            <>
              <span className="min-w-0 max-w-[16rem] truncate text-title font-semibold text-slate-800">{name}</span>
              <Pencil
                size={12}
                strokeWidth={2.25}
                className={cn('shrink-0 text-indigo-600 transition', open && 'scale-95')}
                aria-hidden
                data-flow-title-edit-cue=""
              />
            </>
          )}
        </>
      )}
    </AppearancePicker>
  )
}
