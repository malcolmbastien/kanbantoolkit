import { createServer, type IncomingMessage, type ServerResponse } from 'node:http'
import type { Socket } from 'node:net'
import { describe, expect, it } from 'vitest'
import { backupS3ConfigFrom, s3BackupUploader } from './backup-s3'

async function stub(handle: (req: IncomingMessage, body: Uint8Array, res: ServerResponse) => void) {
  const sockets = new Set<Socket>()
  const requests: Array<{ method: string; url: string; body: Uint8Array }> = []
  const server = createServer((req, res) => {
    const chunks: Uint8Array[] = []
    req.on('data', (chunk: Buffer) => chunks.push(new Uint8Array(chunk)))
    req.on('end', () => {
      const body = new Uint8Array(Buffer.concat(chunks))
      requests.push({ method: req.method ?? '', url: req.url ?? '', body })
      void handle(req, body, res)
    })
  })
  server.on('connection', (socket) => {
    sockets.add(socket)
    socket.on('close', () => sockets.delete(socket))
  })
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  const port = typeof address === 'object' && address ? address.port : 0
  return {
    base: `http://127.0.0.1:${port}`,
    requests,
    async close() {
      for (const socket of sockets) socket.destroy()
      await new Promise<void>((resolve) => server.close(() => resolve()))
    },
  }
}

describe('backup off-site export', () => {
  it('reads dedicated backup variables and falls back to the attachment bucket', () => {
    const shared = {
      S3_ENDPOINT_URL: 'https://s3.example.test',
      S3_BUCKET: 'shared-bucket',
      S3_ACCESS_KEY: 'key',
      S3_SECRET_KEY: 'secret',
    }
    expect(backupS3ConfigFrom(shared)).toMatchObject({
      endpoint: 'https://s3.example.test',
      bucket: 'shared-bucket',
      prefix: 'backups/',
      useSsl: true,
    })
    expect(
      backupS3ConfigFrom({
        ...shared,
        BACKUP_S3_BUCKET: 'backup-bucket',
        BACKUP_S3_PREFIX: '/snapshots',
        BACKUP_S3_REGION: 'eu-west-1',
        BACKUP_S3_USE_SSL: 'false',
      }),
    ).toMatchObject({
      bucket: 'backup-bucket',
      prefix: 'snapshots/',
      region: 'eu-west-1',
      useSsl: false,
    })
    expect(backupS3ConfigFrom({ ...shared, BACKUP_S3_BUCKET: '' })).toBeDefined()
    expect(backupS3ConfigFrom({ S3_BUCKET: 'only-a-bucket' })).toBeUndefined()
    expect(backupS3ConfigFrom(undefined)).toBeUndefined()
  })

  it('uploads a copy under the configured prefix and describes it without credentials', async () => {
    const endpoint = await stub((_req, _body, res) => {
      res.setHeader('ETag', '"etag"')
      res.statusCode = 200
      res.end()
    })
    try {
      const config = backupS3ConfigFrom({
        BACKUP_S3_ENDPOINT_URL: endpoint.base,
        BACKUP_S3_BUCKET: 'safe-bucket',
        BACKUP_S3_ACCESS_KEY: 'access-key',
        BACKUP_S3_SECRET_KEY: 'secret-key',
        BACKUP_S3_USE_SSL: 'false',
      })!
      const uploader = s3BackupUploader(config)
      expect(uploader.describe).toMatchObject({ configured: true, bucket: 'safe-bucket', prefix: 'backups/' })
      expect(uploader.describe.destination).toContain('safe-bucket/backups/')
      expect(uploader.describe.destination).not.toContain('secret-key')

      const bytes = new Uint8Array([1, 2, 3, 4])
      const sent = await uploader.upload('kanbantoolkit-2026-10-30T02-00-00-000.db', bytes)
      expect(sent).toEqual({
        key: 'backups/kanbantoolkit-2026-10-30T02-00-00-000.db',
        destination: uploader.describe.destination,
      })
      expect(endpoint.requests).toHaveLength(1)
      expect(endpoint.requests[0]!.method).toBe('PUT')
      expect(new URL(endpoint.requests[0]!.url, endpoint.base).pathname).toBe(
        '/safe-bucket/backups/kanbantoolkit-2026-10-30T02-00-00-000.db',
      )
      expect([...endpoint.requests[0]!.body]).toEqual([1, 2, 3, 4])
    } finally {
      await endpoint.close()
    }
  })
})
