import { useEffect, useState } from 'react'
import { HANDHELD_QUERY, matches } from './viewport'

/**
 * The entrance class for a side panel.
 *
 * A wide side panel slides in from the right once when it mounts. A handheld panel covers the
 * whole screen instead of sitting beside a board, so it arrives instantly and never plays the
 * drawer slide when the window turns into a wide one.
 */
export function usePanelEntrance(): string {
  const [settled, setSettled] = useState(() => matches(HANDHELD_QUERY))

  useEffect(() => {
    if (settled) return
    const timer = window.setTimeout(() => setSettled(true), 320)
    return () => window.clearTimeout(timer)
  }, [settled])

  return settled ? 'motion-drawer motion-drawer-settled' : 'motion-drawer'
}
