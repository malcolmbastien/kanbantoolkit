import { describe, expect, it } from 'vitest'
import {
  ACTIONS,
  BOARD_ROLES,
  ROLES,
  boardRoleFor,
  can,
  canBoard,
  canOnBoard,
  defaultBoardRole,
  isBoardAction,
} from './roles'
import type { Action, BoardRole, Role } from './roles'

/** Account-level actions (judged against the account role alone). */
const ACCOUNT_NEEDS: Partial<Record<Action, Role[]>> = {
  'board.create': ['editor', 'admin'],
  'objective.write': ['admin'],
  'people.read': ['viewer', 'editor', 'admin'],
  'template.manage': ['admin'],
  'workspace.settings': ['admin'],
  'workspace.members': ['admin'],
  'workspace.share': ['admin'],
  'workspace.import': ['admin'],
  'workspace.restore': ['admin'],
  'workspace.delete': ['admin'],
}

const BOARD_ACTIONS: Action[] = [
  'board.read',
  'board.search',
  'board.design',
  'board.settings',
  'board.delete',
  'board.access',
  'item.read',
  'item.write',
  'item.move',
  'item.comment',
  'item.attribute',
  'item.delete',
]

/** Board-level actions (judged against the resolved board role). */
const BOARD_NEEDS: Record<BoardRole, Action[]> = {
  reader: ['board.read', 'board.search', 'item.read'],
  user: ['board.read', 'board.search', 'item.read', 'item.write', 'item.move', 'item.comment', 'item.attribute'],
  manager: [
    'board.read',
    'board.search',
    'board.design',
    'board.settings',
    'item.read',
    'item.write',
    'item.move',
    'item.comment',
    'item.attribute',
  ],
  admin: BOARD_ACTIONS,
}

describe('who may do what', () => {
  it('names three account roles and four board roles', () => {
    expect(ROLES.map((role) => role.id)).toEqual(['viewer', 'editor', 'admin'])
    expect(ROLES.map((role) => role.label)).toEqual(['Board Reader', 'Board Creator', 'Admin'])
    expect(BOARD_ROLES.map((role) => role.id)).toEqual(['reader', 'user', 'manager', 'admin'])
    expect(BOARD_ROLES.map((role) => role.label)).toEqual(['Reader', 'User', 'Manager', 'Administrator'])
  })

  it('decides every action', () => {
    expect([...BOARD_ACTIONS, ...Object.keys(ACCOUNT_NEEDS)].sort()).toEqual([...ACTIONS].sort())
  })

  it('lets an account action depend on the account role', () => {
    for (const action of Object.keys(ACCOUNT_NEEDS) as Action[]) {
      for (const role of ROLES) {
        expect(can(role.id, action)).toBe(ACCOUNT_NEEDS[action]!.includes(role.id))
      }
    }
  })

  it('judges a board action by the board role', () => {
    for (const action of BOARD_ACTIONS) {
      expect(isBoardAction(action)).toBe(true)
      for (const role of BOARD_ROLES) {
        expect(canBoard(role.id, action)).toBe(BOARD_NEEDS[role.id].includes(action))
      }
    }
  })

  it('keeps Readers strictly read-only, with no comments', () => {
    expect(canBoard('reader', 'item.read')).toBe(true)
    expect(canBoard('reader', 'item.comment')).toBe(false)
    expect(canBoard('reader', 'item.write')).toBe(false)
    expect(canBoard('reader', 'board.design')).toBe(false)
    expect(canOnBoard('viewer', 'reader', 'item.comment')).toBe(false)
    expect(can('viewer', 'item.comment')).toBe(false)
  })

  it('maps account roles to default board roles on a workspace-visible board', () => {
    expect(defaultBoardRole('admin')).toBe('admin')
    expect(defaultBoardRole('editor')).toBe('user')
    expect(defaultBoardRole('viewer')).toBe('reader')
    expect(boardRoleFor('viewer', 'workspace', 'admin')).toBe('reader')
    expect(boardRoleFor('viewer', 'private', 'manager')).toBeUndefined()
    expect(boardRoleFor('viewer', 'private', 'reader')).toBe('reader')
    expect(boardRoleFor('editor', 'workspace', 'none')).toBeUndefined()
    expect(boardRoleFor('editor', 'private', 'manager')).toBe('manager')
    expect(boardRoleFor('admin', 'private', undefined)).toBe('admin')
  })

  it('never lets a higher board role do less than a lower one', () => {
    const order: BoardRole[] = ['reader', 'user', 'manager', 'admin']
    for (const action of BOARD_ACTIONS) {
      for (let index = 0; index < order.length - 1; index += 1) {
        if (canBoard(order[index], action)) expect(canBoard(order[index + 1], action)).toBe(true)
      }
    }
  })

  it('answers no to an unknown role or action', () => {
    expect(can('nonsense', 'item.read')).toBe(false)
    expect(can('', 'board.design')).toBe(false)
    expect(canBoard('nonsense', 'item.read')).toBe(false)
  })
})
