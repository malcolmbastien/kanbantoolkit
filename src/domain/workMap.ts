import { boardInitiatives } from './board'
import { effectiveStage, isDeliveryWorkStage } from './lanes'
import { lineageOf, rollupOf, type Graph } from './derive'
import { initialsOf, peopleOf } from './users'
import type { Edge, IssueType, Item, Lane, Placement, Stage, User } from './types'

/**
 * The Work map's derived graph: live initiatives on one team board and the people working on
 * them.
 *
 * Cards are abstracted — they never become nodes. A person is connected to an initiative when
 * they are assigned to the initiative itself or to a live card that rolls up beneath it on this
 * board; a card with no initiative parent (or only an initiative from another board) contributes
 * nothing, and a person who only works on such cards does not appear. Everything is derived from
 * existing assignments, placements and decomposition edges: nothing is stored, and a board switch
 * or edit is seen on the next read.
 */

export interface WorkMapInput {
  boardId: string
  items: Item[]
  edges: Edge[]
  placements: Placement[]
  lanes: Lane[]
  issueTypes: IssueType[]
  users: User[]
}

export interface WorkMapWorkNode {
  /** Stable graph id: `work:<itemId>`. */
  id: string
  itemId: string
  title: string
  stage: Stage
  /** Person node ids connected to this initiative, in deterministic order. */
  personNodeIds: string[]
}

export interface WorkMapPersonNode {
  /** Stable graph id: `person:<userId>`. */
  id: string
  personId: string
  name: string
  initials: string
  avatarUrl?: string
  /** The account behind the assignment was removed; the work still names them. */
  gone: boolean
  /** Work node ids this person is connected to, in initiative placement order. */
  workNodeIds: string[]
}

export interface WorkMapEdge {
  id: string
  workNodeId: string
  personNodeId: string
}

export interface WorkMap {
  boardId: string
  initiatives: WorkMapWorkNode[]
  people: WorkMapPersonNode[]
  edges: WorkMapEdge[]
}

export const workNodeId = (itemId: string) => `work:${itemId}`
export const personNodeId = (userId: string) => `person:${userId}`

const assigneeIds = (item: Item): string[] => [...new Set(item.assignees ?? [])].filter(Boolean)

export function buildWorkMap(input: WorkMapInput): WorkMap {
  const { boardId, items, edges, placements, lanes, issueTypes, users } = input
  const graph: Graph = { items, edges, links: [], placements, lanes }
  const initiatives = boardInitiatives(graph, boardId, issueTypes)
  const initiativeIds = new Set(initiatives.map((item) => item.id))
  const subtaskTypeId = issueTypes.find((type) => type.name === 'Sub-task')?.id

  // Live cards placed on this board, in placement order. A card's place is the board's own work;
  // cards elsewhere do not leak in through the hierarchy.
  const seenCards = new Set<string>()
  const cards: Item[] = []
  for (const placement of placements) {
    if (placement.boardId !== boardId || seenCards.has(placement.itemId)) continue
    const item = items.find((candidate) => candidate.id === placement.itemId)
    if (!item || seenCards.has(item.id)) continue
    if (!isDeliveryWorkStage(effectiveStage(lanes, placement.laneId))) continue
    seenCards.add(item.id)
    if (item.archived || item.typeId === subtaskTypeId || initiativeIds.has(item.id)) continue
    if (initiativeIds.size === 0) continue
    cards.push(item)
  }

  // The board initiatives a card rolls up to, in ancestor order (root first). A card with no
  // initiative ancestor on this board contributes no people anywhere.
  const cardInitiativeIds = new Map<string, string[]>()
  for (const card of cards) {
    const ancestorIds = lineageOf(card.id, graph)
      .map((item) => item.id)
      .filter((id) => id !== card.id && initiativeIds.has(id))
    if (ancestorIds.length > 0) cardInitiativeIds.set(card.id, ancestorIds)
  }

  const peopleById = new Map<string, WorkMapPersonNode>()
  const workNodes: WorkMapWorkNode[] = []
  const edgeKeys = new Set<string>()
  const outputEdges: WorkMapEdge[] = []

  for (const initiative of initiatives) {
    const workId = workNodeId(initiative.id)
    const personIds: string[] = []
    const seenPeople = new Set<string>()
    const addPerson = (personId: string) => {
      if (!personId || seenPeople.has(personId)) return
      seenPeople.add(personId)
      personIds.push(personId)
    }

    for (const personId of assigneeIds(initiative)) addPerson(personId)
    for (const card of cards) {
      if (!cardInitiativeIds.get(card.id)?.includes(initiative.id)) continue
      for (const personId of assigneeIds(card)) addPerson(personId)
    }

    workNodes.push({
      id: workId,
      itemId: initiative.id,
      title: initiative.title,
      stage: rollupOf(initiative.id, graph).bucket,
      personNodeIds: personIds.map(personNodeId),
    })

    for (const personId of personIds) {
      const personNode = personNodeId(personId)
      let person = peopleById.get(personNode)
      if (!person) {
        const [resolved] = peopleOf(users, [personId])
        person = {
          id: personNode,
          personId,
          name: resolved.name,
          initials: initialsOf(resolved.name),
          ...(resolved.avatarUrl ? { avatarUrl: resolved.avatarUrl } : {}),
          gone: resolved.gone,
          workNodeIds: [],
        }
        peopleById.set(personNode, person)
      }
      if (!person.workNodeIds.includes(workId)) person.workNodeIds.push(workId)
      const edgeId = `${workId}|${personNode}`
      if (!edgeKeys.has(edgeId)) {
        edgeKeys.add(edgeId)
        outputEdges.push({ id: edgeId, workNodeId: workId, personNodeId: personNode })
      }
    }
  }

  return {
    boardId,
    initiatives: workNodes,
    people: [...peopleById.values()],
    edges: outputEdges,
  }
}

