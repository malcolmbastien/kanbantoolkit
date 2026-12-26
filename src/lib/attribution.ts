/**
 * The network half of objective attribution.
 *
 * Mapping an initiative to an objective is an edge, not a card field: the structure document
 * carries boards, lanes and placements, and the item door carries content and parents. Attribution
 * therefore has its own small workspace route, the session half of the same operation `/api/v1` and
 * MCP call. A static browser has no server to tell, so it answers without a request.
 *
 * The store writes the choice locally first so the board answers at once. This answers with a
 * sentence when the server refused or could not be reached, so the caller can put the edge back.
 */
import { useAuth } from './auth'
import { TAB } from './presence'

export async function saveAttribution(itemId: string, objectiveId: string, mapped: boolean): Promise<string | undefined> {
  if (!useAuth.getState().user) return undefined
  try {
    const response = await fetch(
      `/api/workspace/objectives/${encodeURIComponent(objectiveId)}/initiatives/${encodeURIComponent(itemId)}`,
      {
        method: mapped ? 'POST' : 'DELETE',
        headers: { accept: 'application/json', 'x-kanbantoolkit-tab': TAB },
      },
    )
    if (response.ok) return undefined
    const answer = (await response.json().catch(() => null)) as { error?: unknown } | null
    return typeof answer?.error === 'string' ? answer.error : 'The objective mapping could not be saved.'
  } catch {
    return 'The objective mapping could not be saved.'
  }
}
