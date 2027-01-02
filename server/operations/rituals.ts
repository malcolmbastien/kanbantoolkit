/**
 * Lean ritual readings: ageing WIP, queue bottlenecks and the OKR roll-up.
 *
 * Part of the operations contract in `./shared.ts`; `../operations.ts` re-exports it. The shape is
 * the ritual's, the rules are the domain's (`src/domain/rituals.ts`), and the workspace is the
 * same one `get_board`, `list_objectives` and the dashboard read.
 */

import { okrSummaryReading, queueBottlenecksReading, wipStandupReading } from '../../src/domain/rituals'
import { no, ok, type OpCaller } from './shared'
import { readCallerWorkspace } from '../board-access'

export interface RitualOptions {
  boardId?: string
  periodId?: string
}

export async function wipStandup(caller: OpCaller, options: RitualOptions = {}) {
  const state = await readCallerWorkspace(caller)
  if (options.boardId && !state.boards.some((board) => board.id === options.boardId)) {
    return no(404, 'not_found', 'no such board')
  }
  return ok(wipStandupReading(state, options.boardId ? { boardId: options.boardId } : {}))
}

export async function queueBottlenecks(caller: OpCaller, options: RitualOptions = {}) {
  const state = await readCallerWorkspace(caller)
  if (options.boardId && !state.boards.some((board) => board.id === options.boardId)) {
    return no(404, 'not_found', 'no such board')
  }
  if (options.boardId) {
    const board = state.boards.find((candidate) => candidate.id === options.boardId)
    if (board && (board.band !== 'team' || board.archived)) {
      return no(422, 'invalid', 'queue bottlenecks read active team boards; choose a team board or omit boardId')
    }
  }
  return ok(queueBottlenecksReading(state, options.boardId ? { boardId: options.boardId } : {}))
}

export async function okrSummary(caller: OpCaller, options: RitualOptions = {}) {
  const state = await readCallerWorkspace(caller)
  if (options.periodId && !state.periods.some((period) => period.id === options.periodId)) {
    return no(404, 'not_found', 'no such period')
  }
  return ok(okrSummaryReading(state, options.periodId ? { periodId: options.periodId } : {}))
}
