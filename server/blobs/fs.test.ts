import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { fsBlobs } from './fs'
import { blobKey, verifyDownloadSignature } from './store'

describe('the filesystem store', () => {
  let root: string
  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), 'kanban-blobs-'))
  })
  afterEach(async () => {
    await rm(root, { recursive: true, force: true })
  })

  it('round-trips bytes at a key made of ids, and removes them', async () => {
    const blobs = fsBlobs(root, 'test-secret')
    const key = blobKey('w-1', 'i-1', 'a-1')
    await blobs.put(key, new TextEncoder().encode('hello fs'), 'text/plain')
    expect(new TextDecoder().decode(await blobs.get(key))).toBe('hello fs')
    // The bytes are a plain file under the root, in the key's own directories.
    expect(new TextDecoder().decode(await readFile(join(root, 'ws', 'w-1', 'items', 'i-1', 'a-1')))).toBe('hello fs')

    await blobs.remove(key)
    expect(await blobs.get(key)).toBeUndefined()
    // Removing what is already gone is not an error.
    await blobs.remove(key)
  })

  it('refuses keys that would escape the root', async () => {
    const blobs = fsBlobs(root, 'test-secret')
    await writeFile(join(root, '..', 'kanban-secret-outside.txt'), 'secret')
    try {
      await expect(blobs.put('../escape', new TextEncoder().encode('x'), 'text/plain')).rejects.toThrow()
      expect(await blobs.get('../kanban-secret-outside')).toBeUndefined()
      expect(await blobs.get('ws/%2e%2e/secret')).toBeUndefined()
    } finally {
      await rm(join(root, '..', 'kanban-secret-outside.txt'), { force: true })
    }
  })

  it('hands out signed download addresses its own verification accepts — and only those', async () => {
    const blobs = fsBlobs(root, 'test-secret')
    const key = blobKey('w-1', 'i-1', 'a-1')
    await blobs.put(key, new TextEncoder().encode('hello fs'), 'text/plain')

    const url = new URL(await blobs.signedUrl(key, { fileName: 'a.txt', contentType: 'text/plain', expiresIn: 300 }), 'http://local')
    expect(url.pathname).toBe('/api/workspace/attachments/a-1/blob')
    const exp = Number(url.searchParams.get('exp'))
    const sig = url.searchParams.get('sig') ?? ''
    expect(await verifyDownloadSignature('test-secret', 'a-1', exp, sig)).toBe(true)
    expect(await verifyDownloadSignature('test-secret', 'a-1', exp, `${sig.slice(0, -1)}${sig.endsWith('0') ? '1' : '0'}`)).toBe(false)
    expect(await verifyDownloadSignature('other-secret', 'a-1', exp, sig)).toBe(false)
    expect(await verifyDownloadSignature('test-secret', 'a-2', exp, sig)).toBe(false)

    const expired = new URL(await blobs.signedUrl(key, { fileName: 'a.txt', contentType: 'text/plain', expiresIn: -1 }), 'http://local')
    expect(await verifyDownloadSignature('test-secret', 'a-1', Number(expired.searchParams.get('exp')), expired.searchParams.get('sig') ?? '')).toBe(false)
  })
})
