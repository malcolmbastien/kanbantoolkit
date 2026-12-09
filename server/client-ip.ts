/**
 * Whose address a request came from.
 *
 * A forwarded header is a claim; the socket's peer is a fact. The header is read only when the
 * operator has said a proxy they control sets it, because the address keys rate limits and audit
 * hashes — letting a client choose its own would make both meaningless (task 263).
 */

export function clientIpFor(input: { peer?: string | null; forwardedFor?: string | null; trustProxy: boolean }): string {
  if (input.trustProxy) {
    const forwarded = input.forwardedFor?.split(',')[0]?.trim()
    if (forwarded) return forwarded
  }
  const peer = input.peer?.trim()
  return peer || 'unknown'
}
