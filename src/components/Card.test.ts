import { describe, expect, it } from 'vitest'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Card, cardPropsEqual } from './Card'
import { DoneStamp } from './CardParts'
import type { Item, IssueType } from '@/domain/types'

/**
 * The comparison behind `memo(Card)` — pure, so it can be tested without a browser. What matters
 * is that it is *narrow enough* (a card that changed re-renders) and *wide enough* (a card that
 * did not, does not — which is the whole point of having it).
 */
type CardProps = Parameters<typeof cardPropsEqual>[0]
type Criteria = CardProps['summary']['exitCriteria']
const criteria = (entries: Array<[string, boolean]>): Criteria => ({
  done: entries.filter(([, done]) => done).length,
  total: entries.length,
  items: entries.map(([text, done], index) => ({ id: `k${index}`, text, done, laneId: 'lane-1', laneName: 'Backlog' })),
})

const type: IssueType = { id: 't-story', name: 'User Story', color: '#0ea5e9' }
const item = (patch: Partial<Item> = {}): Item => ({ id: 'a', title: 'A card', typeId: 't-story', createdAt: 0, ...patch })
const summary = {
  childCount: 0,
  linksCount: 0,
  blockedBelow: 0,
  openDescendants: 0,
  done: false,
  ageDays: 1,
  checklist: { done: 1, total: 2 },
}
/** The same references the board hands every card: an item is immutable, so the store's own
 * object is what arrives, and the type and the people directory are the store's arrays. */
const sharedItem = item()
const props = (patch: Partial<CardProps> = {}): CardProps => ({
  item: sharedItem,
  type,
  summary,
  onOpen: () => {},
  ...patch,
})

describe('card memo', () => {
  it('redraws the pips when a child’s reading changes, not only its title', () => {
    const symbol = { id: 'c', bucket: 'inProgress' as const, title: 'Child' }
    expect(cardPropsEqual(props({ symbols: [symbol] }), props({ symbols: [{ ...symbol }] }))).toBe(true)
    // The same child, a different owner: the hover reading would otherwise keep the old fact.
    const owned = { ...symbol, assigneeIds: ['u-ada'] }
    expect(cardPropsEqual(props({ symbols: [symbol] }), props({ symbols: [owned] }))).toBe(false)
  })

  it('skips a card nothing has changed about', () => {
    // Fresh objects every time — the summaries and the parent labels are built per render — and
    // still equal, which is the case the board is made of.
    expect(cardPropsEqual(props(), props())).toBe(true)
    expect(cardPropsEqual(props({ parent: { id: 'p', title: 'P', type } }), props({ parent: { id: 'p', title: 'P', type } }))).toBe(true)
  })

  it('re-renders when anything the card draws has changed', () => {
    expect(cardPropsEqual(props(), props({ selected: true }))).toBe(false)
    expect(cardPropsEqual(props(), props({ multi: true }))).toBe(false)
    expect(cardPropsEqual(props(), props({ dimmed: true }))).toBe(false)
    expect(cardPropsEqual(props(), props({ boundary: true }))).toBe(false)
    expect(cardPropsEqual(props(), props({ openDependencies: 2 }))).toBe(false)
    expect(cardPropsEqual(props(), props({ hasDependencies: true }))).toBe(false)
    const links = {
      dependencies: [{ id: 'dep', title: 'Depends item', stage: 'done' as const, away: true }],
      dependents: [{ id: 'succ', title: 'Waiting item', stage: 'inProgress' as const, away: false }],
    }
    expect(cardPropsEqual(props(), props({ dependencyLinks: links }))).toBe(false)
    expect(
      cardPropsEqual(
        props({ dependencyLinks: links }),
        props({ dependencyLinks: { dependencies: [...links.dependencies], dependents: [...links.dependents] } }),
      ),
    ).toBe(true)
    expect(
      cardPropsEqual(
        props({ dependencyLinks: links }),
        props({ dependencyLinks: { ...links, dependents: [{ ...links.dependents[0], stage: 'done' }] } }),
      ),
    ).toBe(false)
    expect(
      cardPropsEqual(
        props({ dependencyLinks: links }),
        props({ dependencyLinks: { ...links, dependencies: [{ ...links.dependencies[0], away: false }] } }),
      ),
    ).toBe(false)
    expect(
      cardPropsEqual(
        props({ dependencyLinks: links }),
        props({ dependencyLinks: { ...links, dependencies: [{ ...links.dependencies[0], priority: 'high' }] } }),
      ),
    ).toBe(false)
    expect(cardPropsEqual(props(), props({ connectionsOpen: true }))).toBe(false)
    expect(cardPropsEqual(props(), props({ lateStart: '12 Mar' }))).toBe(false)
    expect(cardPropsEqual(props(), props({ locked: true }))).toBe(false)
    expect(cardPropsEqual(props(), props({ arriving: true }))).toBe(false)
    expect(cardPropsEqual(props(), props({ item: item({ title: 'Renamed' }) }))).toBe(false)
    expect(cardPropsEqual(props(), props({ summary: { ...summary, blockedBelow: 1 } }))).toBe(false)
    expect(cardPropsEqual(props(), props({ summary: { ...summary, checklist: { done: 2, total: 2 } } }))).toBe(false)
    expect(cardPropsEqual(props(), props({ summary: { ...summary, exitCriteria: criteria([['Reviewed', false], ['Paid', false]]) } }))).toBe(false)
    const half = criteria([['Reviewed', true], ['Paid', false]])
    expect(
      cardPropsEqual(
        props({ summary: { ...summary, exitCriteria: half } }),
        props({ summary: { ...summary, exitCriteria: criteria([['Reviewed', true], ['Paid', false]]) } }),
      ),
    ).toBe(true)
    // A criterion's words are drawn on the Full checklist, so editing one re-renders the card.
    expect(
      cardPropsEqual(
        props({ summary: { ...summary, exitCriteria: half } }),
        props({ summary: { ...summary, exitCriteria: criteria([['Reviewed twice', true], ['Paid', false]]) } }),
      ),
    ).toBe(false)
    expect(cardPropsEqual(props(), props({ summary: { ...summary, ageDays: undefined } }))).toBe(false)
    expect(cardPropsEqual(props(), props({ summary: { ...summary, unowned: true } }))).toBe(false)
    const stages = { total: 3, committed: 2, inProgress: 1, done: 0 }
    expect(cardPropsEqual(props({ summary: { ...summary, rollupStages: stages } }), props({ summary: { ...summary, rollupStages: stages } }))).toBe(true)
    expect(
      cardPropsEqual(
        props({ summary: { ...summary, rollupStages: stages } }),
        props({ summary: { ...summary, rollupStages: { ...stages, inProgress: 2, committed: 3 } } }),
      ),
    ).toBe(false)
    expect(cardPropsEqual(props(), props({ parent: { id: 'p', title: 'P', type } }))).toBe(false)
    // A tag's icon is drawn on the chip, so changing only it redraws the card.
    const tag = { id: 'tag-1', name: 'security', color: '#f43f5e' }
    expect(cardPropsEqual(props({ tags: [tag] }), props({ tags: [{ ...tag, icon: 'shield' }] }))).toBe(false)
    expect(cardPropsEqual(props({ tags: [{ ...tag, icon: 'shield' }] }), props({ tags: [{ ...tag, icon: 'shield' }] }))).toBe(true)
  })

  it('ignores the callbacks on purpose, and says why', () => {
    // They are rebuilt every render, and the ones that could go stale — the drag gesture and
    // where it lands — read the newest state through a ref (see `dragRef` in BoardCanvas), so a
    // card keeping the callback it was first given cannot act on an old board.
    expect(cardPropsEqual(props(), props({ onOpen: () => {}, onLift: () => {}, onContextMenu: () => {} }))).toBe(true)
  })
})

