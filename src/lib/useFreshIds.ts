import { useEffect, useLayoutEffect, useRef, useState } from 'react'

/** The separator used to compare an id list without relying on array identity. */
const KEY_SEPARATOR = '\u0001'

/**
 * The ids that just entered a rendered set: an arriving card, or a completion becoming true.
 *
 * The first render is always still — a board opening does not animate its whole collection. A
 * later render that adds an id the hook has not seen marks it for one short window, then clears
 * it so the class can drop after the animation has played. A surface that is unmounted and mounted
 * again starts with a fresh `seen` set and stays still too.
 */
export function useFreshIds(ids: readonly string[], duration = 320, scope = ''): ReadonlySet<string> {
  const key = ids.join(KEY_SEPARATOR)
  const seen = useRef<Set<string> | null>(null)
  const seenScope = useRef(scope)
  const timers = useRef(new Map<string, number>())
  const [arriving, setArriving] = useState<ReadonlySet<string>>(() => new Set())

  useLayoutEffect(() => {
    const next = new Set(key ? key.split(KEY_SEPARATOR) : [])
    if (seen.current === null || seenScope.current !== scope) {
      seenScope.current = scope
      seen.current = next
      for (const timer of timers.current.values()) window.clearTimeout(timer)
      timers.current.clear()
      setArriving((current) => (current.size === 0 ? current : new Set()))
      return
    }
    const fresh = [...next].filter((id) => !seen.current!.has(id))
    seen.current = next
    if (fresh.length === 0) return

    setArriving((current) => {
      const updated = new Set(current)
      for (const id of fresh) updated.add(id)
      return updated
    })
    for (const id of fresh) {
      const existing = timers.current.get(id)
      if (existing !== undefined) window.clearTimeout(existing)
      const timer = window.setTimeout(() => {
        timers.current.delete(id)
        setArriving((current) => {
          if (!current.has(id)) return current
          const updated = new Set(current)
          updated.delete(id)
          return updated
        })
      }, duration)
      timers.current.set(id, timer)
    }
  }, [key, duration, scope])

  useEffect(
    () => () => {
      for (const timer of timers.current.values()) window.clearTimeout(timer)
      timers.current.clear()
    },
    [],
  )

  return arriving
}
