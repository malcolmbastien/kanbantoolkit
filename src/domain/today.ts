/**
 * Today — the workspace's personal daily pulse, derived from the current person's My work list.
 *
 * The pulse reads the same assigned entries the My work table shows, so a count and the list below
 * cannot disagree. Watched work has its own table and activity feed.
 */

import { isInitiativeItem } from './board'
import type { IssueType, Item } from './types'

export interface TodayWorkEntry {
  item: Item
  isOverdue: boolean
  isDueSoon: boolean
  isResolved: boolean
}

export interface TodayReading {
  stats: {
    openCards: number
    dueThisWeek: number
    overdue: number
    blocked: number
  }
}

/** The pulse for the person's assigned My work entries. */
export function todayReading(entries: readonly TodayWorkEntry[], issueTypes: IssueType[]): TodayReading {
  const open = entries.filter((entry) => !entry.isResolved)
  return {
    stats: {
      openCards: open.filter((entry) => !isInitiativeItem(entry.item, issueTypes)).length,
      dueThisWeek: open.filter((entry) => entry.isDueSoon).length,
      overdue: open.filter((entry) => entry.isOverdue).length,
      blocked: open.filter((entry) => Boolean(entry.item.blocked)).length,
    },
  }
}