describe('card face — an initiative’s foot', () => {
  const users = [{ id: 'u-ada', name: 'Ada Park' }]
  const owned = (patch: Partial<Item> = {}) => item({ assignees: ['u-ada'], ...patch })
  const stages = { total: 4, committed: 1, inProgress: 1, done: 2 }
  const draw = (patch: Partial<CardProps> = {}) =>
    renderToStaticMarkup(
      createElement(Card, props({ wide: true, users, item: owned(), summary: { ...summary, checklist: undefined, rollupStages: stages, rollupPercent: 25 }, ...patch })),
    )
  /** What the band holds: the markup from its marker on. Empty when no band is drawn. */
  const band = (html: string) => (html.includes('data-card-footer') ? html.slice(html.indexOf('data-card-footer')) : '')
  /** The progress row: from the percentage's own title up to the bar that follows it. */
  const row = (html: string) => html.slice(html.indexOf('Share of the work below'), html.indexOf('data-stage-progress'))

  it('draws the foot band for people alone, below the progress reading', () => {
    const html = draw()
    expect(band(html)).toContain('title="Ada Park"')
    expect(row(html)).not.toContain('title="Ada Park"')
    // Once, not in two places.
    expect(html.match(/title="Ada Park"/g)).toHaveLength(1)
  })

  it('draws the band for a due date, a Done stamp or a link, and the people sit in it', () => {
    const faces = [
      draw({ item: owned({ dueDate: '2031-03-12' }) }),
      draw({ summary: { ...summary, checklist: undefined, rollupStages: { ...stages, done: 4, committed: 0, backlog: 0, inProgress: 0 }, rollupPercent: 100, done: true } }),
      draw({ item: owned({ externalUrl: 'https://tickets.example.com/42' }) }),
    ]
    for (const html of faces) {
      expect(band(html)).toContain('title="Ada Park"')
      expect(row(html)).not.toContain('title="Ada Park"')
      expect(html.match(/title="Ada Park"/g)).toHaveLength(1)
    }
    expect(band(faces[0])).toContain('data-due')
    expect(band(faces[1])).toContain('Everything below this is finished')
    expect(band(faces[2])).toContain('tickets.example.com')
  })

  it('draws the band for a date with nobody assigned, and nothing at all for neither', () => {
    expect(band(draw({ item: item({ dueDate: '2031-03-12' }) }))).toContain('data-due')
    const bare = draw({ item: item() })
    expect(bare).not.toContain('data-card-footer')
    expect(bare).toContain('25%')
  })

  it('puts a regular card’s tags in its meta row, and a wide initiative’s in its footer band', () => {
    const tag = { id: 'tag-1', name: 'security', color: '#f43f5e' }
    const standard = renderToStaticMarkup(
      createElement(Card, props({ tags: [tag], item: item(), summary: { ...summary, checklist: undefined, ageDays: undefined } })),
    )
    expect(standard).toContain('data-card-meta-row')
    expect(standard.indexOf('Tag: security')).toBeGreaterThan(standard.indexOf('data-card-meta-row'))
    expect(standard).not.toContain('data-card-footer')
    expect(standard.match(/Tag: security/g)).toHaveLength(1)

    const wide = draw({ tags: [tag], item: item(), summary: { ...summary, checklist: undefined } })
    expect(wide).toContain('data-card-footer')
    expect(wide.indexOf('Tag: security')).toBeGreaterThan(wide.indexOf('data-card-footer'))
    expect(wide.match(/Tag: security/g)).toHaveLength(1)
  })

  it('keeps the people of an initiative with nothing below it, in the foot band beneath the reading', () => {
    // No pips and no percentage: the foot still holds the people, below where the reading would sit.
    const html = draw({ summary: { ...summary, checklist: undefined } })
    expect(band(html)).toContain('title="Ada Park"')
    expect(row(html)).not.toContain('title="Ada Park"')
  })

  it('puts a regular card’s external link at the right of the footer, beside its people', () => {
    const html = renderToStaticMarkup(
      createElement(
        Card,
        props({
          users,
          item: owned({
            dueDate: '2031-03-12',
            externalLabel: 'TICKET-42',
            externalUrl: 'https://tickets.example.com/42',
          }),
        }),
      ),
    )
    const footer = band(html)
    expect(footer).toContain('data-card-footer-end')
    expect(footer.indexOf('data-due')).toBeLessThan(footer.indexOf('data-card-footer-end'))
    const end = footer.slice(footer.indexOf('data-card-footer-end'))
    expect(end).toContain('TICKET-42')
    expect(end).toContain('title="Ada Park"')

    const linkOnly = renderToStaticMarkup(
      createElement(
        Card,
        props({
          item: item({ externalLabel: 'TICKET-42', externalUrl: 'https://tickets.example.com/42' }),
        }),
      ),
    )
    expect(band(linkOnly)).toContain('data-card-footer-end')
    expect(band(linkOnly)).toContain('TICKET-42')
  })

  it('puts a wide initiative’s external link at the right of the footer, beside its people', () => {
    const html = draw({
      item: owned({ externalLabel: 'TICKET-42', externalUrl: 'https://tickets.example.com/42' }),
    })
    const footer = band(html)
    expect(footer.indexOf('TICKET-42')).toBeGreaterThan(footer.indexOf('data-card-footer-end'))
    expect(footer.indexOf('title="Ada Park"')).toBeGreaterThan(footer.indexOf('data-card-footer-end'))
  })

  it('keeps a regular card’s people alone in its footer band, with no empty meta row', () => {
    const html = renderToStaticMarkup(createElement(Card, props({ users, item: owned(), summary: { ...summary, checklist: undefined, ageDays: undefined } })))
    expect(html).not.toContain('data-card-meta-row')
    expect(band(html)).toContain('title="Ada Park"')
    expect(html.match(/title="Ada Park"/g)).toHaveLength(1)
  })

  it('keeps a regular Full card’s tags and progress in the meta row and its people in the footer', () => {
    const tag = { id: 'tag-1', name: 'security', color: '#f43f5e' }
    const html = renderToStaticMarkup(createElement(Card, props({ users, tags: [tag], item: owned() })))
    const meta = html.slice(html.indexOf('data-card-meta-row'), html.indexOf('data-card-footer'))
    expect(meta).toContain('Tag: security')
    expect(meta).toContain('Sub-tasks')
    expect(meta).not.toContain('title="Ada Park"')
    expect(html.slice(html.indexOf('data-card-footer'))).toContain('title="Ada Park"')
    expect(html.match(/title="Ada Park"/g)).toHaveLength(1)
  })
})

