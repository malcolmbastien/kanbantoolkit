import { useEffect, useState } from 'react'
import { BookOpen, Check, Command, Keyboard, LayoutGrid, ListChecks, LogOut, MoreHorizontal, Pencil, Plus, Search, Settings, UserRound } from 'lucide-react'
import { InboxBell } from './InboxBell'
import { AccountMenu, signOutHere, useAccountOffered } from './AccountMenu'
import { SyncNotice, useSyncNotice } from './SyncNotice'
import { ImportNotice, useImportNoticeShown } from './ImportNotice'
import { BoardPicker } from './BoardPicker'
import { BrandMark } from './BrandMark'
import { GlobalSearchLayer } from './GlobalSearch'
import { Sheet, SheetItem } from './Sheet'
import { ThemeToggle } from './ThemeToggle'
import { viewBarSplit } from './boardViews'
import type { TopBarProps } from './TopBar'
import { cn } from '@/lib/utils'
import { useAuth } from '@/lib/auth'
import { useMay } from '@/lib/permissions'
import { openShortcuts } from '@/lib/shortcutDialog'
import { openManual } from '@/lib/manualDialog'
import { openAccountMenu, openCommandPalette } from '@/lib/shellEvents'
import { useCoarsePointer } from '@/lib/viewport'
import { canAddInitiative, canDesignBoard, isAggregating, NONE_TYPE_ID } from '@/domain/board'
import { discoveryFlow } from '@/domain/flows'
import { leafLanes } from '@/domain/lanes'
import { isBoardSurface, useStore } from '@/store'

/** An icon in the narrow bar: a finger's size, no box until it is pressed. */
const ICON_BUTTON =
  'tap relative flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 active:bg-slate-200'

/** A sheet row's icon. */
const icon = (Icon: typeof Search) => <Icon size={20} aria-hidden className="text-slate-600" />

/**
 * The top bar in a narrow window.
 *
 * One row that never scrolls: home, the board's name — which takes whatever width is left and ends
 * in an ellipsis rather than pushing anything off — then New, the inbox and More. The views are at
 * the foot of the screen (`ViewBar`), and everything else the wide bar shows is under More, which is
 * a sheet like every other menu here. Same actions, same permissions, same rules as the wide bar;
 * only where they are drawn differs.
 */
