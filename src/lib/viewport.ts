import { useSyncExternalStore } from 'react'

/**
 * The three conditions the layout asks, outside the stylesheet.
 *
 * Measures are Tailwind variants (`phone:`, `handheld:`, `pointer-coarse:`, defined in `index.css`);
 * a hook is for the few places where the *structure* differs — a sheet instead of a popover, a hold
 * instead of a drag threshold. The strings here and the variants there are one definition said
 * twice, and `viewport.test.ts` pins these.
 */

/** A narrow window: the phone's own shell. */
export const PHONE_QUERY = '(max-width: 639.98px)'

/** A narrow or short window: a phone in either hand position. Panels cover the screen. */
export const HANDHELD_QUERY = '(max-width: 639.98px), (max-height: 479.98px)'

/** A pointer that is a finger. */
export const COARSE_QUERY = '(pointer: coarse)'

function available(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function'
}

/** Whether a media query holds now, for use outside React. `false` where there is no `matchMedia`. */
export function matches(query: string): boolean {
  return available() && window.matchMedia(query).matches
}

function subscriber(query: string): (listener: () => void) => () => void {
  return (listener) => {
    if (!available()) return () => {}
    const list = window.matchMedia(query)
    list.addEventListener('change', listener)
    return () => list.removeEventListener('change', listener)
  }
}

// One subscribe function per query, made once: `useSyncExternalStore` resubscribes when it changes.
const subscribePhone = subscriber(PHONE_QUERY)
const subscribeHandheld = subscriber(HANDHELD_QUERY)
const subscribeCoarse = subscriber(COARSE_QUERY)

/** The window is narrow. Re-renders when it crosses the line, as a phone does on turning. */
export function usePhone(): boolean {
  return useSyncExternalStore(subscribePhone, () => matches(PHONE_QUERY), () => false)
}

/** The window is narrow or short. */
export function useHandheld(): boolean {
  return useSyncExternalStore(subscribeHandheld, () => matches(HANDHELD_QUERY), () => false)
}

/** The main pointer is a finger, whatever the size of the window. */
export function useCoarsePointer(): boolean {
  return useSyncExternalStore(subscribeCoarse, () => matches(COARSE_QUERY), () => false)
}