describe('card face — selection', () => {
  const draw = (patch: Partial<CardProps> = {}) =>
    renderToStaticMarkup(createElement(Card, props(patch)))

  it('puts a surface wash and one indigo frame on the selected card without adding a marker', () => {
    const selected = draw({ selected: true })
    expect(selected).toContain('data-card-selected-wash')
    expect(selected).toContain('border-indigo-600')
    expect(selected).toContain('outline-[3px]')
    expect(selected).toContain('outline-offset-[-3px]')
    expect(selected).not.toContain('data-card-selected-marker')
    // The wash adds tint only; the continuous frame is the card's own outline, so corners cannot
    // show a seam between two painted curves.
    expect(selected.slice(selected.indexOf('data-card-selected-wash'))).not.toContain('shadow-[inset')

    const plain = draw()
    expect(plain).not.toContain('data-card-selected-marker')
    expect(plain).not.toContain('data-card-selected-wash')
    expect(plain).not.toContain('border-indigo-600')
  })

  it('rounds the selection wash to the selected card’s own corners', () => {
    const wash = (html: string) => html.slice(html.indexOf('data-card-selected-wash'), html.indexOf('data-card-selected-wash') + 500)
    // Full card: 1px border inside rounded-lg → 7px. Wide initiative: rounded-xl → 11px.
    expect(wash(draw({ selected: true }))).toContain('rounded-[7px]')
    const wideStages = { total: 2, committed: 1, inProgress: 1, done: 0 }
    expect(wash(draw({ selected: true, wide: true, summary: { ...summary, rollupStages: wideStages, rollupPercent: 0 } }))).toContain('rounded-[11px]')
    expect(wash(draw({ selected: true, detail: 'summary', wide: true }))).toContain('rounded-[11px]')
    expect(wash(draw({ selected: true, detail: 'compact' }))).toContain('rounded-[5px]')
    expect(wash(draw({ selected: true, detail: 'mini' }))).toContain('rounded-[4px]')
  })
})

describe('card face — Summary foot', () => {
  const draw = (patch: Partial<CardProps> = {}) =>
    renderToStaticMarkup(createElement(Card, props({ detail: 'summary', ...patch })))

  it('marks only a wide initiative face, never a card Summary, as an initiative', () => {
    expect(draw()).not.toContain('data-card-initiative')
    expect(draw({ wide: true })).toContain('data-card-initiative')
  })

  it('draws no empty footer band under a card with nothing to put in it', () => {
    const bare = draw()
    expect(bare).toContain('data-summary-title-row')
    expect(bare).not.toContain('data-card-footer')
    expect(bare).not.toContain('border-t px-1.5 pb-2 pt-2')
  })

  it('draws the footer when a due date, people or exit criteria fill it', () => {
    expect(draw({ item: item({ dueDate: '2031-03-12' }) })).toContain('data-card-footer')
    expect(
      draw({
        item: item({ assignees: ['u-ada'] }),
        users: [{ id: 'u-ada', name: 'Ada Park' }],
      }),
    ).toContain('data-card-footer')
    expect(draw({ summary: { ...summary, exitCriteria: criteria([['Reviewed', false]]) } })).toContain('data-card-footer')
  })
})

