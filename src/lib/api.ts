/**
 * The one way this app talks to its own API.
 *
 * Every panel used to hand-roll a `fetch`, a JSON parse and an error message, so the same refusal
 * could read differently in two places and a 204 could crash a caller that expected a body. This
 * helper keeps the shared parts — same-origin paths, JSON in and out, the server's `{ error, code }`
 * shape, an abort on a slow request — and leaves the decisions ("show this", "fall back to the
 * local copy") with the caller.
 *
 * It is deliberately not clever about retries: a write that matters has its own queue (`queue.ts`)
 * and a retry belongs there, where the change's identity is known.
 */

export interface ApiErrorBody {
  error?: string
  code?: string
  [key: string]: unknown
}

export class ApiError extends Error {
  readonly status: number
  readonly code?: string
  readonly body?: ApiErrorBody

  constructor(status: number, message: string, body?: ApiErrorBody) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = body?.code
    this.body = body
  }
}

export interface ApiRequest {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  /** Sent as JSON with the matching content type. */
  json?: unknown
  /** Sent as-is; `json` wins when both are given. */
  body?: BodyInit
  headers?: HeadersInit
  signal?: AbortSignal
  /** Abort after this long. Off by default, because a read may legitimately be slow. */
  timeoutMs?: number
  /** A request that must outlive the page (a lease release). */
  keepalive?: boolean
}

const headersOf = (request: ApiRequest): Headers => {
  const headers = new Headers(request.headers)
  if (!headers.has('accept')) headers.set('accept', 'application/json')
  if (request.json !== undefined && !headers.has('content-type')) headers.set('content-type', 'application/json')
  return headers
}

const signalOf = (request: ApiRequest): AbortSignal | undefined => {
  if (!request.timeoutMs) return request.signal
  const timeout = AbortSignal.timeout(request.timeoutMs)
  return request.signal ? AbortSignal.any([request.signal, timeout]) : timeout
}

/**
 * One request, with the server's answer or a typed refusal.
 *
 * A `2xx` with no body (`204`) answers `undefined`. A non-2xx throws `ApiError`, carrying the
 * status, the `code` and the parsed body; a body that is not JSON is reported by status alone.
 */
export async function apiFetch<T = unknown>(path: string, request: ApiRequest = {}): Promise<T> {
  const response = await fetch(path, {
    method: request.method ?? (request.json !== undefined || request.body !== undefined ? 'POST' : 'GET'),
    headers: headersOf(request),
    body: request.json !== undefined ? JSON.stringify(request.json) : request.body,
    signal: signalOf(request),
    keepalive: request.keepalive,
  })

  if (response.status === 204) return undefined as T
  const text = await response.text()
  let parsed: unknown
  if (text) {
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = undefined
    }
  }

  if (!response.ok) {
    const body = parsed && typeof parsed === 'object' ? (parsed as ApiErrorBody) : undefined
    throw new ApiError(response.status, body?.error ?? `the server answered ${response.status}`, body)
  }
  return parsed as T
}

/**
 * The same request, for a caller with a local fallback: any failure is `undefined` rather than an
 * exception. A static deployment answering an API path with HTML is not an error to show.
 */
export async function apiFetchOrUndefined<T>(path: string, request: ApiRequest = {}): Promise<T | undefined> {
  try {
    return await apiFetch<T>(path, request)
  } catch {
    return undefined
  }
}
