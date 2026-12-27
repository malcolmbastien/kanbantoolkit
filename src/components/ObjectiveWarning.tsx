import { TriangleAlert } from 'lucide-react'
import type { PortfolioRow } from '@/domain/portfolio'
import { cn } from '@/lib/utils'

/**
 * The focused objective's rolled-up warning callout: compact and only shown when the work below
 * raises risk or watch findings. The health and progress readings live on the Objectives rail
 * entries rather than being repeated as tiles here, so the focused panel spends its space on the
 * objective's own words, mapped initiatives and the reasons behind those warnings.
 */
export function ObjectiveWarning({ reading }: { reading: PortfolioRow }) {
  const level = reading.health.level

  // One compact warning per serving initiative that raised a reason, with the rule's own badge.
  const causes = new Map<string, { initiativeId: string; initiativeTitle: string; items: Array<{ flag: string; label: string; why: string }> }>()
  for (const flag of reading.health.flags) {
    for (const cause of flag.causes) {
      const existing = causes.get(cause.initiativeId)
      const item = { flag: flag.flag, label: cause.label, why: cause.why }
      if (existing) existing.items.push(item)
      else causes.set(cause.initiativeId, { initiativeId: cause.initiativeId, initiativeTitle: cause.initiativeTitle, items: [item] })
    }
  }
  const reasons = [...causes.values()]
  const shown = reasons.slice(0, 3)

  if (!(reasons.length > 0 && level !== 'healthy')) return null

  return (
    <div
      role="note"
      aria-label="Rolled-up issues"
      data-objective-warning
      data-objective-health={level}
      data-objective-health-callout={level}
      className={cn(
        'min-w-0 w-fit max-w-md rounded-md border px-2.5 py-2 text-micro leading-snug',
        level === 'atRisk' ? 'border-rose-200 bg-rose-50 text-rose-800' : 'border-amber-200 bg-amber-50 text-amber-800',
      )}
    >
      <div className="flex items-start gap-1.5">
        <TriangleAlert size={12} aria-hidden className="mt-0.5 shrink-0" />
        <div className="min-w-0">
          <div className="text-micro font-bold uppercase tracking-wide">
            Rolled-up issues ({level === 'atRisk' ? 'At risk' : 'Watch'})
          </div>
          <div className="mt-0.5 flex flex-wrap gap-x-2 gap-y-0.5">
            {shown.map((reason) => (
              <span key={reason.initiativeId} data-objective-health-reason={reason.initiativeId}>
                <span className="font-semibold">{reason.initiativeTitle}</span>
                <span> — </span>
                {reason.items.map((item, index) => (
                  <span key={item.flag} title={item.why}>
                    {index > 0 && <span aria-hidden> · </span>}
                    {item.label}
                  </span>
                ))}
              </span>
            ))}
            {reasons.length > shown.length && (
              <span data-objective-health-more>+{reasons.length - shown.length} more</span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
