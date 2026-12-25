import type { Graph } from './derive'
import type { Item } from './types'

/**
 * Everyone involved in an initiative, aggregated once for the drawer's Relationships list.
 *
 * The input is only the decomposition and the assignments already on the work: the initiative's
 * direct assignees come first, then the people assigned anywhere below it, with the work each
 * person carries. A person assigned both ways appears once, marked direct. An unassigned nested
 * initiative is not itself a gap when it has work below — the leaf cards beneath it are where the
 * missing owner sits.
 */
export interface InitiativeInvolvementPerson {
  personId: string
  direct: boolean
  /** Work below the initiative assigned to this person, in decomposition walk order. */
  items: Item[]
}

export interface InitiativeInvolvement {
  people: InitiativeInvolvementPerson[]
  /** Unassigned leaves below the initiative, in decomposition walk order. */
  unassigned: Item[]
}

const assigneeIds = (item: Item): string[] => [...new Set(item.assignees ?? [])]

export function initiativeInvolvement(itemId: string, graph: Graph): InitiativeInvolvement {
  const item = graph.items.find((entry) => entry.id === itemId)
  if (!item) return { people: [], unassigned: [] }

  const byId = new Map(graph.items.map((entry) => [entry.id, entry]))
  const children = new Map<string, string[]>()
  for (const edge of graph.edges) {
    if (edge.kind !== 'decomposition') continue
    const list = children.get(edge.from)
    if (list) list.push(edge.to)
    else children.set(edge.from, [edge.to])
  }

  const below: Item[] = []
  const seen = new Set<string>()
  const walk = (parentId: string) => {
    for (const childId of children.get(parentId) ?? []) {
      if (seen.has(childId)) continue
      seen.add(childId)
      const child = byId.get(childId)
      if (!child) continue
      below.push(child)
      walk(childId)
    }
  }
  walk(itemId)

  const order: string[] = []
  const peopleById = new Map<string, InitiativeInvolvementPerson>()
  const addPerson = (personId: string, direct: boolean): InitiativeInvolvementPerson => {
    let person = peopleById.get(personId)
    if (!person) {
      person = { personId, direct, items: [] }
      peopleById.set(personId, person)
      order.push(personId)
    } else if (direct) {
      person.direct = true
    }
    return person
  }

  // Direct assignees first, in their stored order, so a direct person stays marked Direct even
  // when the same read walks their cards next.
  for (const personId of assigneeIds(item)) addPerson(personId, true)
  for (const work of below) {
    for (const personId of assigneeIds(work)) addPerson(personId, false).items.push(work)
  }

  const unassigned = below.filter(
    (work) => (children.get(work.id)?.length ?? 0) === 0 && assigneeIds(work).length === 0,
  )

  return { people: order.map((personId) => peopleById.get(personId)!), unassigned }
}
