import { describe, expect, it } from 'vitest'
import { editorRoundTrip } from './roundtrip.ts'

describe('editorRoundTrip', () => {
  it('shows what the editor does to a description it only opens', () => {
    // Every line is a paragraph of its own, joined by a blank line.
    expect(editorRoundTrip('x\ny')).toBe('x\n\ny')
    // Two stars read as emphasis, whatever the spaces around them.
    expect(editorRoundTrip('a * b * c')).not.toBe('a * b * c')
    expect(editorRoundTrip('a * b * c')).toBe('a *b *c')
    // A heading deeper than 3, a list written with `*`, a list followed by text.
    expect(editorRoundTrip('#### four')).toBe('four')
    expect(editorRoundTrip('- a\nb')).toBe('- a\n\nb')
  })

  it('leaves the markdown it writes itself alone', () => {
    for (const md of ['# One\n\n## Two\n\ntext', '- a\n- b\n\n1. c\n2. d', '**bold** and *soft* and `code`', '```\ncode\n  indented\n```', '[l](https://a.example/)']) {
      expect(editorRoundTrip(md), md).toBe(md)
    }
  })

  it('keeps an empty description empty', () => {
    expect(editorRoundTrip('')).toBe('')
  })
})
