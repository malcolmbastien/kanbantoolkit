/**
 * Canonical request identity for idempotency keys.
 *
 * The fingerprint is SHA-256 over an operation name and a stable JSON rendering of the request
 * payload: object keys are sorted, arrays keep their order, and undefined members are omitted.
 * Two retries of one change produce the same value; a different body under the same key does not.
 */

import { sha256 } from './auth/oauth'

function canonical(value: unknown): string {
  if (value === null) return 'null'
  if (Array.isArray(value)) return `[${value.map((entry) => canonical(entry === undefined ? null : entry)).join(',')}]`
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>
    return `{${Object.keys(record)
      .filter((key) => record[key] !== undefined)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonical(record[key])}`)
      .join(',')}}`
  }
  return JSON.stringify(value) ?? 'null'
}

export async function requestFingerprint(operation: string, payload: unknown): Promise<string> {
  return sha256(`${operation}\n${canonical(payload)}`)
}
