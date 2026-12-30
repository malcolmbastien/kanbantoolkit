/**
 * The workspace's shape, the file it exports and the file it imports.
 *
 * Part of the operations contract in `./shared.ts`; `../operations.ts` re-exports it.
 */

import { cardsFlows } from '../../src/domain/flows'
import { isInitiativeItem } from '../../src/domain/board'
import { readWorkspace } from '../workspace/read'
import { writeWorkspace } from '../workspace/write'
import { parseWorkspace } from '../workspace/validate'
import { WORKSPACE_SCHEMA } from '../workspace/schema'
import { statement } from '../audit'
import { no, ok, tree, type OpCaller } from './shared'
import type { Workspace } from '../workspace/types'

/** Who is acting: resolved from a bearer token, never from a request body. */

export async function workspaceSummary(caller: OpCaller) {
  const state = await readWorkspace(caller.db, caller.workspaceId, { history: false })
  const placements = new Map(state.placements.map((p) => [p.itemId, p]))
  const inLane = (laneId: string) => state.items.filter((item) => placements.get(item.id)?.laneId === laneId && !item.archived).length
  return ok({
    boards: state.boards.map((board) => ({
      id: board.id,
      name: board.name,
      band: board.band,
      ...(board.boardCategoryId ? { boardCategoryId: board.boardCategoryId } : {}),
      ...(board.labelIds?.length ? { labelIds: board.labelIds } : {}),
      archived: Boolean(board.archived),
      items: state.placements.filter((p) => p.boardId === board.id).length,
    })),
    counts: {
      items: state.items.filter((item) => !item.archived).length,
      archived: state.items.filter((item) => item.archived).length,
      initiatives: state.items.filter((item) => isInitiativeItem(item, state.issueTypes) && !item.archived).length,
      people: state.users.length,
      objectives: state.objectives.length,
    },
    // The columns of the first team board, because "what is in Done" is the first question an agent
    // asks and a lane id is what it needs to ask it. Every cards flow is named here: a board may
    // carry several, and an agent that took the first as the whole board would plan blind.
    ...(() => {
      const board = state.boards.find((b) => b.band === 'team' && !b.archived)
      if (!board) return { lanes: undefined, flows: [] }
      const columns = (flow: (typeof state.flows)[number]) =>
        tree(state.lanes, flow).map((lane) => ({
          id: lane.id,
          name: lane.name,
          stage: lane.stage,
          items: inLane(lane.id),
        }))
      const cards = cardsFlows(state.flows, board.id)
      const first = cards[0]
      return {
        // The same columns the app's board renders, one entry per cards flow.
        flows: cards.map((flow) => ({ id: flow.id, name: flow.name, columns: columns(flow) })),
        // The legacy list: the first cards flow's columns, each saying which flow it is.
        lanes: first ? columns(first).map((lane) => ({ ...lane, flow: first.name })) : [],
      }
    })(),
  })
}

export async function exportFile(caller: OpCaller) {
  const state = await readWorkspace(caller.db, caller.workspaceId)
  return ok({ schema: WORKSPACE_SCHEMA, ...state })
}

export async function importFile(caller: OpCaller, body: unknown) {
  // The only question is whether the workspace is empty; history is not part of it.
  const state = await readWorkspace(caller.db, caller.workspaceId, { history: false })
  if (state.boards.length) {
    return no(409, 'not_empty', 'this workspace already has boards; import is for a fresh instance', { boards: state.boards.length })
  }
  const workspace = parseWorkspace(body as Workspace | null)
  if (!workspace) return no(422, 'invalid', 'that is not a workspace this server can read')
  await writeWorkspace(
    caller.db,
    workspace,
    caller.workspaceId,
    statement({
      actorId: caller.user.id,
      action: 'workspace.import',
      targetType: 'workspace',
      data: { boards: workspace.boards.length, items: workspace.items.length, token: caller.tokenId },
    }),
  )
  return ok({ imported: { boards: workspace.boards.length, items: workspace.items.length } })
}

