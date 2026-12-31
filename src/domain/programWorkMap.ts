import { boardInitiatives } from './board'
import { descendants, isArchived, openDependenciesOf, rollupOf, type Graph } from './derive'
import { effectiveStage, isDeliveryWorkStage } from './lanes'
import type { Board, Edge, Item, ItemLink, IssueType, Lane, Placement, Stage } from './types'

/**
 * The Program Work map's derived graph: a program board's own initiatives connected to the teams
 * that deliver them. Individuals are deliberately absent — a team is the unit, identified by its
 * team board. Linked boards' own initiatives are not top-level nodes; only work below the program
 * board's own initiatives contributes or introduces a dependency team.
 */
export interface ProgramWorkMapInput {
  boardId: string
  boards: Board[]
  items: Item[]
  edges: Edge[]
  links?: ItemLink[]
  placements: Placement[]
  lanes: Lane[]
  issueTypes: IssueType[]
}

export interface ProgramWorkMapInitiativeNode {
  id: string
  kind: 'initiative'
  itemId: string
  title: string
  stage: Stage
  /** Contributing team node ids, in team first-seen order. */
  teamNodeIds: string[]
}

export interface ProgramWorkMapTeamNode {
  id: string
  kind: 'team'
  boardId: string
  name: string
  /** Program initiative node ids this team contributes work to, in initiative order. */
  initiativeNodeIds: string[]
}

export interface ProgramWorkMapDependencyPair {
  sourceItemId: string
  blockerItemId: string
}

export interface ProgramWorkMapEdge {
  id: string
  kind: 'contribution' | 'dependency'
  from: string
  to: string
  /** The program initiative whose delivery this connection belongs to. */
  initiativeNodeId: string
  /** Contributing work items for a contribution; the dependent source items for a dependency. */
  itemIds: string[]
  /** For a dependency, the blocking items owned by the target team. */
  blockerItemIds?: string[]
  /** Every direct item dependency aggregated into this edge, so counts can ignore initiative copies. */
  dependencyPairs?: ProgramWorkMapDependencyPair[]
}

export interface ProgramWorkMap {
  boardId: string
  initiatives: ProgramWorkMapInitiativeNode[]
  teams: ProgramWorkMapTeamNode[]
  edges: ProgramWorkMapEdge[]
}

export const programTeamNodeId = (boardId: string) => `team:${boardId}`
export const programInitiativeNodeId = (itemId: string) => `work:${itemId}`

