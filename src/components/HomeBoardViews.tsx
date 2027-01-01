import type { MouseEvent, ReactNode } from 'react'
import { Archive, ArchiveRestore, Building2, MoreVertical, Star } from 'lucide-react'
import { BAND_STYLES } from './BandBadge'
import { cn } from '@/lib/utils'
import { GENERAL_CATEGORY_ID } from '@/domain/boardOrganization'
import type { Board, BoardLabel } from '@/domain/types'
import type { HomeBoardReading, HomeReadingCell, HomeReadingTone } from '@/domain/homeReadings'

const KIND_BORDER: Record<Board['band'], string> = {
  team: 'border-t-home-team',
  program: 'border-t-home-program',
  portfolio: 'border-t-home-portfolio',
}

const TONE_CLASS: Record<HomeReadingTone, string> = {
  neutral: 'bg-slate-50 text-slate-700',
  blocked: 'bg-home-cell-blocked text-rose-700',
  waiting: 'bg-home-cell-waiting text-amber-800',
  discovery: 'bg-home-cell-discovery text-amber-900',
  success: 'bg-home-cell-success text-emerald-700',
  watch: 'bg-home-cell-waiting text-amber-800',
  risk: 'bg-home-cell-risk text-rose-700',
}

function ReadingCell({ cell }: { cell: HomeReadingCell }) {
  return (
    <div
      data-board-reading-stat={cell.key}
      className={cn('flex min-h-[46px] min-w-0 flex-col justify-between rounded-md px-1.5 py-1', TONE_CLASS[cell.tone])}
      title={`${cell.label}: ${cell.value}`}
    >
      <div className="min-h-[26px] break-words text-micro font-semibold leading-3.5">{cell.label}</div>
      <div className="font-mono text-body font-semibold leading-4 tabular-nums">{cell.value}</div>
    </div>
  )
}

function ReadingStrip({ reading }: { reading: HomeBoardReading }) {
  return (
    <div
      data-board-reading
      className="mt-1.5 grid grid-cols-4 gap-1 border-t border-slate-100 pt-1.5"
    >
      {reading.cells.map((cell) => (
        <ReadingCell key={cell.key} cell={cell} />
      ))}
    </div>
  )
}

/** The clear, separate board-kind badge: icon + Team / Program / Portfolio words. */
export function BoardKindBadge({ band }: { band: Board['band'] }) {
  const style = BAND_STYLES[band] ?? BAND_STYLES.team
  const Icon = style.icon
  return (
    <span
      data-board-kind={band}
      className={cn('inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-micro font-bold uppercase tracking-wide', style.chip)}
    >
      <Icon size={11} aria-hidden /> {style.label}
    </span>
  )
}

function labelChip(label: BoardLabel) {
  return (
    <span
      key={label.id}
      data-board-label={label.id}
      className="inline-flex max-w-28 items-center gap-1 rounded-full bg-slate-100 px-1.5 py-px text-micro font-medium text-slate-700"
    >
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ backgroundColor: label.color }} aria-hidden />
      <span className="truncate">{label.name}</span>
    </span>
  )
}

