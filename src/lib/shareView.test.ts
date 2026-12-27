import { describe, expect, it } from 'vitest'
import { decodeViewSnapshot, snapshotOfView } from '@/domain/filters'
import { NO_FILTERS } from '@/domain/filters'
import { shareViewUrl } from './shareView'

describe('shared view links', () => {
  const snapshot = snapshotOfView(
    { ...NO_FILTERS, blocked: true, priorities: ['urgent'], text: '  signup  ' },
    { detail: 'compact', sort: 'priority', grouping: 'type', density: 'compact', filterDisplay: 'hide' },
  )

  it('writes a self-contained board link on the current app path', () => {
    const url = shareViewUrl({ boardId: 'b-atlas', view: 'board' }, snapshot, 'https://example.test/app')
    expect(url.startsWith('https://example.test/app?board=b-atlas&viewState=')).toBe(true)
    expect(url).not.toContain('item=')
    const token = new URL(url).searchParams.get('viewState')
    expect(decodeViewSnapshot(token)).toEqual(snapshot)
    expect(snapshot.filters.text).toBe('signup')
  })

  it('keeps the Search view and its query in the place alongside the snapshot', () => {
    const url = shareViewUrl({ boardId: 'b-atlas', view: 'search', q: '  signup  ' }, snapshot, 'https://example.test/app')
    const parsed = new URL(url)
    expect(parsed.searchParams.get('board')).toBe('b-atlas')
    expect(parsed.searchParams.get('view')).toBe('search')
    expect(parsed.searchParams.get('q')).toBe('signup')
    expect(decodeViewSnapshot(parsed.searchParams.get('viewState'))).toEqual(snapshot)
  })

  it('leaves the board as the only place part when sharing a board view', () => {
    const url = shareViewUrl({ boardId: 'b-atlas', view: 'board', q: 'ignored on board' }, snapshot, 'https://example.test/app')
    const parsed = new URL(url)
    expect(parsed.searchParams.get('q')).toBeNull()
    expect(parsed.searchParams.get('view')).toBeNull()
  })
})
