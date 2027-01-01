import { createContext, useContext, useId, useRef, type ReactElement, type ReactNode } from 'react'
import { Check, ChevronLeft, X } from 'lucide-react'
import { useDialogFocus } from '@/lib/useDialogFocus'

/**
 * A sheet: the phone's popover.
 *
 * What a wide window shows as a menu next to its button, a phone shows as a panel from the foot of
 * the screen, where the thumb is and where nothing is hidden under it. It is a modal dialog — the
 * page behind is not part of the reading — so focus stays inside (`useDialogFocus` also owns Escape
 * and the return of the caret), and a press on the veil closes it.
 *
 * The body scrolls, the header does not, and the foot clears the home indicator by `--safe-bottom`.
 * A sheet that goes deeper (a menu's sub-menu) keeps one sheet and swaps what it shows: `onBack`
 * adds the Back control, and the caller changes `title` and the children.
 *
 * With `menu` the body is a `menu` named by the title and every `SheetItem` in it is a `menuitem`;
 * without, the sheet is a dialog of plain buttons and text. `lead` is read before the menu and is
 * not part of it: a notice, a person's name — what is said rather than chosen.
 *
 * The veil closes the sheet on `click`, not on `pointerdown`: a press that closed on the way down
 * would hand the rest of the tap — its `click` — to whatever the veil was covering, so a tap over the
 * button that opened the sheet would open it again.
 */
export function Sheet({
  open,
  onClose,
  title,
  onBack,
  menu = false,
  lead,
  children,
}: {
  open: boolean
  onClose: () => void
  /** The dialog's accessible name and its visible heading. */
  title: string
  /** Shows a Back control left of the title. */
  onBack?: () => void
  /** The body is a menu of `SheetItem`s. */
  menu?: boolean
  /** Read before the body, outside the menu. */
  lead?: ReactNode
  children: ReactNode
}): ReactElement | null {
  const ref = useRef<HTMLDivElement>(null)
  const titleId = useId()
  useDialogFocus(ref, onClose, open)

  if (!open) return null

  return (
    <>
      <div
        data-sheet-scrim
        aria-hidden="true"
        className="motion-scrim fixed inset-0 z-[60] bg-scrim/40"
        onClick={onClose}
      />
      <div
        ref={ref}
        data-sheet
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="motion-sheet fixed inset-x-0 bottom-0 z-[60] flex max-h-[85dvh] flex-col rounded-t-2xl border-t border-slate-300 bg-surface pb-[var(--safe-bottom)] pl-[var(--safe-left)] pr-[var(--safe-right)] shadow-2xl"
      >
        <header className="flex shrink-0 items-center gap-1 border-b border-slate-200 px-2">
          {onBack && (
            <button
              type="button"
              aria-label="Back"
              onClick={onBack}
              className="tap flex shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-800"
            >
              <ChevronLeft size={20} />
            </button>
          )}
          <h2
            id={titleId}
            className={`min-w-0 flex-1 truncate py-3 text-title font-semibold text-slate-900 ${onBack ? '' : 'pl-2'}`}
          >
            {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="tap flex shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 hover:text-slate-800"
          >
            <X size={20} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain py-1">
          {lead}
          <InMenu.Provider value={menu}>
            {menu ? (
              <div role="menu" aria-labelledby={titleId}>
                {children}
              </div>
            ) : (
              children
            )}
          </InMenu.Provider>
        </div>
      </div>
    </>
  )
}

/**
 * Close the sheet, then act on the next tick. The sheet hands the caret back to whatever opened it
 * as it goes; a dialog the action opens — a confirmation, a reason for a held move — must take it
 * after that, not before.
 */
export function closeThen(close: () => void, action: () => void): void {
  close()
  window.setTimeout(action, 0)
}

/** Whether a `SheetItem` stands in a menu, and so is a `menuitem`. */
const InMenu = createContext(false)

/**
 * A named part of a sheet's list: the boards of one type, the account's own rows. In a menu it is
 * a `group`, labelled by its heading.
 */
export function SheetGroup({ label, children }: { label: string; children: ReactNode }): ReactElement {
  const id = useId()
  const menu = useContext(InMenu)
  return (
    <div role={menu ? 'group' : undefined} aria-labelledby={menu ? id : undefined} className="border-t border-slate-200 pt-1 first:border-t-0">
      <div id={id} className="px-4 pb-1 pt-2 text-micro font-semibold uppercase tracking-wide text-slate-600">
        {label}
      </div>
      {children}
    </div>
  )
}

/**
 * One row of a sheet: at least 48 px tall, the whole row is the control.
 *
 * In a menu sheet it is a `menuitem`, or with `checked` set one of a set to choose from
 * (`menuitemradio`). Outside a menu it is a plain button, and `checked` says it is the current one
 * (`aria-current`). `danger` is for what deletes. A row never closes the sheet itself: what happens
 * next — close, go deeper, stay for another choice — is the caller's call in `onSelect`.
 */
export function SheetItem({
  icon,
  label,
  hint,
  trailing,
  checked,
  danger,
  disabled,
  onSelect,
}: {
  icon?: ReactNode
  label: string
  /** A second, quieter line. */
  hint?: string
  trailing?: ReactNode
  /** Makes the row one of a set: `true` is the chosen one. */
  checked?: boolean
  danger?: boolean
  disabled?: boolean
  onSelect: () => void
}): ReactElement {
  const menu = useContext(InMenu)
  return (
    <button
      type="button"
      role={menu ? (checked === undefined ? 'menuitem' : 'menuitemradio') : undefined}
      aria-checked={menu ? checked : undefined}
      aria-current={!menu && checked ? 'true' : undefined}
      disabled={disabled}
      onClick={onSelect}
      className={`flex min-h-12 w-full items-center gap-3 px-4 py-2 text-left text-title hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 ${danger ? 'text-rose-700' : 'text-slate-800'}`}
    >
      {icon && <span className="flex h-6 w-6 shrink-0 items-center justify-center">{icon}</span>}
      <span className="min-w-0 flex-1">
        <span data-sheet-label className="block truncate">
          {label}
        </span>
        {hint && <span className="block truncate text-meta text-slate-600">{hint}</span>}
      </span>
      {trailing}
      {checked && <Check size={18} aria-hidden="true" className="shrink-0 text-indigo-600" />}
    </button>
  )
}
