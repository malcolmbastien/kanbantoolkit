/**
 * Objectives, the people directory and the workspace's vocabulary.
 *
 * Part of the operations contract in `./shared.ts`; `../operations.ts` re-exports it.
 */

import { objectiveRollup } from '../../src/domain/derive'
import { readUsers, readWorkspace } from '../workspace/read'
import { readVocabulary } from '../workspace/vocabulary'
import { ok, type OpCaller } from './shared'

export async function listObjectives(caller: OpCaller) {
  const state = await readWorkspace(caller.db, caller.workspaceId, { history: false })
  return ok({
    data: state.objectives.map((objective) => {
      // The window is the period's, not the objective's: an objective is due when its period ends,
      // and the record is what says when that is.
      const period = state.periods.find((candidate) => candidate.id === objective.periodId)
      return {
        id: objective.id,
        title: objective.title,
        ...(objective.description ? { description: objective.description } : {}),
        periodId: objective.periodId,
        period: period
          ? {
              id: period.id,
              name: period.name,
              ...(period.start ? { start: period.start } : {}),
              ...(period.end ? { end: period.end } : {}),
            }
          : null,
        status: objective.status,
        ...(objective.order !== undefined ? { order: objective.order } : {}),
        // The completeness the app shows: the rollup of the work that serves it, and `null` when
        // nothing does — 0% would be a worse way of saying "nothing serves this".
        completeness: objectiveRollup(objective.id, state) ?? null,
        keyResults: state.keyResults.filter((kr) => kr.objectiveId === objective.id).map((kr) => ({ id: kr.id, title: kr.title })),
      }
    }),
  })
}

export async function listPeople(caller: OpCaller) {
  // A directory is the people table, not the workspace it sits in.
  const users = await readUsers(caller.db, caller.workspaceId)
  return ok({ data: users.map((user) => ({ id: user.id, name: user.name, ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}) })) })
}

export async function whoami(caller: OpCaller) {
  return ok({
    user: {
      id: caller.user.id,
      name: caller.user.name,
      email: caller.user.email,
      ...(caller.user.avatarUrl ? { avatarUrl: caller.user.avatarUrl } : {}),
    },
    role: caller.role,
    scopes: caller.scopes,
    token: { id: caller.tokenId, ...(caller.tokenName ? { name: caller.tokenName } : {}) },
    workspaceId: caller.workspaceId,
  })
}

export async function getVocabulary(caller: OpCaller) {
  return ok(await readVocabulary(caller.db, caller.workspaceId))
}

