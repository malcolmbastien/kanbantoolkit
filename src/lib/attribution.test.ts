import { afterEach, describe, expect, it, vi } from 'vitest'
import { saveAttribution } from './attribution'
import { useAuth } from './auth'

afterEach(() => {
  vi.unstubAllGlobals()
  useAuth.setState({ user: null })
})

const signedIn = () => useAuth.setState({ user: { id: 'u-1' } as never })

describe('objective attribution writes', () => {
  it('asks for nothing in a static browser', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    await expect(saveAttribution('i-1', 'o-1', true)).resolves.toBeUndefined()
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('sends map and unmap to the workspace route with this tab', async () => {
    signedIn()
    const fetchMock = vi.fn(async () => new Response(null, { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(saveAttribution('i/1', 'o/1', true)).resolves.toBeUndefined()
    const [mapUrl, mapInit] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(mapUrl).toBe('/api/workspace/objectives/o%2F1/initiatives/i%2F1')
    expect(mapInit.method).toBe('POST')
    expect((mapInit.headers as Record<string, string>)['x-kanbantoolkit-tab']).toBeTruthy()

    await expect(saveAttribution('i-1', 'o-1', false)).resolves.toBeUndefined()
    const [unmapUrl, unmapInit] = fetchMock.mock.calls[1] as unknown as [string, RequestInit]
    expect(unmapUrl).toBe('/api/workspace/objectives/o-1/initiatives/i-1')
    expect(unmapInit.method).toBe('DELETE')
  })

  it('answers with the server sentence on refusal, and a generic one when unreachable', async () => {
    signedIn()
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(JSON.stringify({ error: 'Maya Blake has this card open' }), { status: 423 })),
    )
    await expect(saveAttribution('i-1', 'o-1', true)).resolves.toBe('Maya Blake has this card open')

    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html></html>', { status: 503 })))
    await expect(saveAttribution('i-1', 'o-1', true)).resolves.toBe('The objective mapping could not be saved.')

    vi.stubGlobal('fetch', vi.fn(async () => Promise.reject(new Error('offline'))))
    await expect(saveAttribution('i-1', 'o-1', true)).resolves.toBe('The objective mapping could not be saved.')
  })
})
