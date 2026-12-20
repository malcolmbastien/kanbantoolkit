import { describe, expect, it } from 'vitest'
import {
  cardReferenceMarkdown,
  cardReferenceMatches,
  cardReferenceReading,
  displayReferences,
  parseReferenceTarget,
  referenceContext,
  referenceQueryAt,
  referencedCardIds,
  referencedUserIds,
  referenceTokens,
  userMentionMarkdown,
} from './references'
import type { Item, Placement } from './types'

const item = (id: string, title: string, extra: Partial<Item> = {}): Item => ({
  id,
  title,
  typeId: 't-story',
  createdAt: 0,
  ...extra,
})

describe('cardReferenceMatches', () => {
  const placement = (boardId: string, itemId: string): Placement => ({
    id: `${boardId}:${itemId}`,
    boardId,
    itemId,
    laneId: 'lane',
  })
  const atlas = item('atlas-card', 'Atlas billing')
  const atlasSecond = item('atlas-second', 'Atlas onboarding')
  const nova = item('nova-card', 'Nova billing migration')
  const archived = item('old-card', 'Atlas archived billing', { archived: true })
  const items = [atlas, atlasSecond, nova, archived]
  const placements = [placement('b-atlas', 'atlas-card'), placement('b-atlas', 'atlas-second'), placement('b-nova', 'nova-card')]

  it('defaults an empty query to the active cards placed on that board', () => {
    expect(cardReferenceMatches(items, placements, { query: '', boardId: 'b-atlas' }).map((i) => i.id)).toEqual([
      'atlas-card',
      'atlas-second',
    ])
  })

  it('searches the whole workspace once a query is typed, keeping the current card out', () => {
    expect(
      cardReferenceMatches(items, placements, { query: 'billing', boardId: 'b-atlas', currentItemId: 'atlas-card' }).map(
        (i) => i.id,
      ),
    ).toEqual(['nova-card'])
  })

  it('does not offer archived cards even when their title matches', () => {
    expect(cardReferenceMatches(items, placements, { query: 'archived', boardId: 'b-atlas' })).toEqual([])
  })

  it('falls back to the current card’s board when no board is passed', () => {
    expect(cardReferenceMatches(items, placements, { query: '', currentItemId: 'atlas-card' }).map((i) => i.id)).toEqual([
      'atlas-second',
    ])
  })
})

describe('inline references in descriptions', () => {
  it('round-trips labels with brackets, backslashes, ampersands and line breaks', () => {
    const md = cardReferenceMarkdown('i-1', 'A [draft] \\ final\nline')
    expect(md).toBe('[A \\[draft\\] \\\\ final line](card:i-1)')
    expect(referenceTokens(md)).toEqual([
      expect.objectContaining({ kind: 'card', id: 'i-1', label: 'A [draft] \\ final line' }),
    ])
    expect(userMentionMarkdown('u-1', 'Riley Kim')).toBe('[Riley Kim](user:u-1)')
    expect(parseReferenceTarget('card:i%2D1')).toEqual({ kind: 'card', id: 'i-1' })
    expect(parseReferenceTarget('https://example.com')).toBeUndefined()
    expect(parseReferenceTarget('card:%E0%A4%A')).toBeUndefined()
  })

  it('leaves references written inside code literal', () => {
    const md = '`[x](card:i-1)` and ```\n[y](user:u-1)\n``` and [z](card:i-2)'
    expect(referenceTokens(md)).toEqual([
      expect.objectContaining({ kind: 'card', id: 'i-2', label: 'z' }),
    ])
  })

  it('collects distinct card and user ids in first-appearance order', () => {
    const md = `${cardReferenceMarkdown('i-1', 'One')} ${userMentionMarkdown('u-1', 'Ada')} ${cardReferenceMarkdown('i-1', 'Renamed')} ${userMentionMarkdown('u-2', 'Grace')}`
    expect(referencedCardIds(md)).toEqual(['i-1'])
    expect(referencedUserIds(md)).toEqual(['u-1', 'u-2'])
  })

  it('finds the trigger at the caret, honouring word boundaries and both symbols', () => {
    expect(referenceQueryAt('Ask @Ri', 7)).toEqual({ kind: 'user', start: 4, query: 'Ri' })
    expect(referenceQueryAt('See #Pay', 8)).toEqual({ kind: 'card', start: 4, query: 'Pay' })
    expect(referenceQueryAt('Write ada@example.com', 22)).toBeUndefined()
    expect(referenceQueryAt('foo#bar', 7)).toBeUndefined()
    expect(referenceQueryAt('mix @a #b', 9)).toEqual({ kind: 'card', start: 7, query: 'b' })
    expect(referenceQueryAt('@a @b', 5)).toEqual({ kind: 'user', start: 3, query: 'b' })
  })

  it('renders labels by current targets and leaves code alone', () => {
    const md = `${cardReferenceMarkdown('i-1', 'Old title')} with ${userMentionMarkdown('u-1', 'Old name')} and \`[x](card:i-1)\``
    expect(displayReferences(md, { card: () => 'New title', user: () => 'New name' })).toBe(
      '#New title with @New name and `[x](card:i-1)`',
    )
    expect(displayReferences(md)).toBe('#Old title with @Old name and `[x](card:i-1)`')
  })

  it('makes a readable context line around a reference', () => {
    const md = `# Plan\n\n- **Review** ${cardReferenceMarkdown('i-1', 'Old title')} with [docs](https://example.com)`
    expect(referenceContext(md, 'card', 'i-1', { card: () => 'New title' })).toBe('Review #New title with docs')
    expect(referenceContext(md, 'card', 'missing')).toBeUndefined()
  })

  it('derives outgoing and incoming card mentions from descriptions', () => {
    const target = item('i-2', 'Billing retry policy')
    const source = item('i-1', 'Signup form', {
      description: `See ${cardReferenceMarkdown('i-2', 'Old billing title')} and ${cardReferenceMarkdown('i-2', 'Again')} and ${cardReferenceMarkdown('i-1', 'Self')}.`,
    })
    const other = item('i-3', 'Usage billing', {
      description: `${cardReferenceMarkdown('i-2', 'Billing retry policy')}\nsecond line`,
    })
    const reading = cardReferenceReading(target, [source, target, other])
    expect(reading.references).toEqual([])
    expect(reading.referencedBy).toEqual([
      { item: source, context: 'See #Old billing title and #Again and #Self.' },
      { item: other, context: '#Billing retry policy' },
    ])
    const sourceReading = cardReferenceReading(source, [source, target, other], {
      card: (id) => [source, target, other].find((entry) => entry.id === id)?.title,
    })
    expect(sourceReading.references).toEqual([target])
    expect(sourceReading.referencedBy).toEqual([])
    expect(cardReferenceReading(target, [source, target, other], { card: (id) => [source, target, other].find((entry) => entry.id === id)?.title }).referencedBy[0].context).toBe(
      'See #Billing retry policy and #Billing retry policy and #Signup form.',
    )
  })
})
