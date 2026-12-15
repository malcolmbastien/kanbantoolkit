import { expect, it, vi } from 'vitest'
import { newKey } from './queue'

it('starts a tab and creates write keys over HTTP without randomUUID', async () => {
  vi.stubGlobal('crypto', { getRandomValues: crypto.getRandomValues.bind(crypto) })
  try {
    const { TAB } = await import('./presence')
    const key = newKey()
    const uuid = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/
    expect(TAB).toMatch(uuid)
    expect(key).toMatch(uuid)
    expect(key).not.toBe(TAB)
  } finally {
    vi.unstubAllGlobals()
  }
})
