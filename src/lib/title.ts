import type { ViewName } from './url'

/**
 * What the document is called — in the tab, in history, in a bookmark.
 *
 * The board is the page, so its name leads and stays put while a card is opened and closed over
 * it. The view (Dashboard, Timeline, …) follows, saying which surface of that board is showing,
 * and the product is always last. The open card is deliberately not part of the name: a tab that
 * changes every time a drawer opens makes the board harder to find, not easier.
 */
const PRODUCT = 'Kanban Toolkit'

const VIEW_LABEL: Record<ViewName, string | null> = {
  board: null,
  discovery: 'Discovery',
  'end-to-end': 'End-to-end',
  dashboard: 'Dashboard',
  timeline: 'Timeline',
  planning: 'Planning',
  flow: 'Flow',
  workmap: 'Work map',
  archive: 'Archive',
  search: 'Search',
  boards: 'Workspace Home',
  today: 'Today',
  files: 'Files',
  admin: 'Workspace settings',
}

export function headingFor(place: { view: ViewName; board?: string }): string {
  // The workspace home and Workspace settings belong to the organisation, not to the board a
  // person came from, so that board does not lead their name.
  const organisation = place.view === 'boards' || place.view === 'today' || place.view === 'files' || place.view === 'admin'
  const parts = [organisation ? undefined : place.board, VIEW_LABEL[place.view]].filter(
    (part): part is string => Boolean(part),
  )
  // A board called "Admin" should not read "Admin · Admin"; a repeated part is said once.
  const said = parts.filter((part, i) => parts.indexOf(part) === i)
  return said.join(' · ') || PRODUCT
}

export function titleFor(place: { view: ViewName; board?: string }, workspaceName?: string | null): string {
  const heading = headingFor(place)
  const product = workspaceName?.trim() || PRODUCT
  return heading === PRODUCT ? product : `${heading} · ${product}`
}