describe('card face — horizontal inset', () => {
  const draw = (patch: Partial<CardProps> = {}) =>
    renderToStaticMarkup(createElement(Card, props(patch)))

  it('keeps 6px side padding on the header, body, Summary rows, footer and checklist', () => {
    const full = draw({
      detail: 'full',
      item: item({ dueDate: '2031-03-12', priority: 'high' }),
      summary: { ...summary, exitCriteria: criteria([['Reviewed', false]]) },
    })
    expect(full).toMatch(/data-card-type-strip[^>]*px-1\.5/)
    expect(full).toMatch(/data-card-body[^>]*px-1\.5/)
    expect(full).toMatch(/data-card-footer[^>]*px-1\.5/)
    expect(full).toMatch(/data-card-exit-criteria-list[^>]*px-1\.5/)
    expect(full).not.toContain('px-2')

    const summaryHtml = draw({ detail: 'summary', item: item({ dueDate: '2031-03-12' }) })
    expect(summaryHtml).toMatch(/data-summary-title-row[^>]*px-1\.5/)
    expect(summaryHtml).toMatch(/data-card-footer[^>]*px-1\.5/)
    expect(summaryHtml).not.toContain('px-2')

    const compact = draw({ detail: 'compact', type: { ...type, id: 't-none', name: 'None' } })
    expect(compact).toContain('pl-1.5')
    expect(compact).not.toContain('pl-2')
  })

  it('pads a Summary initiative title row and spaces its title below the label', () => {
    const summaryHtml = draw({ detail: 'summary', wide: true, item: item({ dueDate: '2031-03-12' }) })
    expect(summaryHtml).toMatch(/data-summary-title-row[^>]*pt-1(?!\.5)/)
    expect(summaryHtml).toMatch(/mt-1[^>]*>A card</)
    expect(summaryHtml).toMatch(/data-card-footer[^>]*py-1(?!\.5)/)
  })
})

describe('card face — blocked header', () => {
  const draw = (patch: Partial<CardProps> = {}) =>
    renderToStaticMarkup(createElement(Card, props({ detail: 'full', ...patch })))
  const openingTag = (html: string, marker: string) => {
    const at = html.indexOf(marker)
    return at === -1 ? '' : html.slice(at, html.indexOf('>', at) + 1)
  }

  it('overrides the whole card, cap, icon and label ink to the blocked rose palette', () => {
    const blocked = draw({
      type: { ...type, icon: 'book-open' },
      item: item({ blocked: true, blockedReason: 'Waiting', priority: 'high', dueDate: '2031-03-12' }),
    })
    expect(blocked).toContain('data-card-blocked')
    const root = openingTag(blocked, 'data-card-id="a"')
    expect(root).toContain('bg-rose-50')
    const strip = openingTag(blocked, 'data-card-type-strip')
    expect(strip).toContain('bg-rose-100')
    expect(strip).toContain('border-rose-200')
    expect(strip).not.toContain('background-color')
    const cap = openingTag(blocked, 'data-card-type-cap')
    expect(cap).toContain('bg-solid-rose-700')
    expect(cap).not.toContain('background-color')
    const footer = openingTag(blocked, 'data-card-footer')
    expect(footer).toContain('bg-rose-50')
    expect(footer).toContain('border-rose-200')
    // The type glyph and name stay, but its colours give way to the blocked rose.
    expect(blocked).toContain('User Story')
    expect(openingTag(blocked, 'data-type-icon')).toContain('text-rose-800')
    expect(blocked).toMatch(/class="[^"]*text-rose-800[^"]*">User Story</)
    expect(blocked).not.toContain('#0284c7')
    expect(blocked).not.toContain('#0c4a6e')
    expect(blocked).not.toContain('#0369a1')
    expect(blocked).not.toContain('#f0f9ff')
    // The priority square's border follows the overridden header tint.
    const priority = openingTag(blocked, 'data-card-priority')
    expect(priority).toContain('border-rose-200')
    expect(priority).not.toContain('border-color')

    const normal = draw({
      type: { ...type, icon: 'book-open' },
      item: item({ priority: 'high', dueDate: '2031-03-12' }),
    })
    const normalStrip = openingTag(normal, 'data-card-type-strip')
    expect(normalStrip).toContain('background-color')
    expect(normalStrip).toContain('#f0f9ff')
    expect(normalStrip).not.toContain('bg-rose-100')
    expect(openingTag(normal, 'data-card-id="a"')).not.toContain('bg-rose-50')
    expect(openingTag(normal, 'data-card-type-cap')).toContain('#0284c7')
    expect(normal).toContain('#0c4a6e')
    expect(normal).toContain('#0369a1')
  })

  it('carries the rose surface through Summary and the exit-criteria section', () => {
    const summaryHtml = draw({
      detail: 'summary',
      item: item({ blocked: true, blockedReason: 'Waiting', dueDate: '2031-03-12' }),
    })
    expect(openingTag(summaryHtml, 'data-card-id="a"')).toContain('bg-rose-50')
    expect(openingTag(summaryHtml, 'data-card-type-cap')).toContain('bg-solid-rose-700')
    expect(openingTag(summaryHtml, 'data-card-type-strip')).toContain('bg-rose-100')
    expect(summaryHtml).toContain('text-rose-800')
    expect(openingTag(summaryHtml, 'data-card-footer')).toContain('border-rose-200')

    const full = draw({
      item: item({ blocked: true }),
      summary: { ...summary, exitCriteria: criteria([['Reviewed', false]]) },
    })
    const checklist = openingTag(full, 'data-card-exit-criteria-list')
    expect(checklist).toContain('bg-rose-50')
    expect(checklist).toContain('border-rose-200')
  })
})

