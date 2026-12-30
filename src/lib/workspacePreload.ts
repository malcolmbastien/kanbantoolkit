/**
 * Workspace-level screens, loaded once and warmed before they are opened.
 *
 * Today and Files are small lazy chunks, but fetching one on the click is what makes the main
 * region blank while the module arrives. Importing the same promises makes the browser's module
 * cache the one source of truth: a rail hover, focus or tap can start a fetch before the click,
 * and the shell schedules them after it has settled.
 *
 * The resolved module is kept beside its promise so a screen opened after its preload renders
 * on the first pass instead of suspending for another microtask.
 */
function screen<T>(load: () => Promise<T>) {
  let promise: Promise<T> | undefined
  let module: T | undefined
  const run = () => {
    if (promise) return promise
    const next = load()
      .then((value) => {
        module = value
        return value
      })
      .catch((error: unknown) => {
        promise = undefined
        throw error
      })
    promise = next
    return next
  }
  const preload = () => {
    void run().catch(() => {})
  }
  return { run, preload, loaded: () => module }
}

const today = screen(() => import('../components/TodayView'))
const files = screen(() => import('../components/FilesView'))

export const loadTodayView = today.run
export const loadFilesView = files.run

export const loadedTodayView = today.loaded
export const loadedFilesView = files.loaded

export const preloadTodayView = today.preload
export const preloadFilesView = files.preload

/** Warm Today and Files once the shell has painted, without competing with the first screen. */
export function preloadWorkspaceViewsSoon(): () => void {
  const timer = window.setTimeout(() => {
    preloadTodayView()
    preloadFilesView()
  }, 150)
  return () => window.clearTimeout(timer)
}