export function HomeBoardCard({
  board,
  reading,
  categoryId,
  categoryName,
  labels,
  favorite,
  menuOpen,
  menu,
  archived = false,
  onUnarchive,
  onOpen,
  onToggleFavourite,
  onToggleMenu,
}: {
  board: Board
  reading: HomeBoardReading
  categoryId?: string
  categoryName: string
  labels: BoardLabel[]
  favorite?: boolean
  menuOpen?: boolean
  menu?: ReactNode
  /** Archived cards are a reading of what is filed away: no star or menu, only Unarchive. */
  archived?: boolean
  onUnarchive?: () => void
  onOpen: () => void
  onToggleFavourite?: () => void
  onToggleMenu?: () => void
}) {
  const description = board.description?.trim() ?? ''
  // The whole card is the way into the board; its own star, menu and unarchive controls keep
  // their clicks to themselves instead of bubbling into that opening.
  const openFromCard = (event: MouseEvent<HTMLElement>) => {
    if (event.defaultPrevented) return
    const target = event.target as Element | null
    if (target?.closest('button, a, input, select, textarea, label, [role="menu"], [data-board-action]')) return
    onOpen()
  }
  return (
    <article
      data-board-card={board.id}
      data-board-archived={archived ? '' : undefined}
      onClick={openFromCard}
      className={cn(
        'group relative flex min-h-[140px] cursor-pointer flex-col rounded-xl border border-t-[3px] border-slate-200 bg-surface p-2.5 shadow-sm transition hover:border-indigo-300 hover:shadow-md',
        KIND_BORDER[board.band],
        archived && 'bg-slate-50/80',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <BoardKindBadge band={board.band} />
          <button
            type="button"
            onClick={onOpen}
            title={`Open ${board.name}`}
            className="tap mt-1 block max-w-full truncate text-left text-title font-semibold leading-5 text-slate-900 transition group-hover:text-indigo-700 focus-visible:text-indigo-700"
          >
            {board.name}
          </button>
        </div>
        <span className="flex shrink-0 items-center gap-0.5">
          {archived ? (
            <span
              data-board-archived-badge
              className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-1.5 py-0.5 text-micro font-semibold text-slate-700"
            >
              <Archive size={10} aria-hidden /> Archived
            </span>
          ) : (
            <>
              <button
                type="button"
                data-board-star={board.id}
                aria-pressed={favorite}
                aria-label={favorite ? `Remove ${board.name} from favourites` : `Add ${board.name} to favourites`}
                title={favorite ? `Remove ${board.name} from favourites` : `Add ${board.name} to favourites`}
                onClick={onToggleFavourite}
                className={cn(
                  'tap grid h-6 w-6 place-items-center rounded-md transition',
                  favorite ? 'text-amber-500 hover:bg-amber-50' : 'text-slate-400 hover:bg-slate-100 hover:text-amber-500',
                )}
              >
                <Star size={13} className={favorite ? 'fill-current' : undefined} />
              </button>
              <button
                type="button"
                data-home-board-menu-trigger={board.id}
                aria-label={`More for ${board.name}`}
                title={`More for ${board.name}`}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                onClick={onToggleMenu}
                className={cn(
                  'tap grid h-6 w-6 place-items-center rounded-md transition',
                  menuOpen ? 'bg-slate-100 text-slate-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-700',
                )}
              >
                <MoreVertical size={14} />
              </button>
            </>
          )}
        </span>
      </div>

      <p
        className="mt-1 line-clamp-2 min-h-[30px] text-meta leading-[15px] text-slate-600"
        title={description || undefined}
      >
        {description}
      </p>

      <ReadingStrip reading={reading} />

      <div className="mt-1.5 flex min-w-0 items-center gap-1.5 border-t border-slate-100 pt-1.5 text-micro text-slate-600">
        <span data-board-category={categoryId ?? board.boardCategoryId ?? GENERAL_CATEGORY_ID} className="inline-flex min-w-0 shrink items-center gap-1">
          <Building2 size={11} aria-hidden className="shrink-0 text-slate-400" />
          <span className="truncate">{categoryName}</span>
        </span>
        {labels.length > 0 && (
          <span className="ml-auto flex min-w-0 items-center gap-1">
            {labels.slice(0, 2).map(labelChip)}
            {labels.length > 2 && <span className="text-micro text-slate-600">+{labels.length - 2}</span>}
          </span>
        )}
      </div>

      {archived && (
        <div className="mt-1.5 flex items-center justify-end border-t border-slate-100 pt-1.5">
          {onUnarchive ? (
            <button
              type="button"
              data-board-unarchive={board.id}
              onClick={onUnarchive}
              title={`Unarchive ${board.name} — return it to the live boards`}
              className="tap inline-flex items-center gap-1 rounded-md border border-slate-300 bg-surface px-2 py-0.5 text-micro font-semibold text-slate-700 transition hover:border-indigo-300 hover:text-indigo-700"
            >
              <ArchiveRestore size={11} aria-hidden /> Unarchive
            </button>
          ) : (
            <span className="text-micro text-slate-600">Read-only</span>
          )}
        </div>
      )}

      {menuOpen && menu && (
        <div className="contents" onClick={(event) => event.stopPropagation()}>
          {menu}
        </div>
      )}
    </article>
  )
}
