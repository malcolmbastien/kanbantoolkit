/**
 * One cancellable timeout for a network operation.
 *
 * A plain `AbortController` driven by a timer rather than `AbortSignal.timeout`: the controller and
 * timer are ordinary platform calls every runtime here has, the caller can cancel the timer the
 * moment the work finishes, and a test can advance it with fake timers.
 */

export interface Deadline {
  signal: AbortSignal
  cancel(): void
}

export function deadline(ms: number): Deadline {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), ms)
  ;(timer as unknown as { unref?: () => void }).unref?.()
  return {
    signal: controller.signal,
    cancel: () => clearTimeout(timer),
  }
}