export function PhoneTopBar(props: TopBarProps) {
  const { boards, boardId, editMode, showDashboard, showTimeline, showArchive, showSearch, showMetrics, showPlanning, showWorkMap, showDiscovery, showEndToEnd, showBoards, showToday, showFiles, showAdmin, onSelectBoard, views, onGoToBoards, onEditBoard, onSaveEdit, onCancelEdit, onOpenBoardSettings, cardFlows, onAddCard, onAddInitiative } = props
  const may = useMay()
  const mayWrite = may('item.write')
  const mayDesign = may('board.design')
  const maySettings = may('board.settings')
  const coarse = useCoarsePointer()
  const user = useAuth((state) => state.user)
  const workspaceName = useAuth((state) => state.workspaceName)
  const brandName = workspaceName?.trim() || 'Kanban Toolkit'
  const accountOffered = useAccountOffered()
  const syncNotice = useSyncNotice()
  const importNotice = useImportNoticeShown()
  const setMyWork = useStore((state) => state.setMyWork)
  const addCard = useStore((state) => state.addCard)
  const flows = useStore((state) => state.flows)
  const lanes = useStore((state) => state.lanes)

  const [sheet, setSheet] = useState<'more' | 'new' | null>(null)
  const [searching, setSearching] = useState(false)

  useEffect(() => {
    // A menu belongs to one board's controls; moving boards closes it.
    setSheet(null)
  }, [boardId])

  const board = boards.find((b) => b.id === boardId)
  const onBoard = !showBoards && !showToday && !showFiles && !showAdmin
  const boardActive = isBoardSurface({ showDashboard, showTimeline, showArchive, showBoards, showToday, showFiles, showMetrics, showPlanning, showWorkMap, showDiscovery, showEndToEnd, showSearch, showAdmin })
  // Discovery is a working board surface even though it is its own view tab.
  const workingBoard = boardActive || showDiscovery
  const mayDesignThisBoard = mayDesign && canDesignBoard(board)
  const inEditMode = editMode && mayDesign
  const moreViews = onBoard ? viewBarSplit(views).more : []

  // What New can make here, under the wide bar's rules: a card in each cards flow on a board that
  // renders one, an initiative where the board makes its own. One thing is made at once; more than
  // one is a choice, and the choice is a sheet.
  const makes: Array<{ key: string; label: string; hint?: string; run: () => void }> = []
  // End-to-end is a read-only reading and offers no create action. Discovery creates an option in
  // its first Ideas cell instead of a delivery Card or Initiative.
  if (workingBoard && mayWrite && !showEndToEnd && !board?.archived) {
    if (showDiscovery) {
      const flow = discoveryFlow(flows, boardId)
      const lane = flow ? leafLanes(lanes, flow.id)[0] : undefined
      if (lane) {
        makes.push({
          key: 'option',
          label: 'Option',
          run: () => addCard({ boardId, typeId: NONE_TYPE_ID, laneId: lane.id, title: 'New option' }),
        })
      }
    } else {
      if (!isAggregating(board)) {
        for (const flow of cardFlows) {
          makes.push({ key: `card:${flow.id}`, label: 'Card', hint: cardFlows.length > 1 ? flow.name : undefined, run: () => onAddCard(flow.id) })
        }
      }
      if (canAddInitiative(board)) makes.push({ key: 'initiative', label: 'Initiative', run: onAddInitiative })
    }
  }

  /**
   * Close the sheet, then act. The sheet hands the caret back to More as it goes; a dialog the
   * action opens — the palette, the search, settings — must take it after that, not before.
   */
  const then = (action: () => void) => {
    setSheet(null)
    window.setTimeout(action, 0)
  }

  const notices = Boolean(syncNotice) || importNotice

  return (
    <>
      <header
        data-top-bar
        className="flex min-h-10 flex-nowrap items-center gap-1 border-b border-slate-300 bg-slate-100 pb-0.5 pl-[calc(0.375rem+var(--safe-left))] pr-[calc(0.375rem+var(--safe-right))] pt-[calc(0.125rem+var(--safe-top))] text-slate-700 shadow-sm"
      >
        <button
          type="button"
          onClick={onGoToBoards}
          aria-label={brandName === 'Kanban Toolkit' ? 'Kanban Toolkit' : `${brandName} · Kanban Toolkit`}
          title="Workspace home"
          className={cn(ICON_BUTTON, (showBoards || showToday || showFiles || showAdmin) && 'bg-surface')}
        >
          <BrandMark className="h-7 w-7" />
        </button>

        {onBoard ? (
          <nav aria-label="Board navigation" data-board-nav className="flex min-w-0 flex-1 items-center">
            <BoardPicker boards={boards} boardId={boardId} onSelect={onSelectBoard} disabled={editMode} />
          </nav>
        ) : (
          <span className="min-w-0 flex-1 truncate px-1 text-title font-semibold tracking-tight text-slate-900">
            {brandName}
          </span>
        )}

        {workingBoard && inEditMode ? (
          // An open design is finished or abandoned here; nothing else in the bar competes with it.
          <>
            {/* The press area is a finger's; what is drawn inside it keeps the bar's own size. */}
            <button
              type="button"
              onClick={onCancelEdit}
              title="Discard the changes"
              className="tap group flex shrink-0 items-center justify-center"
            >
              <span className="flex h-8 items-center rounded-lg bg-solid-rose-600 px-3 text-meta font-semibold text-white transition group-hover:bg-solid-rose-500">
                Cancel
              </span>
            </button>
            <button type="button" onClick={onSaveEdit} title="Save the layout" className="tap group flex shrink-0 items-center justify-center">
              <span className="flex h-8 items-center gap-1 rounded-lg bg-solid-emerald-600 px-3 text-meta font-semibold text-white transition group-hover:bg-solid-emerald-500">
                <Check size={16} aria-hidden /> Save
              </span>
            </button>
          </>
        ) : (
          <>
            {makes.length > 0 && (
              <button
                type="button"
                aria-label="New"
                title={makes.length === 1 ? `New ${makes[0].label.toLowerCase()}` : 'New card or initiative'}
                aria-haspopup={makes.length > 1 ? 'dialog' : undefined}
                aria-expanded={makes.length > 1 ? sheet === 'new' : undefined}
                onClick={() => (makes.length === 1 ? makes[0].run() : setSheet('new'))}
                className="tap group flex h-8 w-8 shrink-0 items-center justify-center"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-solid-indigo-600 text-white shadow-sm transition group-hover:bg-solid-indigo-500">
                  <Plus size={20} aria-hidden />
                </span>
              </button>
            )}
            <InboxBell />
          </>
        )}

        <button
          type="button"
          aria-label="More actions"
          title="More actions"
          aria-haspopup="dialog"
          aria-expanded={sheet === 'more'}
          onClick={() => setSheet('more')}
          className={ICON_BUTTON}
        >
          <MoreHorizontal size={20} aria-hidden />
          {/* A notice lives under More here; the dot says there is one to read. */}
          {notices && <span aria-hidden className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-solid-amber-500 ring-2 ring-slate-100" />}
        </button>
      </header>

      <Sheet open={sheet === 'new'} onClose={() => setSheet(null)} title="New" menu>
        {makes.map((make) => (
          <SheetItem key={make.key} icon={icon(Plus)} label={make.label} hint={make.hint} onSelect={() => then(make.run)} />
        ))}
      </Sheet>

      <Sheet
        open={sheet === 'more'}
        onClose={() => setSheet(null)}
        title="More"
        menu
        lead={
          notices && (
            <>
              <SyncNotice variant="sheet" />
              <ImportNotice variant="sheet" />
            </>
          )
        }
      >
        <SheetItem icon={icon(Search)} label="Search the workspace" onSelect={() => then(() => setSearching(true))} />
        <SheetItem icon={icon(Command)} label="Commands" onSelect={() => then(openCommandPalette)} />
        <SheetItem icon={icon(LayoutGrid)} label="Workspace home" hint={showBoards ? 'The view you are on' : undefined} onSelect={() => then(onGoToBoards)} />
        {moreViews.map((view) => (
          <SheetItem
            key={view.id}
            icon={icon(view.icon)}
            label={view.label}
            hint={view.active ? 'The view you are on' : undefined}
            disabled={editMode}
            onSelect={() => then(view.onSelect)}
          />
        ))}
        <SheetItem icon={icon(ListChecks)} label="My work" onSelect={() => then(() => setMyWork(true))} />
        {accountOffered &&
          (user ? (
            <>
              <SheetItem
                icon={
                  <span aria-hidden className="grid h-6 w-6 place-items-center rounded-full bg-solid-emerald-600 text-micro font-semibold text-white">
                    {user.name.trim().charAt(0).toUpperCase()}
                  </span>
                }
                label={user.name}
                hint={user.email}
                onSelect={() => then(openAccountMenu)}
              />
              <SheetItem icon={icon(LogOut)} label="Sign out" onSelect={() => then(() => void signOutHere())} />
            </>
          ) : (
            <SheetItem icon={icon(UserRound)} label="Sign in" onSelect={() => then(openAccountMenu)} />
          ))}
        <SheetItem icon={icon(BookOpen)} label="Manual" onSelect={() => then(() => openManual())} />
        {/* A finger has no keys to learn. */}
        {!coarse && <SheetItem icon={icon(Keyboard)} label="Keyboard shortcuts" onSelect={() => then(openShortcuts)} />}
        <ThemeToggle variant="sheet" />
        {workingBoard && !showEndToEnd && !editMode && maySettings && !board?.archived && (
          <SheetItem icon={icon(Settings)} label="Board settings" onSelect={() => then(onOpenBoardSettings)} />
        )}
        {workingBoard && !showEndToEnd && mayDesignThisBoard && !inEditMode && !board?.archived && (
          <SheetItem icon={icon(Pencil)} label="Edit board" onSelect={() => then(onEditBoard)} />
        )}
      </Sheet>

      {searching && <GlobalSearchLayer onClose={() => setSearching(false)} />}

      {/* Mounted for its sheet and its dialogs, and so a link can still open it. */}
      <AccountMenu />
    </>
  )
}