describe('card face — a bare priority on a type None card', () => {
  const none: IssueType = { id: 't-none', name: 'None', color: '#64748b' }
  const draw = (patch: Partial<CardProps> = {}) =>
    renderToStaticMarkup(
      createElement(Card, props({
        detail: 'full',
        type: none,
        item: item({ typeId: 't-none', priority: 'high' }),
        ...patch,
      })),
    )

  it('puts the lone priority in the title row and draws no empty header strip', () => {
    const html = draw()
    expect(html).not.toContain('data-card-header')
    expect(html).toContain('data-card-title-row')
    expect(html).toContain('data-card-priority')
    expect(html.indexOf('data-card-title-row')).toBeLessThan(html.indexOf('data-card-priority'))
  })

  it('keeps the header when another status mark is present', () => {
    const html = draw({ summary: { ...summary, unowned: true } })
    expect(html).toContain('data-card-header')
    expect(html).toContain('Unowned')
    expect(html).toContain('data-card-priority')
  })
})

describe('card face — Compact', () => {
  const draw = (patch: Partial<CardProps> = {}) => renderToStaticMarkup(createElement(Card, props(patch)))

  it('is one line: the title, the type colour and nothing the other levels list', () => {
    const html = draw({
      detail: 'compact',
    })
    expect(html).toContain('data-card-detail="compact"')
    expect(html).toContain('A card')
    expect(html).not.toContain('data-card-footer')
  })

  it('puts the type’s coloured icon beside the left accent edge, defaulting the Card glyph', () => {
    const plain = draw({ detail: 'compact' })
    expect(plain).toContain('data-card-type-accent')
    expect(plain).toContain('data-card-type-icon')
    expect(plain).toContain('lucide-square-check')

    const withIcon = draw({ detail: 'compact', type: { ...type, icon: 'book-open' } })
    expect(withIcon).toContain('data-card-type-accent')
    expect(withIcon).toContain('#f0f9ff')
    expect(withIcon).toContain('data-card-type-icon')
    expect(withIcon).toContain('lucide-book-open')
    expect(withIcon).toContain('#0369a1')
    expect(withIcon).not.toContain('data-card-type-strip')
  })

  it('keeps a long title in the accessible name and cuts it with the line', () => {
    const long = 'A very long title '.repeat(10).trim()
    const html = draw({ detail: 'compact', item: item({ title: long }) })
    expect(html).toContain(`aria-label="${long}`)
    expect(html).toContain('truncate')
  })

  it('folds the blocked mark into the left accent, giving it priority over the type', () => {
    const html = draw({
      detail: 'compact',
      type: { ...type, icon: 'book-open' },
      item: item({ blocked: true, blockedReason: 'Waiting' }),
      lateStart: '12 Mar',
    })
    expect(html).toContain('data-card-blocked-accent')
    expect(html).toContain('data-card-blocked-edge')
    expect(html).toContain('data-card-blocked-icon')
    expect(html).toContain('bg-rose-200')
    expect(html).toContain('border-rose-300')
    expect(html).toContain('bg-solid-rose-700')
    expect(html).toContain('text-rose-800')
    expect(html).toContain('Blocked: Waiting')
    expect(html).not.toContain('data-card-type-accent')
    expect(html).not.toContain('data-card-type-icon')
    expect(html).not.toContain('data-card-warning-summary')
    expect(html).not.toContain('>Blocked<')

    const initiative = draw({ detail: 'compact', wide: true, item: item({ blocked: true }) })
    expect(initiative).toContain('data-card-blocked-accent')
    expect(initiative).not.toContain('data-card-initiative-accent')
    expect(initiative).not.toContain('data-card-type-icon')
  })

  it('marks a warning on a card that is not blocked', () => {
    const html = draw({ detail: 'compact', lateStart: '12 Mar' })
    expect(html).toContain('data-card-warning-summary')
  })

  it('gives an initiative its category accent and rocket in Compact, or its Target accent when bare', () => {
    const category = { id: 'c-bet', name: 'Bet', color: '#0ea5e9', icon: 'rocket' }
    const html = draw({ detail: 'compact', wide: true, category })
    expect(html).toContain('data-card-initiative')
    expect(html).toContain('data-card-category-accent')
    expect(html).toContain('data-card-type-icon')
    expect(html).toContain('lucide-rocket')
    expect(html).toContain('Bet')
    expect(html).toContain('data-initiative-stack')
    expect(html).toContain('Initiative')

    const bare = draw({ detail: 'compact', wide: true })
    expect(bare).not.toContain('data-card-category-accent')
    expect(bare).not.toContain('data-card-category-edge')
    expect(bare).toContain('data-card-initiative-accent')
    expect(bare).toContain('data-initiative-icon')
    expect(bare).toContain('lucide-target')
    expect(bare).toContain('data-initiative-stack')
    expect(bare).toContain('Initiative')
  })

  it('redraws when the level changes', () => {
    expect(cardPropsEqual(props({ detail: 'summary' }), props({ detail: 'compact' }))).toBe(false)
  })
})


