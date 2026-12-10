/**
 * One line per event, as JSON, with the things that must never be written left out.
 *
 * An operator reads container logs, so a log line has to be greppable and complete enough to act
 * on: what happened, which request or job, and why. It must also never become a second copy of the
 * workspace: no bodies, no cookies, no tokens, no passwords, no addresses. `redact` enforces the
 * second rule at the boundary, so a caller that passes a whole object still cannot leak the field
 * a person would mind.
 *
 * `LOG_FORMAT=text` keeps the human-readable shape for a local run; JSON is the default because a
 * log collector is the reason this exists.
 */

export type LogLevel = 'info' | 'warn' | 'error'

/** Keys whose value is a credential, an address or a secret. Matched case-insensitively. */
const SECRET = /pass(word)?$|secret|token|cookie|authorization|api[-_]?key|credential|salt/i
const PERSONAL = /^e?mail$|email|address|^ip$|ip_?hash|remote_?addr/i

/** A string long enough to be a body is not a log field. */
const MAX_STRING = 400
const MAX_STACK = 4_000

export function redact(value: unknown, key = '', depth = 0): unknown {
  if (SECRET.test(key) || PERSONAL.test(key)) return '[redacted]'
  if (value === null || value === undefined) return value
  if (typeof value === 'string') return value.length > MAX_STRING ? `${value.slice(0, MAX_STRING)}…` : value
  if (typeof value === 'number' || typeof value === 'boolean') return value
  if (value instanceof Error) {
    return {
      name: value.name,
      message: redact(value.message),
      ...(value.stack ? { stack: value.stack.slice(0, MAX_STACK) } : {}),
    }
  }
  if (depth >= 4) return '[deep]'
  if (Array.isArray(value)) return value.slice(0, 50).map((entry) => redact(entry, key, depth + 1))
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [field, entry] of Object.entries(value as Record<string, unknown>).slice(0, 50)) {
      out[field] = redact(entry, field, depth + 1)
    }
    return out
  }
  return String(value)
}

/** Whether the operator asked for human-readable lines instead of JSON. */
function textFormat(env: unknown): boolean {
  return (env as Record<string, unknown> | undefined)?.LOG_FORMAT === 'text'
}

export interface LogOptions {
  env?: unknown
  /** A sink, so a test can read what was written. */
  write?: (line: string) => void
}

/**
 * Write one event. `fields` is flattened into the line; a nested object is kept, redacted.
 *
 * The environment is optional: a job or a route has it, a boot message does not.
 */
export function log(level: LogLevel, event: string, fields: Record<string, unknown> = {}, options: LogOptions = {}): void {
  const write = options.write ?? ((line: string) => (level === 'error' ? console.error(line) : level === 'warn' ? console.warn(line) : console.log(line)))
  const payload = redact(fields) as Record<string, unknown>
  if (textFormat(options.env)) {
    const detail = Object.entries(payload)
      .map(([key, value]) => `${key}=${typeof value === 'string' ? value : JSON.stringify(value)}`)
      .join(' ')
    write(`${level} ${event}${detail ? ` ${detail}` : ''}`)
    return
  }
  write(JSON.stringify({ at: new Date().toISOString(), level, event, ...payload }))
}

export const logInfo = (event: string, fields: Record<string, unknown> = {}, options: LogOptions = {}) =>
  log('info', event, fields, options)
export const logWarn = (event: string, fields: Record<string, unknown> = {}, options: LogOptions = {}) =>
  log('warn', event, fields, options)
export const logError = (event: string, fields: Record<string, unknown> = {}, options: LogOptions = {}) =>
  log('error', event, fields, options)

/** A short id to tie several lines to one request. */
export const requestId = (): string => crypto.randomUUID()
