import { beforeEach, describe, expect, it, vi } from 'vitest'
import { useStore } from '../store'
import { createFixture } from '@/domain/fixture'

vi.stubGlobal('localStorage', {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
})

const s = () => useStore.getState()

describe('archived boards are read-only', () => {
  beforeEach(() => {
    s().resetDemo()
    useStore.setState({ ...createFixture() })
  })

  it('starts every board in General and keeps General built in', () => {
    expect(s().boardCategories[0]).toEqual({ id: 'general', name: 'General' })
    s().startEmptyWorkspace()
    expect(s().boardCategories).toEqual([{ id: 'general', name: 'General' }])
    const boardId = s().addBoard('Fresh', 'team', false)
    expect(s().boards.find((board) => board.id === boardId)?.boardCategoryId).toBe('general')
    expect(s().renameBoardCategory('general', 'Default')).toBe(false)
    s().removeBoardCategory('general')
    expect(s().boardCategories[0].id).toBe('general')
  })

  it('refuses every board, lane, flow, item and card write until it is unarchived', () => {
    const boardId = 'b-atlas'
    const archivedCard = s().placements.find((placement) => placement.boardId === boardId)!
    const itemId = archivedCard.itemId
    s().archiveBoard(boardId)
    const before = JSON.stringify({
      boards: s().boards,
      flows: s().flows,
      lanes: s().lanes,
      placements: s().placements,
      items: s().items,
      edges: s().edges,
      links: s().links,
    })
    const board = s().boards.find((entry) => entry.id === boardId)!
    const flow = s().flows.find((entry) => entry.boardId === boardId)!
    const lane = s().lanes.find((entry) => entry.boardId === boardId)!

    // Board properties and its own vocabulary.
    s().renameBoard(boardId, 'Should not stick')
    s().setBoardDescription(boardId, 'Should not stick')
    s().setBoardDefaultCardType(boardId, 't-bug')
    s().setBoardWipEnforcement(boardId, 'block')
    s().setBoardCategory(boardId, 'cat-product')
    s().setBoardLabels(boardId, [])
    s().addTag(boardId, 'Nope', '#000000')
    s().addInitiativeCategory(boardId, 'Nope', '#000000')
    expect(s().boards.find((entry) => entry.id === boardId)).toEqual(board)

    // Flows and lanes.
    expect(s().renameFlow(flow.id, 'Nope')).toBe(false)
    s().setFlowDescription(flow.id, 'Nope')
    s().setFlowColor(flow.id, '#0ea5e9')
    s().setFlowIcon(flow.id, 'bug')
    expect(s().moveFlow(flow.id, 1)).toBe(false)
    expect(s().removeFlow(flow.id)).toBe(false)
    s().splitLane(lane.id, 'columns')
    s().renameLane(lane.id, 'Nope')
    s().setLaneWip(lane.id, 4)
    s().setLaneDescription(lane.id, 'Nope')
    s().setLaneKind(lane.id, 'queue')
    s().setLaneExitCriteria(lane.id, [{ id: 'c', text: 'Nope' }])
    s().addLane(lane.id)
    expect(s().removeLane(lane.id)).toBe(false)

    // Work and its placement.
    const count = s().items.length
    s().addCard({ boardId, typeId: 't-story', laneId: lane.id, title: 'Nope' })
    expect(s().items).toHaveLength(count)
    expect(s().moveCard(itemId, boardId, lane.id)).toBe(false)
    s().moveCardsToBoard([itemId], 'b-nova', boardId)
    expect(s().duplicateCard(itemId, boardId)).toBeUndefined()
    expect(s().promoteToInitiative(itemId)).toBe(false)
    expect(s().setItemFields(itemId, { title: 'Nope' })).toBe(false)
    s().setDueDate(itemId, '2026-12-31')
    expect(s().setExternalLink(itemId, 'Nope', 'https://example.com')).toBe(false)
    s().toggleCriterionCheck(itemId, 'any')
    s().addChecklistItem(itemId, 'Nope')
    s().blockItem(itemId, 'Nope')
    s().addLogNote(itemId, 'Nope')
    s().setParent(itemId, null)
    expect(s().addDependency(itemId, 'st-email')).toBe(false)
    s().setAttribution(itemId, 'obj-activation', true)
    s().setItemsType([itemId], 't-bug')
    s().setItemsPriority([itemId], 'urgent')
    s().setItemsCategory([itemId], undefined)
    s().archiveItem(itemId)
    s().deleteItem(itemId)

    // Editing and settings cannot open on an archived board.
    s().selectBoard(boardId)
    s().beginEdit()
    expect(s().editMode).toBe(false)
    s().toggleBoardSettings()
    expect(s().showBoardSettings).toBe(false)

    expect(
      JSON.stringify({
        boards: s().boards,
        flows: s().flows,
        lanes: s().lanes,
        placements: s().placements,
        items: s().items,
        edges: s().edges,
        links: s().links,
      }),
    ).toBe(before)

    // Unarchiving restores every write.
    s().unarchiveBoard(boardId)
    s().renameBoard(boardId, 'Back in play')
    expect(s().boards.find((entry) => entry.id === boardId)?.name).toBe('Back in play')
    expect(s().setItemFields(itemId, { title: 'Writable again' })).toBe(true)
  })

  it('keeps an archived portfolio read-only too', () => {
    const boardId = 'b-strategy'
    s().selectBoard(boardId)
    s().archiveBoard(boardId)
    s().beginObjectiveEdit()
    expect(s().objectiveDraft).toBeNull()
    s().toggleBoardSettings()
    expect(s().showBoardSettings).toBe(false)
  })
})