export function buildProgramWorkMap(input: ProgramWorkMapInput): ProgramWorkMap {
  const { boardId, boards, items, edges, placements, lanes, issueTypes, links = [] } = input
  const graph: Graph = { items, edges, links, placements, lanes }
  const itemsById = new Map(items.map((item) => [item.id, item]))
  const placementsByItem = new Map<string, Placement[]>()
  for (const placement of placements) {
    const list = placementsByItem.get(placement.itemId)
    if (list) list.push(placement)
    else placementsByItem.set(placement.itemId, [placement])
  }
  const liveTeams = new Map(
    boards.filter((board) => board.band === 'team' && !board.archived).map((board) => [board.id, board]),
  )
  const subtaskTypeId = issueTypes.find((type) => type.name === 'Sub-task')?.id
  const programInitiatives = boardInitiatives(graph, boardId, issueTypes)

  const teamNodes = new Map<string, ProgramWorkMapTeamNode>()
  const ensureTeam = (teamBoard: Board): ProgramWorkMapTeamNode => {
    const id = programTeamNodeId(teamBoard.id)
    const existing = teamNodes.get(id)
    if (existing) return existing
    const node: ProgramWorkMapTeamNode = {
      id,
      kind: 'team',
      boardId: teamBoard.id,
      name: teamBoard.name,
      initiativeNodeIds: [],
    }
    teamNodes.set(id, node)
    return node
  }

  const initiativeNodes: ProgramWorkMapInitiativeNode[] = []
  const edgeByKey = new Map<string, ProgramWorkMapEdge>()
  const edgesOut: ProgramWorkMapEdge[] = []
  const addEdge = (
    key: string,
    kind: ProgramWorkMapEdge['kind'],
    from: string,
    to: string,
    initiativeNodeId: string,
    itemId: string,
    blockerItemId?: string,
  ): ProgramWorkMapEdge => {
    let edge = edgeByKey.get(key)
    if (!edge) {
      edge = { id: key, kind, from, to, initiativeNodeId, itemIds: [] }
      edgeByKey.set(key, edge)
      edgesOut.push(edge)
    }
    if (!edge.itemIds.includes(itemId)) edge.itemIds.push(itemId)
    if (blockerItemId) {
      edge.blockerItemIds ??= []
      if (!edge.blockerItemIds.includes(blockerItemId)) edge.blockerItemIds.push(blockerItemId)
      const pairs = (edge.dependencyPairs ??= [])
      if (!pairs.some((pair) => pair.sourceItemId === itemId && pair.blockerItemId === blockerItemId)) {
        pairs.push({ sourceItemId: itemId, blockerItemId })
      }
    }
    return edge
  }

  const teamBoardsFor = (item: Item): Board[] => {
    const seen = new Set<string>()
    const found: Board[] = []
    for (const placement of placementsByItem.get(item.id) ?? []) {
      const board = liveTeams.get(placement.boardId)
      if (!board || seen.has(board.id)) continue
      if (!isDeliveryWorkStage(effectiveStage(lanes, placement.laneId))) continue
      seen.add(board.id)
      found.push(board)
    }
    return found
  }

  for (const initiative of programInitiatives) {
    const initiativeNodeId = programInitiativeNodeId(initiative.id)
    const teamNodeIds: string[] = []
    const node: ProgramWorkMapInitiativeNode = {
      id: initiativeNodeId,
      kind: 'initiative',
      itemId: initiative.id,
      title: initiative.title,
      stage: rollupOf(initiative.id, graph).bucket,
      teamNodeIds,
    }
    initiativeNodes.push(node)

    const descendantIds = descendants(initiative.id, graph)
    const sourceItems: Array<{ item: Item; team?: Board }> = [{ item: initiative }]
    const contributionItems = new Map<string, string[]>()

    for (const id of descendantIds) {
      const item = itemsById.get(id)
      if (!item || isArchived(item) || item.typeId === subtaskTypeId) continue
      const teams = teamBoardsFor(item)
      if (teams.length === 0) continue
      for (const team of teams) {
        sourceItems.push({ item, team })
        const teamNode = ensureTeam(team)
        const ids = contributionItems.get(team.id)
        if (ids) ids.push(item.id)
        else contributionItems.set(team.id, [item.id])
        if (!node.teamNodeIds.includes(teamNode.id)) node.teamNodeIds.push(teamNode.id)
        if (!teamNode.initiativeNodeIds.includes(initiativeNodeId)) teamNode.initiativeNodeIds.push(initiativeNodeId)
      }
    }

    for (const [teamId, ids] of contributionItems) {
      const teamNode = ensureTeam(liveTeams.get(teamId)!)
      const key = `contribution:${teamNode.id}->${initiativeNodeId}`
      for (const itemId of ids) addEdge(key, 'contribution', teamNode.id, initiativeNodeId, initiativeNodeId, itemId)
    }

    // Follow open dependency chains from the program initiative itself and the team work below it.
    const expanded = new Set<string>()
    const follow = (fromNodeId: string, sourceItem: Item, sourceTeam?: Board) => {
      for (const dependency of openDependenciesOf(sourceItem.id, graph)) {
        const target = dependency.dependency
        if (isArchived(target) || target.typeId === subtaskTypeId) continue
        for (const targetTeam of teamBoardsFor(target)) {
          // A dependency inside the same team is not a cross-team connection for the program.
          if (sourceTeam && sourceTeam.id === targetTeam.id) continue
          const targetTeamNode = ensureTeam(targetTeam)
          addEdge(
            `dependency:${fromNodeId}->${targetTeamNode.id}:${initiative.id}`,
            'dependency',
            fromNodeId,
            targetTeamNode.id,
            initiativeNodeId,
            sourceItem.id,
            target.id,
          )
          const key = `${target.id}|${targetTeam.id}`
          if (expanded.has(key)) continue
          expanded.add(key)
          follow(targetTeamNode.id, target, targetTeam)
        }
      }
    }

    follow(initiativeNodeId, initiative)
    for (const source of sourceItems.slice(1)) {
      follow(source.team ? programTeamNodeId(source.team.id) : initiativeNodeId, source.item, source.team)
    }
  }

  return {
    boardId,
    initiatives: initiativeNodes,
    teams: [...teamNodes.values()],
    edges: edgesOut,
  }
}

