import { describe, expect, it } from 'vitest'
import { logError, logInfo, redact } from './log'

const capture = () => {
  const lines: string[] = []
  return { lines, write: (line: string) => lines.push(line) }
}

describe('structured logging', () => {
  it('writes one JSON line with the event and its fields', () => {
    const sink = capture()
    logInfo('backup.created', { bytes: 42, backup: 'kanbantoolkit-1.db' }, { write: sink.write })
    const line = JSON.parse(sink.lines[0]) as Record<string, unknown>
    expect(line).toMatchObject({ level: 'info', event: 'backup.created', bytes: 42, backup: 'kanbantoolkit-1.db' })
    expect(typeof line.at).toBe('string')
  })

  it('redacts credentials, addresses and anything long enough to be a body', () => {
    const sink = capture()
    logError(
      'request.failed',
      {
        requestId: 'r_1',
        password: 'hunter2',
        token: 'tok_live',
        cookie: 'fl_session=secret',
        email: 'ada@example.com',
        ip: '203.0.113.7',
        body: 'x'.repeat(800),
        nested: { secret: 'nope', keep: 'yes' },
      },
      { write: sink.write },
    )
    const line = JSON.parse(sink.lines[0]) as Record<string, unknown>
    expect(line.password).toBe('[redacted]')
    expect(line.token).toBe('[redacted]')
    expect(line.cookie).toBe('[redacted]')
    expect(line.email).toBe('[redacted]')
    expect(line.ip).toBe('[redacted]')
    expect(String(line.body)).toContain('…')
    expect(line.nested).toEqual({ secret: '[redacted]', keep: 'yes' })
    expect(line.requestId).toBe('r_1')
  })

  it('turns an error into a named, truncated record rather than dropping it', () => {
    const sink = capture()
    logError('job.failed', { error: new Error('the database exploded') }, { write: sink.write })
    const line = JSON.parse(sink.lines[0]) as { error: { name: string; message: string } }
    expect(line.error.name).toBe('Error')
    expect(line.error.message).toBe('the database exploded')
  })

  it('can write a human line for a local run', () => {
    const sink = capture()
    logInfo('listening', { port: 8787 }, { env: { LOG_FORMAT: 'text' }, write: sink.write })
    expect(sink.lines[0]).toBe('info listening port=8787')
  })

  it('redacts a key at any depth', () => {
    expect(redact({ a: { apiKey: 'x', ok: 1 } })).toEqual({ a: { apiKey: '[redacted]', ok: 1 } })
  })
})
