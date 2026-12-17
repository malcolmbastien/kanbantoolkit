import { describe, expect, it } from 'vitest'
import { renderMarkdown } from './markdown'
import { safeMarkdownUrl } from './richText'

describe('renderMarkdown', () => {
  it('formats the marks the description editor and notes use', () => {
    const html = renderMarkdown('**bold** *italic* `code`\n\n- one\n- two')
    expect(html).toContain('<strong>bold</strong>')
    expect(html).toContain('<em>italic</em>')
    expect(html).toContain('<code')
    expect(html.match(/<li>/g)).toHaveLength(2)
  })

  it('escapes HTML before formatting it', () => {
    expect(renderMarkdown('<img src=x onerror=alert(1)>')).toContain('&lt;img')
  })

  it('links the web and mail, never a script scheme', () => {
    expect(renderMarkdown('[docs](https://example.com/docs)')).toContain('href="https://example.com/docs"')
    expect(renderMarkdown('[mail](mailto:team@example.com)')).toContain('href="mailto:team@example.com"')

    const unsafe = renderMarkdown('[x](javascript:alert(1))')
    expect(unsafe).not.toContain('href')
    expect(unsafe).toContain('x')
  })
})

describe('renderMarkdown link addresses', () => {
  it('escapes an ampersand in the address once', () => {
    const html = renderMarkdown('[x](https://a.invalid/?a=1&b=2&c=3)')
    expect(html).toContain('href="https://a.invalid/?a=1&amp;b=2&amp;c=3"')
    expect(html).not.toContain('&amp;amp;')
  })

  it('still refuses a script scheme, also when it is spelled with escaped characters', () => {
    expect(renderMarkdown('[x](javascript:alert(1))')).not.toContain('href')
    expect(renderMarkdown('[x](javascript:a&b)')).not.toContain('href')
  })

  it('does not let a quote or an angle bracket in the address break out of the attribute', () => {
    const html = renderMarkdown('[x](https://a.invalid/?q="onmouseover=1<b>)')
    expect(html).not.toContain('"onmouseover')
    expect(html).not.toContain('<b>')
    expect(html.match(/ href="/g)).toHaveLength(1)
  })
})

describe('renderMarkdown inline references', () => {
  it('renders card and teammate links as chips with safe, current labels', () => {
    const html = renderMarkdown('[Old title](card:i-1) and [Old name](user:u-1)')
    expect(html).toContain('data-card-ref="i-1"')
    expect(html).toContain('>#Old title</span>')
    expect(html).toContain('data-user-mention="u-1"')
    expect(html).toContain('>@Old name</span>')
    expect(html).not.toContain('href="card:')

    const resolved = renderMarkdown('[Old title](card:i-1) and [Old name](user:u-1)', {
      card: () => 'New <title>',
      user: () => 'New & name',
    })
    expect(resolved).toContain('>#New &lt;title&gt;</span>')
    expect(resolved).toContain('>@New &amp; name</span>')
    expect(resolved).not.toContain('<title>')
  })

  it('keeps a bracket in a reference label from breaking the link syntax', () => {
    const html = renderMarkdown('[A \\[draft\\]](card:i-1)')
    expect(html).toContain('data-card-ref="i-1"')
    expect(html).toContain('>#A [draft]</span>')
  })
})

describe('safeMarkdownUrl', () => {
  it('fills in https for a bare address and refuses a script scheme', () => {
    expect(safeMarkdownUrl('example.com/docs')).toBe('https://example.com/docs')
    expect(safeMarkdownUrl('mailto:team@example.com')).toBe('mailto:team@example.com')
    expect(safeMarkdownUrl('javascript:alert(1)')).toBeUndefined()
  })
})
