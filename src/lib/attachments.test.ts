import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError } from './api'
import { useAuth } from './auth'
import {
  MAX_ATTACHMENT_BYTES,
  attachmentHref,
  attachmentProblem,
  deleteAttachment,
  fetchAttachments,
  formatSize,
  uploadAttachment,
} from './attachments'

afterEach(() => {
  vi.unstubAllGlobals()
  useAuth.setState({ user: undefined })
})

const signedIn = () => useAuth.setState({ user: { id: 'u-1' } as never })

describe('formatSize', () => {
  it('writes bytes, kilobytes and megabytes', () => {
    expect(formatSize(0)).toBe('0 B')
    expect(formatSize(1536)).toBe('1.5 KB')
    expect(formatSize(8157655)).toBe('7.8 MB')
  })
})

describe('attachment requests', () => {
  it('asks for nothing without a server', async () => {
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchAttachments('i-1')).rejects.toMatchObject({ status: 503 })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('lists the files of a card', async () => {
    signedIn()
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ data: [{ id: 'a-1' }] }), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(fetchAttachments('i/1')).resolves.toEqual([{ id: 'a-1' }])
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe('/api/workspace/items/i%2F1/attachments')
  })

  it('treats a host that answers with HTML as having no storage', async () => {
    signedIn()
    vi.stubGlobal('fetch', vi.fn(async () => new Response('<html></html>', { status: 200 })))
    await expect(fetchAttachments('i-1')).rejects.toMatchObject({ status: 503 })
  })

  it('uploads as a multipart form with the file in the field "file"', async () => {
    signedIn()
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ id: 'a-2' }), { status: 201 }))
    vi.stubGlobal('fetch', fetchMock)
    const file = new File(['hello'], 'Angebot.pdf', { type: 'application/pdf' })
    await expect(uploadAttachment('i-1', file)).resolves.toEqual({ id: 'a-2' })
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe('/api/workspace/items/i-1/attachments')
    expect(init.method).toBe('POST')
    expect((init.body as FormData).get('file')).toBeInstanceOf(File)
    expect(new Headers(init.headers).has('content-type')).toBe(false)
  })

  it('does not send a file over the limit', async () => {
    signedIn()
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const big = new File(['x'], 'big.bin')
    Object.defineProperty(big, 'size', { value: MAX_ATTACHMENT_BYTES + 1 })
    await expect(uploadAttachment('i-1', big)).rejects.toMatchObject({ status: 413 })
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('deletes by id', async () => {
    signedIn()
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }))
    vi.stubGlobal('fetch', fetchMock)
    await expect(deleteAttachment('a-1')).resolves.toBeUndefined()
    const [path, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit]
    expect(path).toBe('/api/workspace/attachments/a-1')
    expect(init.method).toBe('DELETE')
  })

  it('links a download to the route', () => {
    expect(attachmentHref('a/1')).toBe('/api/workspace/attachments/a%2F1')
  })
})

describe('attachmentProblem', () => {
  it('says what went wrong in a sentence', () => {
    expect(attachmentProblem(new ApiError(413, 'x'))).toBe('A file may be at most 25 MB.')
    expect(attachmentProblem(new ApiError(503, 'x'))).toMatch(/not set up/)
    expect(attachmentProblem(new ApiError(403, 'x'))).toMatch(/not allowed/)
    expect(attachmentProblem(new ApiError(422, 'the file needs a name'))).toBe('the file needs a name')
    expect(attachmentProblem(new TypeError('network'))).toMatch(/could not reach/i)
  })
})
