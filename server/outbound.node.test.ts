import { createServer } from 'node:http'
import { describe, expect, it } from 'vitest'
import { createPinnedWebhookFetch, resolveWebhookTarget, type WebhookLookup } from './outbound.node'

function lookupOf(map: Record<string, string[]>): WebhookLookup & { calls: string[] } {
  const calls: string[] = []
  const lookup = async (hostname: string, _options: { all: true; verbatim: true }) => {
    calls.push(hostname)
    return (map[hostname] ?? []).map((address) => ({ address, family: address.includes(':') ? 6 : 4 }))
  }
  return Object.assign(lookup, { calls })
}

describe('the Node webhook resolver', () => {
  it('resolves a public hostname to one pinned address', async () => {
    const lookup = lookupOf({ 'receiver.example': ['8.8.8.8'] })
    await expect(resolveWebhookTarget('receiver.example', { lookup })).resolves.toEqual({ address: '8.8.8.8', family: 4 })
    expect(lookup.calls).toEqual(['receiver.example'])
  })

  it('refuses a hostname if any resolved address is denied', async () => {
    for (const address of [
      '127.0.0.1',
      '10.0.0.5',
      '172.16.4.4',
      '192.168.1.4',
      '100.64.0.1',
      '169.254.169.254',
      '0.0.0.0',
      '::1',
      'fc00::1',
      'fe80::1',
      '::ffff:127.0.0.1',
      '::ffff:7f00:1',
    ]) {
      const lookup = lookupOf({ 'mixed.example': ['8.8.8.8', address] })
      await expect(resolveWebhookTarget('mixed.example', { lookup }), address).rejects.toThrow(/private or reserved/)
    }
  })

  it('allows loopback and private networks only with the explicit switch, never metadata', async () => {
    const loopback = lookupOf({ 'local.example': ['127.0.0.1'] })
    await expect(resolveWebhookTarget('local.example', { lookup: loopback })).rejects.toThrow(/private or reserved/)
    await expect(resolveWebhookTarget('local.example', { lookup: loopback, allowPrivate: true })).resolves.toEqual({
      address: '127.0.0.1',
      family: 4,
    })

    for (const address of ['169.254.169.254', 'fe80::1', '0.0.0.0', 'ff02::1']) {
      const lookup = lookupOf({ 'always.example': [address] })
      await expect(resolveWebhookTarget('always.example', { lookup, allowPrivate: true }), address).rejects.toThrow(
        /private or reserved/,
      )
    }
  })

  it('pins the socket to the checked address while keeping the original host name', async () => {
    const seen: Array<{ host?: string; url?: string }> = []
    const server = createServer((req, res) => {
      seen.push({ host: req.headers.host, url: req.url })
      res.writeHead(200, { 'content-type': 'text/plain' })
      res.end('ok')
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const address = server.address()
    const port = typeof address === 'object' && address ? address.port : 0
    try {
      const lookup = lookupOf({ 'receiver.test': ['127.0.0.1'] })
      const fetchImpl = createPinnedWebhookFetch({ allowPrivate: true, lookup })
      const response = await fetchImpl(`http://receiver.test:${port}/hook`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{"ok":true}',
      })
      expect(response.status).toBe(200)
      expect(lookup.calls).toEqual(['receiver.test'])
      expect(seen).toEqual([{ host: `receiver.test:${port}`, url: '/hook' }])
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  })

  it('refuses a private resolution before opening a socket, and honours cancellation', async () => {
    let requests = 0
    const server = createServer((_req, res) => {
      requests++
      res.writeHead(200)
      res.end('ok')
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const address = server.address()
    const port = typeof address === 'object' && address ? address.port : 0
    try {
      const blocked = createPinnedWebhookFetch({
        lookup: lookupOf({ 'blocked.test': ['127.0.0.1'] }),
      })
      await expect(blocked(`http://blocked.test:${port}/hook`)).rejects.toThrow(/private or reserved/)
      expect(requests).toBe(0)

      const stalled = createServer(() => {})
      await new Promise<void>((resolve) => stalled.listen(0, '127.0.0.1', resolve))
      const stalledAddress = stalled.address()
      const stalledPort = typeof stalledAddress === 'object' && stalledAddress ? stalledAddress.port : 0
      try {
        const fetchImpl = createPinnedWebhookFetch({
          allowPrivate: true,
          lookup: lookupOf({ 'slow.test': ['127.0.0.1'] }),
        })
        await expect(
          fetchImpl(`http://slow.test:${stalledPort}/hook`, { signal: AbortSignal.timeout(50) }),
        ).rejects.toThrow(/abort|timeout|cancelled/i)
      } finally {
        stalled.closeAllConnections?.()
        await new Promise<void>((resolve) => stalled.close(() => resolve()))
      }
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()))
    }
  })
})
