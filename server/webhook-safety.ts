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
 * and the fetch (DNS rebinding); the Node runtime closes that gap with a pinned connection
 * (`outbound.node.ts`), while the portable Worker path keeps the URL/IP-literal defence and says so
 * in the docs. Manual redirects and the IP-literal checks below are what every runtime shares.
 */

const PRIVATE_SUFFIXES = ['.localhost', '.local', '.internal', '.home.arpa', '.lan']

function ipv4Parts(address: string): [number, number, number, number] | undefined {
  const parts = address.split('.').map(Number)
  if (parts.length !== 4 || parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)) return undefined
  return parts as [number, number, number, number]
}

/**
 * What even `ALLOW_PRIVATE_WEBHOOKS` never opens: cloud metadata, link-local, multicast and the
 * unspecified `0.0.0.0/8` range.
 */
function alwaysDeniedIPv4(parts: [number, number, number, number]): boolean {
  const [a, b] = parts
  return a === 0 || (a === 169 && b === 254) || a >= 224
}

/** Whether a dotted quad is in a range that is not the public internet. */
function privateIPv4Parts(parts: [number, number, number, number]): boolean {
  const [a, b, c] = parts
  return (
    alwaysDeniedIPv4(parts) ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 172 && b >= 16 && b <= 31) ||
    a === 192 ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51) ||
    (a === 203 && b === 0 && c === 113)
  )
}

function mappedIPv4(address: string): [number, number, number, number] | undefined {
  const dotted = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(address)
  if (dotted) return ipv4Parts(dotted[1]!)
  const hex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(address)
  if (!hex) return undefined
  const high = parseInt(hex[1]!, 16)
  const low = parseInt(hex[2]!, 16)
  return [high >> 8, high & 255, low >> 8, low & 255]
}

/** Metadata, link-local, unspecified and multicast IPv6 addresses. */
function alwaysDeniedIPv6(address: string): boolean {
  const bare = address.replace(/^\[|\]$/g, '').toLowerCase()
  if (bare === '::') return true
  if (/^fe[89ab][0-9a-f]?:/i.test(bare)) return true
  if (/^ff[0-9a-f]{2}:/i.test(bare)) return true
  const mapped = mappedIPv4(bare)
  return mapped ? alwaysDeniedIPv4(mapped) : false
}

/** Whether an IPv6 literal is loopback, unspecified, private or link-local. */
function privateIPv6(address: string): boolean {
  const bare = address.replace(/^\[|\]$/g, '').toLowerCase()
  if (bare === '::1' || bare === '::') return true
  const mapped = mappedIPv4(bare)
  if (mapped) return privateIPv4Parts(mapped)
  if (/^fe[89ab][0-9a-f]?:/i.test(bare)) return true
  if (/^ff[0-9a-f]{2}:/i.test(bare)) return true
  return /^f[cd][0-9a-f]{0,2}:/i.test(bare)
}

function isIpLiteral(host: string): boolean {
  return /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':')
}

/**
 * Why a resolved address is refused, or nothing. `allowPrivate` opens private and loopback
 * networks for a local receiver, but metadata, link-local, multicast and 0.0.0.0/8 stay closed.
 */
export function webhookAddressProblem(address: string, options: { allowPrivate?: boolean } = {}): string | undefined {
  const bare = address.trim().replace(/^\[|\]$/g, '').toLowerCase()
  const parts = ipv4Parts(bare)
  if (parts) {
    if (alwaysDeniedIPv4(parts)) return 'a webhook must not point at a private or reserved address'
    if (!options.allowPrivate && privateIPv4Parts(parts)) return 'a webhook must not point at a private or reserved address'
    return undefined
  }
  if (bare.includes(':')) {
    if (alwaysDeniedIPv6(bare)) return 'a webhook must not point at a private or reserved address'
    if (!options.allowPrivate && privateIPv6(bare)) return 'a webhook must not point at a private or reserved address'
    return undefined
  }
  return 'that is not an IP address'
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
  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, '')
  if (isIpLiteral(host)) return webhookAddressProblem(host, options)
  if (options.allowPrivate) return undefined
  if (host === 'localhost' || PRIVATE_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
    return 'a webhook must not point at this machine or a private name'
  }
  return undefined
}
