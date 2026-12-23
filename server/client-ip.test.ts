/**
 * Whose address a request came from, and when a forwarded header is believed.
 */

import { describe, expect, it } from 'vitest'
import { clientIpFor } from './client-ip'
import { devAuth, devAuthProblem, publicUrl, publicUrlProblem, trustProxy } from './config'

describe('the client address', () => {
  it('is the socket peer when no proxy is configured, whatever the header says', () => {
    expect(clientIpFor({ peer: '198.51.100.9', forwardedFor: '203.0.113.7', trustProxy: false })).toBe('198.51.100.9')
    expect(clientIpFor({ peer: '198.51.100.9', trustProxy: false })).toBe('198.51.100.9')
  })

  it('believes the first forwarded address only behind a configured proxy', () => {
    expect(clientIpFor({ peer: '127.0.0.1', forwardedFor: '203.0.113.7, 10.0.0.1', trustProxy: true })).toBe('203.0.113.7')
    expect(clientIpFor({ peer: '127.0.0.1', forwardedFor: '', trustProxy: true })).toBe('127.0.0.1')
  })

  it('falls back to a word rather than a guess when there is no peer at all', () => {
    expect(clientIpFor({ trustProxy: false })).toBe('unknown')
  })

  it('is off unless TRUST_PROXY says so in words', () => {
    for (const value of ['1', 'true', 'yes', 'on', 'TRUE']) expect(trustProxy({ TRUST_PROXY: value })).toBe(true)
    for (const value of ['', '0', 'false', 'no', 'off', undefined]) expect(trustProxy({ TRUST_PROXY: value })).toBe(false)
  })
})

describe('the development door', () => {
  it('does not exist on a production instance, even when asked for', () => {
    expect(devAuth({ NODE_ENV: 'production', AUTH_DEV: '1' })).toBe(false)
    expect(devAuthProblem({ NODE_ENV: 'production', AUTH_DEV: '1' })).toMatch(/AUTH_DEV/)
    expect(devAuthProblem({ NODE_ENV: 'production' })).toBeUndefined()
    expect(devAuthProblem({ NODE_ENV: 'development', AUTH_DEV: '1' })).toBeUndefined()
  })

  it('is still available to a development run and the browser suite', () => {
    expect(devAuth({ AUTH_DEV: '1' })).toBe(true)
    expect(devAuth({ NODE_ENV: 'development', AUTH_DEV: '1' })).toBe(true)
    expect(devAuth({ AUTH_DEV: '0' })).toBe(false)
  })
})

describe('the public address', () => {
  it('refuses a plain-http address a network can reach', () => {
    expect(publicUrlProblem({ NODE_ENV: 'production', PUBLIC_URL: 'http://kanban.example.com' })).toMatch(/https/)
    expect(publicUrlProblem({ NODE_ENV: 'production', PUBLIC_URL: 'http://192.168.1.4:8787' })).toMatch(/https/)
  })

  it('allows https and a loopback trial, and refuses a missing production origin', () => {
    expect(publicUrlProblem({ NODE_ENV: 'production', PUBLIC_URL: 'https://kanban.example.com' })).toBeUndefined()
    expect(publicUrlProblem({ NODE_ENV: 'production', PUBLIC_URL: 'http://localhost:8787' })).toBeUndefined()
    expect(publicUrlProblem({ NODE_ENV: 'production', PUBLIC_URL: 'http://127.0.0.1:8787' })).toBeUndefined()
    expect(publicUrlProblem({ NODE_ENV: 'production' })).toMatch(/PUBLIC_URL is required/)
    expect(publicUrlProblem({ NODE_ENV: 'development', PUBLIC_URL: 'http://kanban.example.com' })).toBeUndefined()
  })

  it('says so when the value is malformed, credential-bearing or not an origin', () => {
    expect(publicUrlProblem({ NODE_ENV: 'production', PUBLIC_URL: 'not a url' })).toMatch(/not a URL/)
    expect(publicUrlProblem({ NODE_ENV: 'production', PUBLIC_URL: 'ftp://kanban.example.com' })).toMatch(/http or https/)
    expect(publicUrlProblem({ NODE_ENV: 'production', PUBLIC_URL: 'https://user:pass@kanban.example.com' })).toMatch(/username or password/)
    expect(publicUrlProblem({ NODE_ENV: 'production', PUBLIC_URL: 'https://kanban.example.com/team' })).toMatch(/no path/)
    expect(publicUrlProblem({ NODE_ENV: 'production', PUBLIC_URL: 'https://kanban.example.com/?x=1' })).toMatch(/no path/)
  })

  it('builds outward links from the configured origin and never a production request host', () => {
    const request = new Request('https://evil.example/api/auth/link')
    expect(publicUrl({ NODE_ENV: 'production', PUBLIC_URL: 'https://kanban.example.com/' }, request)).toBe(
      'https://kanban.example.com',
    )
    expect(publicUrl({}, request)).toBe('https://evil.example')
    expect(() => publicUrl({ NODE_ENV: 'production' }, request)).toThrow(/PUBLIC_URL is required/)
    // A malformed configured value is not a fallback in production.
    expect(() => publicUrl({ NODE_ENV: 'production', PUBLIC_URL: 'https://kanban.example.com/path' }, request)).toThrow(
      /PUBLIC_URL is required/,
    )
  })
})