export const isWorkNodeId = (id: string | null | undefined): boolean => Boolean(id?.startsWith('work:'))
export const isPersonNodeId = (id: string | null | undefined): boolean => Boolean(id?.startsWith('person:'))

export function workNodeOf(map: WorkMap, id: string | null | undefined): WorkMapWorkNode | undefined {
  return id && isWorkNodeId(id) ? map.initiatives.find((node) => node.id === id) : undefined
}

export function personNodeOf(map: WorkMap, id: string | null | undefined): WorkMapPersonNode | undefined {
  return id && isPersonNodeId(id) ? map.people.find((node) => node.id === id) : undefined
}

export function peopleOnWork(map: WorkMap, workNodeIdValue: string): WorkMapPersonNode[] {
  const work = workNodeOf(map, workNodeIdValue)
  if (!work) return []
  const people = new Map(map.people.map((person) => [person.id, person]))
  return work.personNodeIds.map((id) => people.get(id)).filter((person): person is WorkMapPersonNode => Boolean(person))
}

export function workOfPerson(map: WorkMap, personNodeIdValue: string): WorkMapWorkNode[] {
  const person = personNodeOf(map, personNodeIdValue)
  if (!person) return []
  const work = new Map(map.initiatives.map((node) => [node.id, node]))
  return person.workNodeIds.map((id) => work.get(id)).filter((node): node is WorkMapWorkNode => Boolean(node))
}

/**
 * The nodes matching a search query. Matching a person also lights the initiatives they work
 * on; matching an initiative also lights the people on it. Other nodes stay as context.
 */
export function matchWorkMap(map: WorkMap, query: string): { workNodeIds: Set<string>; personNodeIds: Set<string> } | null {
  const needle = query.trim().toLowerCase()
  if (!needle) return null
  const workNodeIds = new Set<string>()
  const personNodeIds = new Set<string>()
  for (const work of map.initiatives) {
    if (work.title.toLowerCase().includes(needle)) {
      workNodeIds.add(work.id)
      for (const personId of work.personNodeIds) personNodeIds.add(personId)
    }
  }
  for (const person of map.people) {
    if (`${person.name} ${person.initials}`.toLowerCase().includes(needle)) {
      personNodeIds.add(person.id)
      for (const workId of person.workNodeIds) workNodeIds.add(workId)
    }
  }
  return { workNodeIds, personNodeIds }
}