describe('card face — Mini status dot', () => {
  const draw = (patch: Partial<CardProps> = {}) =>
    renderToStaticMarkup(createElement(Card, props({ detail: 'mini', ...patch })))
  const markers = (html: string) => html.match(/data-card-marker=/g) ?? []

  it('draws one top-right dot: amber for a warning, rose for a blocker', () => {
    const warned = draw({ lateStart: '12 Mar' })
    expect(markers(warned)).toHaveLength(1)
    expect(warned).toContain('data-card-marker="warning"')
    expect(warned).toContain('bg-solid-amber-500')
    expect(warned).toContain('absolute -right-1 -top-1')
    expect(warned).not.toContain('-bottom-1')
    expect(warned).not.toContain('data-card-marker="blocked"')

    const blocked = draw({ item: item({ blocked: true }) })
    expect(markers(blocked)).toHaveLength(1)
    expect(blocked).toContain('data-card-marker="blocked"')
    expect(blocked).toContain('bg-solid-rose-600')
    expect(blocked).toContain('absolute -right-1 -top-1')
    expect(blocked).not.toContain('-bottom-1')

    expect(markers(draw({}))).toHaveLength(0)
  })

  it('supersedes the warning dot when a warned card is blocked', () => {
    const html = draw({ item: item({ blocked: true }), lateStart: '12 Mar' })
    expect(markers(html)).toHaveLength(1)
    expect(html).toContain('data-card-marker="blocked"')
    expect(html).toContain('bg-solid-rose-600')
    expect(html).not.toContain('data-card-marker="warning"')
    expect(html).not.toContain('bg-solid-amber-500')
    // Suppression is visual only: the accessible reading still names both reasons.
    expect(html).toContain('Blocked')
    expect(html).toContain('Its planned start (12 Mar) passed and it has not started')
  })
})

describe('card face — Summary progress', () => {
  const stages = { total: 2, committed: 0, inProgress: 1, done: 1 }
  const draw = (patch: Partial<CardProps> = {}) =>
    renderToStaticMarkup(
      createElement(Card, props({ detail: 'summary', wide: true, summary: { ...summary, checklist: undefined, rollupStages: stages, rollupPercent: 50 }, ...patch })),
    )

  it('draws an initiative’s bar and percentage without the items-below line', () => {
    const html = draw()
    expect(html).toContain('data-card-detail="summary"')
    expect(html).toContain('data-stage-progress')
    expect(html).toContain('data-stage-progress-discrete')
    expect(html.match(/data-stage-segment=/g)).toHaveLength(2)
    expect(html).toContain('50%')
    expect(html).not.toContain('items below')
    expect(html).not.toContain('item below')
    expect(html).toContain('data-summary-title-row')
    expect(html).toContain('data-summary-progress')
  })
})

describe('card face — exit criteria indicator', () => {
  const draw = (patch: Partial<CardProps> = {}) => renderToStaticMarkup(createElement(Card, props(patch)))
  const withCriteria = (progress?: Criteria) => ({
    ...summary,
    checklist: undefined,
    exitCriteria: progress,
  })

  it('draws the checklist on a Full card, and emerald once all are ticked', () => {
    const open = draw({ summary: withCriteria(criteria([['Reviewed', true], ['Paid', false]])) })
    expect(open).toContain('data-card-exit-criteria="open"')
    expect(open).toContain('data-card-exit-criteria-list')
    expect(open).toContain('data-exit-criteria="open"')
    expect(open).toContain('Exit criteria')
    expect(open).toContain('1/2')
    expect(open).toContain('Reviewed')
    expect(open).toContain('Paid')
    expect(open).toContain('aria-pressed="true"')
    expect(open).toContain('aria-pressed="false"')
    expect(open).toContain('data-criterion-done=""')
    expect(open).toContain('1 remaining before this card can move forward')
    // Read-only draw (no toggle callback): the checklist is visible but not offered as a control.
    expect(open).toContain('disabled=""')

    const done = draw({ summary: withCriteria(criteria([['Reviewed', true], ['Paid', true]])) })
    expect(done).toContain('data-card-exit-criteria="done"')
    expect(done).toContain('data-card-exit-criteria-list')
    expect(done).toContain('data-exit-criteria="done"')
    expect(done).toContain('2/2')
    expect(done).toContain('ready to move on')
  })

  it('names the applying lane on Full when criteria are inherited from a parent', () => {
    const nested: Criteria = {
      done: 1,
      total: 3,
      nested: true,
      items: [
        { id: 'kp', text: 'Stage gate', done: true, laneId: 'progress', laneName: 'In Progress' },
        { id: 'kd', text: 'Dev accepted', done: false, laneId: 'dev', laneName: 'Dev' },
        { id: 'kc', text: 'Column signed off', done: false, laneId: 'col-1', laneName: 'Column 1' },
      ],
    }
    const html = draw({ summary: withCriteria(nested) })
    expect(html).toContain('data-criterion-source="progress"')
    expect(html).toContain('data-criterion-source="dev"')
    expect(html).toContain('data-criterion-source="col-1"')
    expect(html).toContain('via In Progress')
    expect(html).toContain('via Dev')
    expect(html).toContain('via Column 1')
    expect(html).toContain('title="Applied by Dev"')
    // A single-cell gate does not repeat the column it already sits in.
    expect(draw({ summary: withCriteria(criteria([['Reviewed', false]])) })).not.toContain('data-criterion-source')
  })

  it('places the checklist below the card footer', () => {
    const html = draw({
      item: item({ dueDate: '2031-03-12' }),
      summary: withCriteria(criteria([['Reviewed', true], ['Paid', false]])),
    })
    expect(html).toContain('data-card-footer')
    expect(html.indexOf('data-card-footer')).toBeLessThan(html.indexOf('data-card-exit-criteria-list'))
    expect(html.indexOf('data-card-exit-criteria-list')).toBeGreaterThan(html.lastIndexOf('data-due'))
  })

  it('draws nothing when the cell lists no criteria', () => {
    const html = draw({ summary: withCriteria(undefined) })
    expect(html).not.toContain('data-card-exit-criteria')
    expect(html).not.toContain('data-exit-criteria')
    expect(html).not.toContain('data-card-exit-criteria-list')
    expect(html).not.toContain('Exit criteria')
  })

  it('keeps the chip at Summary, Compact and Mini instead of the Full checklist', () => {
    const progress = criteria([['Reviewed', true], ['Paid', false]])
    const summaryHtml = draw({ detail: 'summary', summary: withCriteria(progress) })
    expect(summaryHtml).toContain('data-card-detail="summary"')
    expect(summaryHtml).toContain('data-card-exit-criteria="open"')
    expect(summaryHtml).toContain('data-card-footer')
    expect(summaryHtml).toContain('data-exit-criteria="open"')
    expect(summaryHtml).toContain('Exit criteria')
    expect(summaryHtml).toContain('1/2')
    expect(summaryHtml).not.toContain('data-card-exit-criteria-list')
    expect(summaryHtml).not.toContain('Paid')

    const compact = draw({ detail: 'compact', summary: withCriteria(progress) })
    expect(compact).toContain('data-card-detail="compact"')
    expect(compact).toContain('data-card-exit-criteria="open"')
    expect(compact).not.toContain('data-exit-criteria')
    expect(compact).not.toContain('data-card-exit-criteria-list')
    // Compact hides the chip; the row's accessible reading keeps the counts and words.
    expect(compact).toContain('Exit criteria 1 of 2 ticked')

    const mini = draw({ detail: 'mini', summary: withCriteria(progress) })
    expect(mini).toContain('data-card-detail="mini"')
    expect(mini).toContain('data-card-exit-criteria="open"')
    expect(mini).not.toContain('data-card-marker="exit-criteria"')
    expect(mini).not.toContain('data-card-exit-criteria-list')
    expect(mini).toContain('Exit criteria 1 of 2 ticked')
  })
})

