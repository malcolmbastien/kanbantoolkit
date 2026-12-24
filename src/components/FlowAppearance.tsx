import { ColorSwatches } from './ColorSwatches'
import { TypeIcon, TypeIconSelect } from './TypeIcon'
import { flowColor, flowTitle } from '@/domain/flows'
import { isTypeIconKey } from '@/domain/typeIcons'
import { useStore } from '@/store'
import type { BoardBand, BoardFlow } from '@/domain/types'

/**
 * A workflow's mark: a coloured glyph when it carries one, otherwise the coloured dot the headers
 * have always worn. The colour is the same in both cases, so choosing an icon never changes what
 * the colour means.
 */
export function FlowMark({
  color,
  icon,
  size = 12,
  dot = 8,
}: {
  color: string
  icon?: string
  size?: number
  /** The diameter of the fallback dot when there is no glyph. */
  dot?: number
}) {
  const glyph = isTypeIconKey(icon) ? icon : undefined
  return (
    <span
      data-flow-mark
      data-flow-color={color}
      data-flow-icon={glyph ?? undefined}
      className="inline-flex h-4 w-4 shrink-0 items-center justify-center"
    >
      {glyph ? (
        <TypeIcon icon={glyph} size={size} style={{ color }} />
      ) : (
        <span
          aria-hidden
          className="block rounded-full"
          style={{ backgroundColor: color, width: dot, height: dot }}
        />
      )}
    </span>
  )
}

/** The colour and icon pickers shown in Edit layout for a board's own workflow. */
export function FlowAppearancePicker({ flow, band }: { flow: BoardFlow; band?: BoardBand }) {
  const setFlowColor = useStore((s) => s.setFlowColor)
  const setFlowIcon = useStore((s) => s.setFlowIcon)
  const color = flowColor(flow, band)
  const icon = isTypeIconKey(flow.icon) ? flow.icon : undefined
  const label = flowTitle(flow)
  return (
    <span className="flex shrink-0 items-center gap-1">
      <ColorSwatches value={color} onChange={(next) => setFlowColor(flow.id, next)} label={`${label} colour`} size="sm" />
      <TypeIconSelect value={icon} onChange={(next) => setFlowIcon(flow.id, next)} label={label} accent={color} size="sm" />
    </span>
  )
}