/** Unique item-to-item dependency links behind a set of team dependency edges. */
export function dependencyLinkCount(edges: ProgramWorkMapEdge[]): number {
  const pairs = new Set<string>()
  for (const edge of edges) {
    if (edge.kind !== 'dependency') continue
    if (edge.dependencyPairs?.length) {
      for (const pair of edge.dependencyPairs) pairs.add(`${pair.sourceItemId}\u0000${pair.blockerItemId}`)
    } else {
      for (const source of edge.itemIds) {
        for (const blocker of edge.blockerItemIds ?? []) pairs.add(`${source}\u0000${blocker}`)
      }
    }
  }
  return pairs.size
}

/** The team nodes connected to one program initiative by contribution or dependency. */
export function teamsForProgramInitiative(map: ProgramWorkMap, initiativeNodeId: string): ProgramWorkMapTeamNode[] {
  const teamById = new Map(map.teams.map((team) => [team.id, team]))
  const ids = new Set<string>()
  for (const edge of map.edges) {
    if (edge.initiativeNodeId !== initiativeNodeId) continue
    if (teamById.has(edge.from)) ids.add(edge.from)
    if (teamById.has(edge.to)) ids.add(edge.to)
  }
  return map.teams.filter((team) => ids.has(team.id))
}

/** The program initiatives a team contributes to or is connected to through dependencies. */
export function programInitiativesForTeam(map: ProgramWorkMap, teamId: string): ProgramWorkMapInitiativeNode[] {
  const ids = new Set<string>()
  for (const edge of map.edges) {
    if (edge.from === teamId || edge.to === teamId) ids.add(edge.initiativeNodeId)
  }
  return map.initiatives.filter((initiative) => ids.has(initiative.id) || initiative.teamNodeIds.includes(teamId))
}

export interface ProgramWorkMapMatch {
  initiativeNodeIds: Set<string>
  teamNodeIds: Set<string>
}

/** Nodes matching a team or initiative name, plus the nodes connected to a match. */
export function matchProgramWorkMap(map: ProgramWorkMap, query: string): ProgramWorkMapMatch | null {
  const needle = query.trim().toLowerCase()
  if (!needle) return null
  const initiativeNodeIds = new Set<string>()
  const teamNodeIds = new Set<string>()
  const teamIds = new Set(map.teams.map((team) => team.id))
  for (const initiative of map.initiatives) {
    if (!initiative.title.toLowerCase().includes(needle)) continue
    initiativeNodeIds.add(initiative.id)
    for (const teamId of initiative.teamNodeIds) teamNodeIds.add(teamId)
    for (const edge of map.edges) {
      if (edge.initiativeNodeId !== initiative.id) continue
      if (teamIds.has(edge.from)) teamNodeIds.add(edge.from)
      if (teamIds.has(edge.to)) teamNodeIds.add(edge.to)
    }
  }
  for (const team of map.teams) {
    if (!team.name.toLowerCase().includes(needle)) continue
    teamNodeIds.add(team.id)
    for (const initiativeId of team.initiativeNodeIds) initiativeNodeIds.add(initiativeId)
    for (const edge of map.edges) {
      if (edge.from !== team.id && edge.to !== team.id) continue
      initiativeNodeIds.add(edge.initiativeNodeId)
      if (teamIds.has(edge.from)) teamNodeIds.add(edge.from)
      if (teamIds.has(edge.to)) teamNodeIds.add(edge.to)
    }
  }
  return { initiativeNodeIds, teamNodeIds }
}
