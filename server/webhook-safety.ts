/**
 * Where a webhook may be delivered.
 *
 * A webhook URL is entered by a workspace administrator and fetched by the server. Without a
 * destination rule, that is a request to any address the server can reach — the loopback admin
 * port, a cloud metadata service, another machine on the private network. The rule below allows
 * the public internet and refuses the rest, unless the operator explicitly opts in for a local
 * receiver. Redirects are rechecked hop by hop, because a public host may redirect inward.
 *
 * The check is on the URL, not on the connection. A name can resolve differently between the check
 * and the fetch (DNS rebinding); closing that completely needs a transport that pins the resolved
 * address, which the portable runtime does not offer. Manual redirects and the IP-literal checks
 * below are the portable part of the defence, and are what the tests cover.
 */

const PRIVATE_SUFFIXES = ['.localhost', '.local', '.internal', '.home.arpa', '.lan']

/** Whether a dotted quad is in a range that is not the public internet. */
function privateIPv4(address: string): boolean {
  const parts = address.split('.').map(Number)
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return true
  const [a, b] = parts
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51) ||
    (a === 203 && b === 0 && parts[2] === 113) ||
    a >= 224
  )
}

/** Whether an IPv6 literal is loopback, unspecified, private or link-local. */
function privateIPv6(address: string): boolean {
  const bare = address.replace(/^\[|\]$/g, '').toLowerCase()
  if (bare === '::1' || bare === '::') return true
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(bare)
  if (mapped) return privateIPv4(mapped[1])
  return bare.startsWith('fc') || bare.startsWith('fd') || bare.startsWith('fe8') || bare.startsWith('fe9') || bare.startsWith('fea') || bare.startsWith('feb')
}

function isIpLiteral(host: string): boolean {
  return /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':')
}

/** Whether a configured switch turns the private-destination guard off. */
export function allowPrivateWebhooks(env: unknown): boolean {
  const value = (env as Record<string, unknown> | undefined)?.ALLOW_PRIVATE_WEBHOOKS
  if (typeof value !== 'string') return false
  return ['1', 'true', 'yes', 'on'].includes(value.trim().toLowerCase())
}

/**
 * Why this destination is refused, or nothing.
 *
 * `allowPrivate` is the operator's explicit choice to deliver to a receiver on this machine — the
 * local development case. It does not relax the protocol or credential rules.
 */
export function webhookDestinationProblem(value: string, options: { allowPrivate?: boolean } = {}): string | undefined {
  let url: URL
  try {
    url = new URL(value)
  } catch {
    return 'that is not a URL'
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'a webhook must use http or https'
  if (url.username || url.password) return 'a webhook address must not carry credentials'
  if (options.allowPrivate) return undefined

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (host === 'localhost' || PRIVATE_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    return 'a webhook must not point at this machine or a private name'
  }
  if (isIpLiteral(host)) {
    const privateAddress = host.includes(':') ? privateIPv6(host) : privateIPv4(host)
    if (privateAddress) return 'a webhook must not point at a private or reserved address'
  }
  return undefined
}
