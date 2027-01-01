import { Clock } from 'lucide-react'
import { hasExternalLink } from '@/domain/externalLink'
import type { Item, Tag, User } from '@/domain/types'
import { cn } from '@/lib/utils'
import { DueChip } from '../DueChip'
import { CardPeople, ChecklistPill, DoneStamp, ExternalLinkChip, FOOT_CHIP, footerSurface, TagChips } from '../CardParts'

export function CardFooter({
  item,
  complete,
  done,
  doneFresh = false,
  ageDays,
  aged,
  checklistDone,
  checklistTotal,
  checklistPct,
  assignees,
  tags,
  split = false,
  blocked = false,
}: {
  item: Item
  complete: boolean
  done: boolean
  /** The item just became done; animate the stamp once. */
  doneFresh?: boolean
  ageDays?: number
  aged: boolean
  checklistDone: number
  checklistTotal: number
  checklistPct: number
  assignees: Array<User & { gone?: boolean }>
  tags?: Tag[]
  /** The Full card's meta row owns tags and sub-task progress; people join the foot facts. */
  split?: boolean
  /** A blocked card's foot joins its rose-50 surface and rose-200 rule. */
  blocked?: boolean
}) {
  const hasChecklist = checklistTotal > 0
  const hasFacts = Boolean(item.dueDate) || hasExternalLink(item) || aged || done
  if (!(hasFacts || assignees.length > 0 || (!split && (hasChecklist || Boolean(tags?.length))))) return null
  return (
    <div
      data-card-footer
      className={cn('mt-auto flex items-center justify-between gap-1.5 border-t px-1.5 py-0.5', footerSurface(blocked))}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        {!split && <TagChips tags={tags} />}
        {!split && hasChecklist && (
          <ChecklistPill done={checklistDone} total={checklistTotal} pct={checklistPct} className={FOOT_CHIP} />
        )}
        <DueChip item={item} complete={complete} className={FOOT_CHIP} />
        {aged && ageDays !== undefined && (
          <span
            className={cn('flex shrink-0 items-center gap-1 rounded-md bg-amber-50 px-1 text-micro font-semibold text-amber-700 ring-1 ring-amber-200', FOOT_CHIP)}
            title={`${ageDays} days in this lane`}
          >
            <Clock size={11} /> {ageDays}d in lane
          </span>
        )}
        {done && <DoneStamp fresh={doneFresh} />}
      </div>
      {(hasExternalLink(item) || assignees.length > 0) && (
        <div data-card-footer-end className="flex min-w-0 shrink-0 items-center gap-1">
          <ExternalLinkChip item={item} />
          <CardPeople people={assignees} />
        </div>
      )}
    </div>
  )
}
