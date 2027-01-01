import { describe, expect, it } from 'vitest'
import {
  MANUAL_GROUPS,
  MANUAL_HOME_ID,
  MANUAL_PAGES,
  manualInlineParts,
  manualPage,
  manualPagesMatching,
} from './manual'

const textsOf = (page: (typeof MANUAL_PAGES)[number]) =>
  page.blocks.flatMap((block) => {
    if (block.type === 'bullets' || block.type === 'steps') return block.items
    if (block.type === 'image') return [block.alt, block.caption]
    if (block.type === 'shortcuts') return []
    return [block.text]
  })

describe('built-in manual content', () => {
  it('has unique page ids and every page belongs to an indexed group', () => {
    const ids = MANUAL_PAGES.map((page) => page.id)
    expect(new Set(ids).size).toBe(ids.length)
    const groupIds = new Set(MANUAL_GROUPS.map((group) => group.id))
    for (const page of MANUAL_PAGES) {
      expect(groupIds.has(page.group), `${page.id} belongs to a group`).toBe(true)
      expect(page.title.trim().length, `${page.id} has a title`).toBeGreaterThan(0)
      expect(page.summary.trim().length, `${page.id} has a summary`).toBeGreaterThan(0)
      expect(page.blocks.length, `${page.id} has content`).toBeGreaterThan(0)
    }
    expect(ids).toContain(MANUAL_HOME_ID)
    for (const group of MANUAL_GROUPS) {
      expect(MANUAL_PAGES.some((page) => page.group === group.id), `${group.title} has pages`).toBe(true)
    }
  })

  it('links every [[wiki link]] to an existing page and never leaves an unparsed token', () => {
    const ids = new Set(MANUAL_PAGES.map((page) => page.id))
    for (const page of MANUAL_PAGES) {
      for (const text of textsOf(page)) {
        for (const part of manualInlineParts(text)) {
          if (part.kind !== 'link') continue
          expect(ids.has(part.target), `${page.id} links to ${part.target}`).toBe(true)
          expect(part.label.trim().length, `${page.id} has a label for ${part.target}`).toBeGreaterThan(0)
        }
      }
    }
  })

  it('covers the important views and elements in the index', () => {
    const ids = new Set(MANUAL_PAGES.map((page) => page.id))
    for (const id of [
      'boards',
      'lanes',
      'cards',
      'detail-levels',
      'initiatives',
      'discovery',
      'dependencies',
      'dashboard',
      'timeline',
      'flow',
      'planning',
      'work-map',
      'search',
      'archive',
      'drawer',
      'moving',
      'templates',
      'settings',
      'appearance',
      'shortcuts',
    ]) {
      expect(ids.has(id), `manual has a page for ${id}`).toBe(true)
    }
    const withImages = MANUAL_PAGES.filter((page) => page.blocks.some((block) => block.type === 'image'))
    expect(withImages.length, 'the manual uses screenshots').toBeGreaterThanOrEqual(10)
  })

  it('falls back to the first page and searches titles, summaries and bodies', () => {
    expect(manualPage('does-not-exist').id).toBe(MANUAL_HOME_ID)
    expect(manualPagesMatching('').length).toBe(MANUAL_PAGES.length)
    expect(manualPagesMatching('exit criteria').some((page) => page.id === 'lanes')).toBe(true)
    expect(manualPagesMatching('monte carlo').some((page) => page.id === 'planning')).toBe(true)
    expect(manualPagesMatching('zzzz-no-match')).toEqual([])
  })

  it('parses inline text and wiki links without dropping prose', () => {
    expect(manualInlineParts('See [[cards|Cards]] for work.')).toEqual([
      { kind: 'text', text: 'See ' },
      { kind: 'link', target: 'cards', label: 'Cards' },
      { kind: 'text', text: ' for work.' },
    ])
    expect(manualInlineParts('Plain text only')).toEqual([{ kind: 'text', text: 'Plain text only' }])
  })
})
