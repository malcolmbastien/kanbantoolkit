import { useEffect, useRef, type PointerEvent as ReactPointerEvent, type RefObject } from 'react'

/**
 * What a mouse reveals by hovering, a finger reveals by tapping.
 *
 * A note behind an info icon — a column's policy, a board's description — opens for a mouse on hover
 * and for a keyboard on focus. A finger has neither: a tap on the icon opens it, a second tap closes
 * it, and so does a tap anywhere else. The hook only answers for touch and pen, so a mouse keeps the
 * hover it had: `byTouch()` says which kind of press the last one was, for a trigger whose hover and
 * focus handlers should stand aside while a finger is in charge (a tap also fires the mouse's
 * emulated hover and focus, which would otherwise open the note a moment before the tap toggles it).
 *
 * Spread `onPointerEnter`, `onPointerDown` and `onClick` on the trigger. `ref` is the trigger; a press inside it is the
 * toggle, not "elsewhere".
 */
export function useTapToggle(
  ref: RefObject<HTMLElement | null>,
  open: boolean,
  setOpen: (open: boolean) => void,
): {
  byTouch: () => boolean
  onPointerEnter: (event: ReactPointerEvent) => void
  onPointerDown: (event: ReactPointerEvent) => void
  onClick: () => void
} {
  const touch = useRef(false)
  const setter = useRef(setOpen)
  setter.current = setOpen

  useEffect(() => {
    if (!open || !touch.current) return
    const away = (event: PointerEvent) => {
      if (ref.current?.contains(event.target as Node)) return
      setter.current(false)
    }
    document.addEventListener('pointerdown', away, true)
    return () => document.removeEventListener('pointerdown', away, true)
  }, [open, ref])

  // A pointer says what it is as it arrives, before the mouse events a tap emulates: a mouse that
  // comes back after a finger gets its hover back at once.
  const note = (event: ReactPointerEvent) => {
    touch.current = event.pointerType !== 'mouse'
  }
  return {
    byTouch: () => touch.current,
    onPointerEnter: note,
    onPointerDown: note,
    onClick: () => {
      if (touch.current) setOpen(!open)
    },
  }
}
