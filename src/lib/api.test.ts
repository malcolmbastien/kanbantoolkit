import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiFetch, apiFetchOrUndefined } from './api'

afterEach(() => vi.unstubAllGlobals())

const respond = (body: unknown, init: ResponseInit = {}) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(body === undefined ? null : JSON.stringify(body), init)))

describe('the api client', () => {
  it('sends JSON with the matching headers and reads the answer', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ ok: true }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)

    await expect(apiFetch('/api/thing', { json: { a: 1 } })).resolves.toEqual({ ok: true })
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe('/api/thing')
    expect(init.method).toBe('POST')
    expect(new Headers(init.headers).get('content-type')).toBe('application/json')
    expect(init.body).toBe('{"a":1}')
  })

  it('answers undefined for a 204', async () => {
    respond(undefined, { status: 204 })
    await expect(apiFetch('/api/thing', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('throws a typed refusal with the server’s code and message', async () => {
    respond({ error: 'that board is not yours', code: 'forbidden' }, { status: 403 })
    const error = await apiFetch('/api/boards/b').catch((value: unknown) => value)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 403, code: 'forbidden', message: 'that board is not yours' })
  })

  it('reports a non-JSON failure by status rather than crashing on the parse', async () => {
    respond(undefined, { status: 502 })
    const error = await apiFetch('/api/thing').catch((value: unknown) => value)
    expect(error).toMatchObject({ status: 502 })
    expect((error as ApiError).message).toContain('502')
  })

  it('gives a caller with a local fallback nothing rather than an exception', async () => {
    respond({ error: 'nope' }, { status: 500 })
    await expect(apiFetchOrUndefined('/api/thing')).resolves.toBeUndefined()
  })
})