describe('card face — dependency links', () => {
  const links = {
    dependencies: [
      { id: 'dep-done', title: 'Design project intake', stage: 'done' as const, away: true },
      { id: 'dep-working', title: 'Identity contract', stage: 'inProgress' as const, away: false },
    ],
    dependents: [{ id: 'succ', title: 'Develop user story', stage: 'committed' as const, away: false }],
  }
  const draw = (patch: Partial<CardProps> = {}) =>
    renderToStaticMarkup(createElement(Card, props({ item: item({ dueDate: '2031-03-12' }), detail: 'full', ...patch })))

  it('lists both directions on a Full card with counts, stage pills and link rows', () => {
    const html = draw({ dependencyLinks: links, onOpenLink: () => {} })
    expect(html).toContain('data-card-links')
    expect(html).toContain('data-card-link-count="3"')
    expect(html).toContain('Links (3)')
    expect(html).toContain('data-card-link-group="dependencies"')
    expect(html).toContain('data-card-link-group="dependents"')
    expect(html).toContain('Depends on')
    expect(html).toContain('must finish first')
    expect(html).toContain('Waiting on this')
    expect(html).toContain('waiting on this card')
    expect(html).toContain('data-card-link-id="dep-done"')
    expect(html).toContain('data-card-link-id="dep-working"')
    expect(html).toContain('data-card-link-id="succ"')
    expect(html).toContain('data-card-link-stage="done"')
    expect(html).toContain('data-card-link-stage="inProgress"')
    expect(html).toContain('data-card-link-stage="committed"')
    expect(html).toContain('Design project intake')
    expect(html).toContain('Done')
    expect(html).toContain('In Progress')
    expect(html).toContain('Committed')
    expect(html).toContain('Open ')
    expect(html).toContain('on another board')
    expect(html).toContain('Design project intake')
    expect(html).toContain('Identity contract')
    expect(html).toContain('Develop user story')
    // The row's reading is the rich hover preview; no native title is left to draw a second tooltip.
    expect(html).not.toContain('title="Open ')
    // A row with a handler is a button that opens the linked item.
    expect(html.match(/data-card-link=""/g)).toHaveLength(3)
    expect(html.match(/disabled=""/g)).toBeNull()
  })

  it('keeps a link row as a disabled reference when the card cannot act or is locked', () => {
    const readOnly = draw({ dependencyLinks: links })
    expect(readOnly.match(/disabled=""/g)).toHaveLength(3)
    expect(draw({ dependencyLinks: links, onOpenLink: () => {}, locked: true }).match(/disabled=""/g)).toHaveLength(3)
    expect(draw({ dependencyLinks: links, onOpenLink: () => {}, filterDimmed: true }).match(/disabled=""/g)).toHaveLength(3)
  })

  it('sits below the footer and exit criteria, with 6px side padding', () => {
    const html = draw({
      dependencyLinks: links,
      summary: { ...summary, exitCriteria: criteria([['Reviewed', false]]) },
    })
    expect(html).toContain('data-card-footer')
    expect(html.indexOf('data-card-footer')).toBeLessThan(html.indexOf('data-card-exit-criteria-list'))
    expect(html.indexOf('data-card-exit-criteria-list')).toBeLessThan(html.indexOf('data-card-links'))
    expect(html).toMatch(/data-card-links[^>]*px-1\.5/)
  })

  it('is drawn only at Full and takes the blocked rose surface with the rest of the card', () => {
    for (const detail of ['summary', 'compact', 'mini'] as const) {
      expect(draw({ detail, dependencyLinks: links })).not.toContain('data-card-links')
    }
    expect(draw({ detail: 'full', dependencyLinks: links })).toContain('data-card-links')
    const blocked = draw({ dependencyLinks: links, item: item({ blocked: true, blockedReason: 'Waiting' }) })
    const section = blocked.slice(blocked.indexOf('data-card-links'))
    expect(section.slice(0, section.indexOf('>'))).toContain('bg-rose-50')
    expect(section.slice(0, section.indexOf('>'))).toContain('border-rose-200')
    expect(section).toContain('bg-rose-100')
  })

  it('draws nothing when the card has no links', () => {
    expect(draw({ dependencyLinks: { dependencies: [], dependents: [] } })).not.toContain('data-card-links')
    expect(draw()).not.toContain('data-card-links')
  })
})

