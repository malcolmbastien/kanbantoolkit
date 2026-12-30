import { boardInitiatives } from './board'
import { effectiveStage, isDeliveryWorkStage, isDiscoveryStage } from './lanes'
import { lineageOf, rollupOf, type Graph } from './derive'
import { initialsOf, peopleOf } from './users'
import type { DiscoveryStage, Edge, IssueType, Item, Lane, Placement, Stage, User } from './types'

/**
 * The Work map's derived graph: live initiatives on one team board, one aggregated Discovery
 * group, and the people working on them.
 *
 * Cards are abstracted — they never become nodes. A person is connected to an initiative when
 * they are assigned to the initiative itself or to a live delivery card that rolls up beneath it
 * on this board; a delivery card with no initiative parent (or only an initiative from another
 * board) contributes nothing. Live discovery options are not nodes either: everyone assigned to
 * one is connected to a single **Discovery** group instead, so people who only shape options are
 * still part of the map without turning every option into a node. Everything is derived from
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

interface WorkMapWorkBase {
  /** Stable graph id: `work:<itemId>` for an initiative, `discovery:<boardId>` for the group. */
  id: string
  title: string
  /** Person node ids connected to this work, in deterministic order. */
  personNodeIds: string[]
}

export interface WorkMapInitiativeNode extends WorkMapWorkBase {
  kind: 'initiative'
  itemId: string
  stage: Stage
}

export interface WorkMapDiscoveryOption {
  itemId: string
  title: string
  stage: DiscoveryStage
  /** Person node ids assigned directly to this option. */
  personNodeIds: string[]
}

export interface WorkMapDiscoveryNode extends WorkMapWorkBase {
  kind: 'discovery'
  /** The live discovery options assigned to this board, in placement order. */
  options: WorkMapDiscoveryOption[]
}

export type WorkMapWorkNode = WorkMapInitiativeNode | WorkMapDiscoveryNode

export interface WorkMapPersonNode {
  /** Stable graph id: `person:<userId>`. */
  id: string
  personId: string
  name: string
  initials: string
  avatarUrl?: string
  /** The account behind the assignment was removed; the work still names them. */
  gone: boolean
  /** Work node ids this person is connected to, in initiative placement order, Discovery last. */
  workNodeIds: string[]
}

export interface WorkMapEdge {
  id: string
  workNodeId: string
  personNodeId: string
}

export interface WorkMap {
  boardId: string
  /** Initiative nodes in placement order, followed by the Discovery group when it has people. */
  initiatives: WorkMapWorkNode[]
  people: WorkMapPersonNode[]
  edges: WorkMapEdge[]
}

export const workNodeId = (itemId: string) => `work:${itemId}`
export const discoveryWorkNodeId = (boardId: string) => `discovery:${boardId}`
export const personNodeId = (userId: string) => `person:${userId}`

const assigneeIds = (item: Item): string[] => [...new Set(item.assignees ?? [])].filter(Boolean)

export function buildWorkMap(input: WorkMapInput): WorkMap {
  const { boardId, items, edges, placements, lanes, issueTypes, users } = input
  const graph: Graph = { items, edges, links: [], placements, lanes }
  const initiatives = boardInitiatives(graph, boardId, issueTypes)
  const initiativeIds = new Set(initiatives.map((item) => item.id))
  const subtaskTypeId = issueTypes.find((type) => type.name === 'Sub-task')?.id

  // Live delivery cards placed on this board, in placement order. A card's place is the board's
  // own work; cards elsewhere do not leak in through the hierarchy.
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

  // Live discovery options placed on this board, in placement order. Only explicit discovery
  // stages count: legacy Backlog delivery work is not a discovery option.
  const seenOptions = new Set<string>()
  const options: Item[] = []
  const optionStages = new Map<string, DiscoveryStage>()
  for (const placement of placements) {
    if (placement.boardId !== boardId || seenOptions.has(placement.itemId)) continue
    const item = items.find((candidate) => candidate.id === placement.itemId)
    if (!item || seenOptions.has(item.id)) continue
    const stage = effectiveStage(lanes, placement.laneId)
    if (!isDiscoveryStage(stage)) continue
    seenOptions.add(item.id)
    if (item.archived || item.typeId === subtaskTypeId) continue
    options.push(item)
    optionStages.set(item.id, stage)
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

  const connect = (workId: string, personIds: string[]) => {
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

    const node: WorkMapInitiativeNode = {
      id: workId,
      kind: 'initiative',
      itemId: initiative.id,
      title: initiative.title,
      stage: rollupOf(initiative.id, graph).bucket,
      personNodeIds: personIds.map(personNodeId),
    }
    workNodes.push(node)
    connect(workId, personIds)
  }

  // Discovery is one group rather than a node per option. It exists only when someone is attached
  // to a live option, so a board with no discovery contributions reads exactly as before.
  const discoveryOptions: WorkMapDiscoveryOption[] = []
  const discoveryPersonIds: string[] = []
  const seenDiscoveryPeople = new Set<string>()
  for (const option of options) {
    const personIds = assigneeIds(option)
    discoveryOptions.push({
      itemId: option.id,
      title: option.title,
      stage: optionStages.get(option.id)!,
      personNodeIds: personIds.map(personNodeId),
    })
    for (const personId of personIds) {
      if (seenDiscoveryPeople.has(personId)) continue
      seenDiscoveryPeople.add(personId)
      discoveryPersonIds.push(personId)
    }
  }
  if (discoveryPersonIds.length > 0) {
    const workId = discoveryWorkNodeId(boardId)
    const node: WorkMapDiscoveryNode = {
      id: workId,
      kind: 'discovery',
      title: 'Discovery',
      options: discoveryOptions,
      personNodeIds: discoveryPersonIds.map(personNodeId),
    }
    workNodes.push(node)
    connect(workId, discoveryPersonIds)
  }

  return {
    boardId,
    initiatives: workNodes,
    people: [...peopleById.values()],
    edges: outputEdges,
  }
}

export const isWorkNodeId = (id: string | null | undefined): boolean =>
  Boolean(id?.startsWith('work:') || id?.startsWith('discovery:'))
export const isPersonNodeId = (id: string | null | undefined): boolean => Boolean(id?.startsWith('person:'))
export const isDiscoveryWorkNode = (node: WorkMapWorkNode): node is WorkMapDiscoveryNode =>
  node.kind === 'discovery'

/** The delivery initiatives on a map, without the Discovery group. */
export const initiativeWorkNodes = (map: WorkMap): WorkMapInitiativeNode[] =>
  map.initiatives.filter((node): node is WorkMapInitiativeNode => node.kind === 'initiative')

/** The single Discovery group, when at least one person works on a live discovery option. */
export const discoveryWorkNode = (map: WorkMap): WorkMapDiscoveryNode | undefined =>
  map.initiatives.find(isDiscoveryWorkNode)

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
