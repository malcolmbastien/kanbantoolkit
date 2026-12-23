import { describe, expect, it } from 'vitest'
import { requestFingerprint } from './fingerprint'

describe('the request fingerprint', () => {
  it('is stable across object key order and omits undefined members', async () => {
    const first = await requestFingerprint('item.update', {
      itemId: 'i-1',
      body: { baseRev: 1, title: 'Once', meta: { b: 2, a: 1 } },
    })
    const second = await requestFingerprint('item.update', {
      body: { meta: { a: 1, b: 2 }, title: 'Once', baseRev: 1, extra: undefined },
      itemId: 'i-1',
    })
    expect(first).toBe(second)
    expect(first).toMatch(/^[0-9a-f]{64}$/)
  })

  it('separates different payloads, operations and array order', async () => {
    const base = await requestFingerprint('item.update', { itemId: 'i-1', title: 'Once' })
    expect(await requestFingerprint('item.update', { itemId: 'i-1', title: 'Twice' })).not.toBe(base)
    expect(await requestFingerprint('item.create', { itemId: 'i-1', title: 'Once' })).not.toBe(base)
    expect(await requestFingerprint('item.update', { itemId: 'i-1', tagIds: ['a', 'b'] })).not.toBe(
      await requestFingerprint('item.update', { itemId: 'i-1', tagIds: ['b', 'a'] }),
    )
  })
})
