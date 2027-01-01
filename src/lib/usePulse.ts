import { useEffect, useRef, useState } from 'react'

/**
 * A short-lived "this just became true" flag for state-change motion.
 *
 * Initial mount never pulses: a card that is already done, or already blocked, should arrive
 * still. Only a transition from false to true turns the flag on, and it turns itself off after
 * `duration` so the card's class can drop once the animation has played.
 */
export function usePulse(active: boolean, duration = 320): boolean {
  const previous = useRef(active)
  const [pulsing, setPulsing] = useState(false)

  if (active !== previous.current) {
    previous.current = active
    setPulsing(active)
  }

  useEffect(() => {
    if (!pulsing) return
    const timer = window.setTimeout(() => setPulsing(false), duration)
    return () => window.clearTimeout(timer)
  }, [pulsing, duration])

  return pulsing
}
