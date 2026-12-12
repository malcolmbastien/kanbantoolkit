import { describe, expect, it } from 'vitest'
import { relatedOf } from './related'
import type { Item } from './types'

const item = (id: string, extra: Partial<Item> = {}): Item => ({ id, title: id, typeId: 't-card', createdAt: 1, ...extra })

describe('related cards', () => {
  it('reads a relation from either side', () => {
    const items = [item('a', { relatedIds: ['b'] }), item('b'), item('c', { relatedIds: ['a'] })]
    expect(relatedOf('a', items).sort()).toEqual(['b', 'c'])
    expect(relatedOf('b', items)).toEqual(['a'])
  })

  it('lists a card once when both sides name each other, and never itself', () => {
    const items = [item('a', { relatedIds: ['b', 'a'] }), item('b', { relatedIds: ['a'] })]
    expect(relatedOf('a', items)).toEqual(['b'])
  })

  it('skips a card that no longer exists', () => {
    expect(relatedOf('a', [item('a', { relatedIds: ['gone'] })])).toEqual([])
  })
})
