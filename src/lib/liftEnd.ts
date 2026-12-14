/**
 * The ways a press by touch can end that its pointer never reports.
 *
 * A lift ends on `pointerup` or `pointercancel`. Neither is promised: a capture can be lost, and a tab
 * put away mid-drag may never hear of the finger again. A lift that does not end keeps the page's
 * scrolling switched off until a reload, so these are the fallbacks: the last finger leaving the
 * screen (`touchend`), the browser taking the touch away (`touchcancel`) and the page being hidden.
 * Each calls `end` — the press's own finish, which must be safe to call twice — and the pointer's
 * answer, which comes first wherever it comes at all, is given a turn to arrive before a touch's.
 *
 * `targets` are where the touch is heard: the window, and the card itself, because a touch keeps
 * aiming at the element it began on even once that has left the document. Returns the way to stop
 * listening.
 */
export function whenLiftLost(
  targets: EventTarget[],
  page: EventTarget & { visibilityState: DocumentVisibilityState },
  end: () => void,
): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined
  const touchOver = (event: Event) => {
    const touches = (event as TouchEvent).touches
    if (touches && touches.length > 0) return
    if (timer === undefined) timer = setTimeout(end, 0)
  }
  const hidden = () => {
    if (page.visibilityState === 'hidden') end()
  }
  for (const target of targets) {
    target.addEventListener('touchend', touchOver)
    target.addEventListener('touchcancel', touchOver)
  }
  page.addEventListener('visibilitychange', hidden)
  return () => {
    if (timer !== undefined) clearTimeout(timer)
    for (const target of targets) {
      target.removeEventListener('touchend', touchOver)
      target.removeEventListener('touchcancel', touchOver)
    }
    page.removeEventListener('visibilitychange', hidden)
  }
}
