import board from '../../../site/img/board.webp'
import connections from '../../../site/img/connections.webp'
import dashboard from '../../../site/img/dashboard.webp'
import discovery from '../../../site/img/discovery.webp'
import drawer from '../../../site/img/drawer.webp'
import flow from '../../../site/img/flow.webp'
import initiatives from '../../../site/img/initiatives.webp'
import lanes from '../../../site/img/lanes.webp'
import planning from '../../../site/img/planning.webp'
import portfolio from '../../../site/img/portfolio.webp'
import program from '../../../site/img/program.webp'
import search from '../../../site/img/search.webp'
import summary from '../../../site/img/summary.webp'
import timeline from '../../../site/img/timeline.webp'
import today from '../../../site/img/today.webp'
import workmap from '../../../site/img/workmap.webp'
import workspaceHome from '../../../site/img/workspace-home.webp'
import type { ManualImageKey } from '@/domain/manual'

/**
 * The manual reuses the public site's product screenshots instead of shipping a second set.
 * They are imported so Vite fingerprints them and serves them from this app's own origin; the
 * manual is a lazy chunk, so an image is not requested until its page is opened.
 */
export const MANUAL_IMAGES: Record<ManualImageKey, string> = {
  board,
  connections,
  dashboard,
  discovery,
  drawer,
  flow,
  initiatives,
  lanes,
  planning,
  portfolio,
  program,
  search,
  summary,
  timeline,
  today,
  workmap,
  workspaceHome,
}
