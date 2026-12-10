/**
 * The foot of a Full card: the facts a reader acts on, on one quiet band.
 *
 * Extracted from `Card.tsx` so the card's render path is the card's identity and state, and the
 * footer is a component with props. The data attributes and the condition that draws the band at
 * all are unchanged (task 270).
 */

import { Clock, ListChecks } from 'lucide-react'
import { hasExternalLink } from '@/domain/externalLink'
import type { Item, User } from '@/domain/types'
import { STAGE_COLOR } from '@/lib/colors'
import { cn } from '@/lib/utils'
import { DueChip } from '../DueChip'
import { PersonAvatar } from '../PersonAvatar'
import { DoneStamp, ExternalLinkChip, footerSurface } from '../CardParts'

export function CardFooter({
  item,
  complete,
  blocked,
  done,
  ageDays,
  aged,
  checklistDone,
  checklistTotal,
  checklistPct,
  assignees,
}: {
  item: Item
  complete: boolean
  blocked: boolean
  done: boolean
  ageDays?: number
  aged: boolean
  checklistDone: number
  checklistTotal: number
  checklistPct: number
  assignees: Array<User & { gone?: boolean }>
}) {
  const hasChecklist = checklistTotal > 0
  if (!(hasChecklist || aged || done || assignees.length > 0 || Boolean(item.dueDate) || hasExternalLink(item))) return null
  return (
    <div
      data-card-footer
      className={cn('mt-auto flex items-center justify-between gap-2 border-t px-3 py-1.5', footerSurface(blocked, done))}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        {hasChecklist && (
          <span
            className="flex shrink-0 items-center gap-1 rounded bg-white px-1.5 py-0.5 text-micro text-slate-600 ring-1 ring-slate-200"
            title={`Checklist: ${checklistDone} of ${checklistTotal} sub-tasks done`}
          >
            <ListChecks size={12} className="shrink-0 text-indigo-600" />
            <span className="font-semibold tabular-nums text-slate-700">
              {checklistDone}/{checklistTotal}
            </span>
            <span className="h-1.5 w-10 overflow-hidden rounded-full bg-slate-200" title={`${checklistPct}% of the checklist done`}>
              <span
                className="block h-full rounded-full transition-all"
                style={{ width: `${checklistPct}%`, backgroundColor: checklistDone === checklistTotal ? STAGE_COLOR.done : STAGE_COLOR.inProgress }}
              />
            </span>
          </span>
        )}
        <DueChip item={item} complete={complete} />
        <ExternalLinkChip item={item} />
        {aged && ageDays !== undefined && (
          <span
            className="flex shrink-0 items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-micro font-semibold text-amber-700 ring-1 ring-amber-200"
            title={`${ageDays} days in this lane`}
          >
            <Clock size={11} /> {ageDays}d in lane
          </span>
        )}
        {done && <DoneStamp />}
      </div>
      {assignees.length > 0 && (
        <span className="flex shrink-0 items-center -space-x-1.5">
          {assignees.slice(0, 3).map((u) => (
            <PersonAvatar key={u.id} user={u} gone={u.gone} className="ring-2 ring-white" />
          ))}
          {assignees.length > 3 && (
            <span
              className="grid h-6 w-6 place-items-center rounded-full bg-slate-200 text-micro font-semibold text-slate-600 ring-2 ring-white"
              title={assignees.map((u) => u.name).join(', ')}
            >
              +{assignees.length - 3}
            </span>
          )}
        </span>
      )}
    </div>
  )
}
