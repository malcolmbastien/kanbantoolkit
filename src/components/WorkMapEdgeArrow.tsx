import { cn } from '@/lib/utils'

/** Decorative chevron arrowhead drawn on a Work map edge, matching the line's colour and state. */
export function WorkMapEdgeArrow({
  edgeId,
  end,
  d,
  tone,
  active,
  dim,
  strokeWidth,
}: {
  edgeId: string
  end: 'start' | 'end'
  d: string
  tone: 'indigo' | 'rose'
  active: boolean
  dim: boolean
  strokeWidth: number
}) {
  const toneClass =
    tone === 'rose'
      ? active
        ? 'stroke-rose-600 opacity-100'
        : 'stroke-rose-400 opacity-70'
      : active
        ? 'stroke-indigo-600 opacity-100'
        : 'stroke-indigo-300 opacity-60'
  return (
    <path
      data-workmap-edge-arrow={edgeId}
      data-workmap-arrow-end={end}
      data-workmap-edge-active={active ? 'true' : undefined}
      data-workmap-edge-dim={dim ? 'true' : undefined}
      d={d}
      fill="none"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn('transition-opacity duration-150 motion-reduce:transition-none', toneClass, dim && 'opacity-15')}
    />
  )
}
