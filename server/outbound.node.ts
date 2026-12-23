/**
 * A resolve-then-pin HTTP transport for Node webhook delivery.
 *
 * Node has to resolve a hostname to connect, and a second lookup between the SSRF check and the
 * socket would let a short-TTL name answer with a public address first and a private one next.
 * This module resolves once, checks every returned address, and pins the socket to the checked
 * address while keeping the original hostname for SNI, Host and certificate verification.
 *
 * Only the Node entry imports this file; the Worker uses its platform fetch and documents that it
 * cannot pin DNS.
 */

import { lookup as dnsLookup } from 'node:dns/promises'
import http from 'node:http'
import https from 'node:https'
import { webhookAddressProblem, webhookDestinationProblem } from './webhook-safety'

export interface LookupAddress {
  address: string
  family: number
}

export type WebhookLookup = (
  hostname: string,
  options: { all: true; verbatim: true },
) => Promise<LookupAddress[]>

export interface ResolveOptions {
  allowPrivate?: boolean
  lookup?: WebhookLookup
}

/** Resolve `hostname`, refuse if any answer is denied, and return the address to pin. */
export async function resolveWebhookTarget(
  hostname: string,
  options: ResolveOptions = {},
): Promise<LookupAddress> {
  const host = hostname.replace(/^\[|\]$/g, '').toLowerCase()
  if (/^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(':')) {
    const problem = webhookAddressProblem(host, { allowPrivate: options.allowPrivate })
    if (problem) throw new Error(problem)
    return { address: host, family: host.includes(':') ? 6 : 4 }
  }

  const lookup = options.lookup ?? (dnsLookup as unknown as WebhookLookup)
  let rows: LookupAddress[]
  try {
    rows = await lookup(host, { all: true, verbatim: true })
  } catch {
    throw new Error(`the webhook hostname ${host} could not be resolved`)
  }
  if (!rows.length) throw new Error(`the webhook hostname ${host} resolved to no address`)
  for (const row of rows) {
    const problem = webhookAddressProblem(row.address, { allowPrivate: options.allowPrivate })
    if (problem) throw new Error(problem)
  }
  return rows[0]!
}

export interface PinnedFetchOptions {
  allowPrivate?: boolean
  lookup?: WebhookLookup
}

/**
 * A `fetch`-shaped transport for webhook delivery on Node. It follows no redirects itself (the
 * dispatcher handles and rechecks each hop), never reads a response body, and rejects while
 * resolving if any address is denied so no socket is opened to that destination.
 */
export function createPinnedWebhookFetch(options: PinnedFetchOptions = {}): typeof fetch {
  const allowPrivate = options.allowPrivate ?? false

  return async (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
    const url = new URL(raw)
    const destination = webhookDestinationProblem(url.toString(), { allowPrivate })
    if (destination) throw new Error(destination)

    const pinned = await resolveWebhookTarget(url.hostname, { allowPrivate, lookup: options.lookup })
    const method = init?.method ?? 'GET'
    const headers = new Headers(init?.headers)
    const body = init?.body
    if (body !== undefined && body !== null && typeof body !== 'string') {
      throw new Error('webhook bodies must be strings')
    }

    return await new Promise<Response>((resolve, reject) => {
      const transport = url.protocol === 'https:' ? https : http
      const request = transport.request(
        {
          protocol: url.protocol,
          hostname: url.hostname,
          port: url.port || undefined,
          path: `${url.pathname}${url.search}`,
          method,
          headers: Object.fromEntries(headers.entries()),
          // Pin the socket to the checked address; Node still verifies TLS against url.hostname.
          lookup: ((_hostname: string, lookupOptions: unknown, callback: (...args: unknown[]) => void) => {
            const wantsAll = Boolean((lookupOptions as { all?: boolean } | undefined)?.all)
            if (wantsAll) callback(null, [{ address: pinned.address, family: pinned.family }])
            else callback(null, pinned.address, pinned.family)
          }) as never,
        },
        (response) => {
          const responseHeaders = new Headers()
          for (const [name, value] of Object.entries(response.headers)) {
            if (Array.isArray(value)) for (const entry of value) responseHeaders.append(name, entry)
            else if (value !== undefined) responseHeaders.set(name, value)
          }
          const status = response.statusCode ?? 502
          response.on('error', () => {})
          response.destroy()
          cleanup()
          resolve(new Response(null, { status, headers: responseHeaders }))
        },
      )

      const signal = init?.signal
      const abort = () => request.destroy(new Error('the webhook request was aborted'))
      const cleanup = () => signal?.removeEventListener('abort', abort)
      request.on('error', (error) => {
        cleanup()
        reject(error)
      })
      if (signal) {
        if (signal.aborted) {
          abort()
          return
        }
        signal.addEventListener('abort', abort, { once: true })
      }
      if (body !== undefined && body !== null) request.write(body)
      request.end()
    })
  }
}
