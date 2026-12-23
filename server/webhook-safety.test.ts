import { describe, expect, it } from 'vitest'
import { allowPrivateWebhooks, webhookAddressProblem, webhookDestinationProblem } from './webhook-safety'

describe('the webhook destination rule', () => {
  it('allows the public internet', () => {
    expect(webhookDestinationProblem('https://receiver.example/events')).toBeUndefined()
    expect(webhookDestinationProblem('http://203.0.113.9:8080/hook')).toMatch(/private or reserved/)
    expect(webhookDestinationProblem('http://8.8.8.8/hook')).toBeUndefined()
    expect(webhookDestinationProblem('https://hooks.slack.com/services/x')).toBeUndefined()
  })

  it('refuses loopback, private names and reserved addresses', () => {
    for (const url of [
      'http://localhost:8787/api',
      'http://127.0.0.1/',
      'http://0.0.0.0/',
      'http://10.0.0.5/',
      'http://172.16.4.4/',
      'http://192.168.1.4/',
      'http://169.254.169.254/latest/meta-data/',
      'http://100.64.0.1/',
      'http://[::1]/',
      'http://[fe80::1]/',
      'http://[fc00::1]/',
      'http://service.internal/',
      'http://printer.local/',
    ]) {
      expect(webhookDestinationProblem(url), url).toBeTruthy()
    }
  })

  it('refuses a scheme or credentials that are not a webhook', () => {
    expect(webhookDestinationProblem('file:///etc/passwd')).toMatch(/http or https/)
    expect(webhookDestinationProblem('ftp://receiver.example/x')).toMatch(/http or https/)
    expect(webhookDestinationProblem('https://user:pass@receiver.example/x')).toMatch(/credentials/)
    expect(webhookDestinationProblem('not a url')).toMatch(/not a URL/)
  })

  it('is relaxed only by the explicit switch, and metadata stays refused even then', () => {
    expect(webhookDestinationProblem('http://127.0.0.1:9000/', { allowPrivate: true })).toBeUndefined()
    expect(webhookDestinationProblem('http://192.168.1.4/', { allowPrivate: true })).toBeUndefined()
    expect(webhookDestinationProblem('file:///etc/passwd', { allowPrivate: true })).toMatch(/http or https/)
    for (const url of [
      'http://0.0.0.0/',
      'http://169.254.169.254/latest/meta-data/',
      'http://[fe80::1]/',
      'http://[ff02::1]/',
    ]) {
      expect(webhookDestinationProblem(url, { allowPrivate: true }), url).toMatch(/private or reserved/)
    }
    expect(allowPrivateWebhooks({ ALLOW_PRIVATE_WEBHOOKS: '1' })).toBe(true)
    expect(allowPrivateWebhooks({ ALLOW_PRIVATE_WEBHOOKS: 'no' })).toBe(false)
    expect(allowPrivateWebhooks({})).toBe(false)
  })

  it('checks every resolved address, including IPv4-mapped IPv6', () => {
    for (const address of [
      '127.0.0.1',
      '10.0.0.5',
      '172.16.4.4',
      '192.168.1.4',
      '100.64.0.1',
      '169.254.169.254',
      '0.0.0.0',
      '::1',
      'fc00::1',
      'fe80::1',
      '::ffff:127.0.0.1',
      '::ffff:7f00:1',
    ]) {
      expect(webhookAddressProblem(address), address).toMatch(/private or reserved/)
    }
    expect(webhookAddressProblem('8.8.8.8')).toBeUndefined()
    expect(webhookAddressProblem('127.0.0.1', { allowPrivate: true })).toBeUndefined()
    expect(webhookAddressProblem('169.254.169.254', { allowPrivate: true })).toMatch(/private or reserved/)
  })
})
