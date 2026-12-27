import type { ViewSnapshot } from '@/domain/filters'
import { encodeViewSnapshot } from '@/domain/filters'
import { urlQuery, type Place } from './url'

/** The app's own base URL, without a query, so a shared link stays on the same deployment. */
export function appBaseUrl(location: Pick<Location, 'origin' | 'pathname'> = window.location): string {
  return `${location.origin}${location.pathname}`
}

/**
 * A self-contained link to a board view: the place (board, view and Search query) plus the view
 * snapshot in one URL-safe token. Opening it applies the snapshot even in a browser that has
 * never saved the view; the token is then normalised away like every other intention.
 */
export function shareViewUrl(
  place: Pick<Place, 'boardId' | 'view'> & { q?: string },
  snapshot: ViewSnapshot,
  base: string = appBaseUrl(),
): string {
  const target: Place = {
    boardId: place.boardId,
    view: place.view,
    itemId: null,
    ...(place.q?.trim() ? { q: place.q.trim() } : {}),
  }
  const query = urlQuery(target)
  return `${base}${query ? `${query}&` : '?'}viewState=${encodeViewSnapshot(snapshot)}`
}