describe('card face — initiative identity', () => {
  const stages = { total: 3, committed: 1, inProgress: 1, done: 1 }
  const draw = (patch: Partial<CardProps> = {}) =>
    renderToStaticMarkup(
      createElement(Card, props({ wide: true, item: item({ typeId: 't-initiative' }), type: { id: 't-initiative', name: 'Initiative', color: '#6366f1' }, summary: { ...summary, rollupStages: stages, rollupPercent: 33 }, ...patch })),
    )
  it('wears a bottom stack, an INITIATIVE label and a cards count at Full and Summary', () => {
    for (const detail of ['full', 'summary'] as const) {
      const html = draw(detail === 'summary' ? { detail } : {})
      expect(html, detail).toContain('data-card-initiative-label')
      expect(html, detail).toContain('Initiative')
      expect(html, detail).toContain('1/3 cards')
      expect(html, detail).toContain('data-card-initiative')
      expect(html, detail).not.toContain('border-l-4')
    }
    expect(draw()).toContain('data-initiative-stack')
    const summary = draw({ detail: 'summary' })
    expect(summary).toContain('data-initiative-stack')
    expect(summary).toContain('data-initiative-card')
    expect(summary).not.toContain('mb-1 shadow-[0_4px_0_-1px')
    expect(draw()).not.toContain('data-initiative-folder-edge')
  })

  it('hides the stack beneath a selected wide initiative at Full and Summary', () => {
    for (const detail of ['full', 'summary'] as const) {
      const selected = draw({ detail, selected: true })
      expect(selected, detail).toContain('data-card-selected-wash')
      expect(selected, detail).toContain('outline-[3px]')
      expect(selected, detail).not.toContain('data-initiative-stack')
      expect(draw({ detail }), detail).toContain('data-initiative-stack')
    }
  })

  it('shows a category band on an initiative when it has one', () => {
    const category = { id: 'c-bet', name: 'Bet', color: '#0ea5e9', icon: 'rocket' }
    const html = draw({ category })
    expect(html).toContain('data-card-header')
    expect(html).toContain('Category: Bet')
    expect(html).not.toContain('data-card-type-band')
  })

  it('lifts the wide stack with the card on hover, except when locked or inert', () => {
    for (const detail of ['full', 'summary'] as const) {
      const html = draw({ detail })
      expect(html, detail).toContain('group-hover:translate-y-0.5')
      expect(html, detail).toContain('group-hover:shadow-md')
      expect(html, detail).toContain('hover:border-slate-400')
      expect(html, detail).toContain('group-hover:border-indigo-300')
    }
    const locked = draw({ locked: true })
    expect(locked).not.toContain('group-hover:translate-y-0.5')
    expect(locked).not.toContain('hover:border-slate-400')
    const blocked = draw({ item: item({ blocked: true, blockedReason: 'Waiting' }) })
    expect(blocked).toContain('group-hover:border-rose-400')
    expect(blocked).toContain('hover:border-rose-500')
  })

  it('gives a Mini initiative its own stacked tile and Target glyph', () => {
    const html = draw({ detail: 'mini' })
    expect(html).toContain('data-card-initiative')
    expect(html).toContain('data-initiative-stack')
    expect(html).toContain('data-initiative-tile')
    expect(html).toContain('data-initiative-glyph')
    expect(html).toContain('lucide-target')
    const blocked = draw({ detail: 'mini', item: item({ blocked: true, blockedReason: 'Waiting' }) })
    expect(blocked).toContain('data-initiative-stack')
    expect(blocked).toContain('bg-rose-200')
  })
})

describe('card face — state-change motion', () => {
  const draw = (patch: Partial<CardProps> = {}) => renderToStaticMarkup(createElement(Card, props(patch)))

  it('gives only an arriving card the settle entrance', () => {
    const still = draw()
    const arriving = draw({ arriving: true })
    expect(still).not.toContain('motion-settle')
    expect(arriving).toContain('motion-settle')
    // The entrance is an animation, never a root transition; detail switches stay cheap.
    expect(arriving.slice(0, arriving.indexOf('>') + 1)).not.toMatch(/\btransition\b/)
  })

  it('draws the check mark and settles the stamp only when it is fresh', () => {
    const still = renderToStaticMarkup(createElement(DoneStamp))
    const fresh = renderToStaticMarkup(createElement(DoneStamp, { fresh: true }))
    expect(still).toContain('data-done-stamp')
    expect(still).not.toContain('motion-stamp')
    expect(fresh).toContain('motion-stamp')
    expect(fresh).toContain('motion-stamp-check')
    expect(fresh).toContain('pathLength="1"')
  })
})

describe('card face — detail switches stay cheap', () => {
  const draw = (detail: 'mini' | 'compact' | 'summary' | 'full') =>
    renderToStaticMarkup(createElement(Card, props({ detail })))

  it('carries no CSS transition on the card root at any detail level', () => {
    // Tailwind's `transition` lists display and content-visibility among its properties. On a
    // board of hundreds of cards, switching detail with it on every root made the browser
    // re-enter transition/style work for every card; hover styling needs no root transition.
    for (const detail of ['mini', 'compact', 'summary', 'full'] as const) {
      const html = draw(detail)
      const root = html.slice(0, html.indexOf('>') + 1)
      expect(root, detail).toContain(`data-card-detail="${detail}"`)
      expect(root, detail).not.toMatch(/\btransition\b/)
    }
  })
})
