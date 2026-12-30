import { beforeEach, describe, expect, it, vi } from 'vitest'
import { migrateState, PERSIST_VERSION, useStore } from '../store'
import { createFixture } from '@/domain/fixture'

vi.stubGlobal('localStorage', {
  getItem: () => null,
  setItem: () => {},
  removeItem: () => {},
})

const s = () => useStore.getState()

describe('workspace organization actions', () => {
  beforeEach(() => {
    s().resetDemo()
    useStore.setState({ ...createFixture() })
  })

  it('keeps General built in and returns deleted category boards to it', () => {
    expect(s().boardCategories[0]).toEqual({ id: 'general', name: 'General' })
    expect(s().addBoardCategory('General')).toBeUndefined()
    expect(s().renameBoardCategory('general', 'Default')).toBe(false)
    s().removeBoardCategory('general')
    expect(s().boardCategories[0]).toEqual({ id: 'general', name: 'General' })
    const id = s().addBoardCategory('Operations')!
    expect(id).toBeTruthy()
    expect(s().addBoardCategory(' operations ')).toBeUndefined()
    expect(s().renameBoardCategory(id, 'Ops')).toBe(true)
    expect(s().setBoardCategory('b-atlas', id)).toBe(true)
    expect(s().boards.find((b) => b.id === 'b-atlas')?.boardCategoryId).toBe(id)
    s().removeBoardCategory(id)
    expect(s().boards.find((b) => b.id === 'b-atlas')?.boardCategoryId).toBe('general')
    expect(s().boardCategories.some((c) => c.id === id)).toBe(false)
    // A new board starts in General.
    const made = s().addBoard('Fresh', 'team', false)
    expect(s().boards.find((b) => b.id === made)?.boardCategoryId).toBe('general')
  })

  it('manages workspace labels and prunes them from boards when deleted', () => {
    const id = s().addBoardLabel('Launch', '#0ea5e9')!
    expect(s().addBoardLabel('Launch', '#000000')).toBeUndefined()
    expect(s().setBoardLabels('b-atlas', [id, 'missing'])).toBe(true)
    expect(s().boards.find((b) => b.id === 'b-atlas')?.labelIds).toEqual([id])
    expect(s().updateBoardLabel(id, { name: 'Launch Q1', color: '#8b5cf6' })).toBe(true)
    expect(s().boardLabels.find((label) => label.id === id)).toMatchObject({ name: 'Launch Q1', color: '#8b5cf6' })
    s().removeBoardLabel(id)
    expect(s().boards.every((b) => !b.labelIds?.includes(id))).toBe(true)
  })

  it('keeps one label selection at a time', () => {
    s().toggleHomeLabel('label-customer-facing')
    expect(s().homeLabelIds).toEqual(['label-customer-facing'])
    s().toggleHomeLabel('label-q4-planning')
    expect(s().homeLabelIds).toEqual(['label-q4-planning'])
    s().toggleHomeLabel('label-q4-planning')
    expect(s().homeLabelIds).toEqual([])
    s().setHomeLabelIds(['label-customer-facing', 'label-internal'])
    expect(s().homeLabelIds).toEqual(['label-internal'])
  })

  it('keeps category and labels on duplicate and refreshes persisted migration', () => {
    const categoryId = s().addBoardCategory('Legal')!
    const labelId = s().addBoardLabel('Brand', '#f43f5e')!
    s().setBoardCategory('b-atlas', categoryId)
    s().setBoardLabels('b-atlas', [labelId])
    s().duplicateBoard('b-atlas')
    const copy = s().boards.at(-1)!
    expect(copy.id).not.toBe('b-atlas')
    expect(copy.boardCategoryId).toBe(categoryId)
    expect(copy.labelIds).toEqual([labelId])
    expect(PERSIST_VERSION).toBe(53)

    const migrated = migrateState({
      boards: [
        { id: 'b1', name: 'One', band: 'team', boardCategoryId: 'gone', labelIds: ['keep', 'gone', 'keep'] },
      ],
      boardCategories: [{ id: 'cat', name: 'Cat' }, { id: 'unfiled', name: 'Unfiled' }],
      boardLabels: [{ id: 'keep', name: 'Keep', color: '#0ea5e9' }],
    }) as {
      boardCategories: Array<{ id: string }>
      boardLabels: Array<{ id: string }>
      boards: Array<{ boardCategoryId?: string; labelIds?: string[] }>
    }
    expect(migrated.boardCategories.map((c) => c.id)).toEqual(['general', 'cat'])
    expect(migrated.boardLabels.map((l) => l.id)).toEqual(['keep'])
    expect(migrated.boards[0].boardCategoryId).toBe('general')
    expect(migrated.boards[0].labelIds).toEqual(['keep'])
  })

  it('duplicates a template with a fresh id and unique name', () => {
    const source = s().boardTemplates[0]
    const id = s().duplicateBoardTemplate(source.id)!
    expect(id).not.toBe(source.id)
    const copy = s().boardTemplates.find((template) => template.id === id)!
    expect(copy.name).toMatch(/copy/)
    expect(copy.flows).toEqual(source.flows)
  })
})
