import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parseItem } from '../../server/workspace/validate.ts'
import { archiveOutcome } from '../../src/domain/derive.ts'
import { NONE_TYPE_ID, initiativeTypeId } from '../../src/domain/board.ts'
import type { Item } from '../../src/domain/types.ts'
import { convertCards } from './cards.ts'
import { readExport } from './read.ts'
import { editorRoundTrip } from './roundtrip.ts'
import { newReport } from './report.ts'
import { convertStructure } from './structure.ts'
import type { KzCard, KzComment, KzExport } from './types.ts'

const FIXTURE = fileURLToPath(new URL('./fixture/', import.meta.url))
const at = (iso: string) => Date.parse(iso)

/** The fixture, converted; `change` may alter the export first (cards are replaced, not edited in place). */
function convert(change?: (exp: KzExport) => void) {
  const exp = readExport(FIXTURE)
  change?.(exp)
  const report = newReport()
  const structure = convertStructure(exp, [20], report)
  const result = convertCards(exp, structure, report)
  return { exp, structure, report, ...result }
}

/** Replaces one card of the export by a changed copy. */
function edit(exp: KzExport, id: number, changes: Partial<KzCard>) {
  exp.cards = exp.cards.map((c) => (c.id === id ? { ...c, ...changes } : c))
}

const item = (items: Item[], id: number): Item => {
  const found = items.find((i) => i.id === `kz-card-${id}`)
  if (!found) throw new Error(`no item for card ${id}`)
  return found
}

describe('convertCards', () => {
  it('converts every card, whatever its state', () => {
    const { items, placements, report, exp } = convert()
    expect(exp.cards).toHaveLength(16)
    expect(items).toHaveLength(16)
    expect(placements).toHaveLength(16)
    expect(items.map((i) => i.id)).toEqual(exp.cards.map((c) => `kz-card-${c.id}`))
    expect(placements.map((p) => [p.id, p.itemId])).toEqual(exp.cards.map((c) => [`kz-pl-${c.id}`, `kz-card-${c.id}`]))
    expect(report.counts.karten_ausserhalb).toBeUndefined()
  })

  it('is deterministic', () => {
    const { structure: _a, report: _b, exp: _c, ...first } = convert()
    const { structure: _d, report: _e, exp: _f, ...second } = convert()
    expect(second).toEqual(first)
  })

  it('maps the plain fields', () => {
    const { items } = convert()
    const expected: Item = {
      id: 'kz-card-102',
      title: 'Book the hall',
      description: 'Ask for the big hall.',
      typeId: NONE_TYPE_ID,
      createdById: 'kz-user-1',
      assignees: ['kz-user-2'],
      color: 'e67e22',
      priority: 'high',
      rev: 1,
      blocked: true,
      blockedReason: 'Waiting for the town office',
      createdAt: at('2026-01-04T09:42:00Z'),
      checklist: [
        { id: 'kz-sub-11', text: 'Call the office', done: true, assigneeId: 'kz-user-2', dueDate: '2026-02-20', doneAt: at('2026-01-13T08:11:00Z') },
        { id: 'kz-sub-12', text: 'Pay the deposit', done: false, assigneeId: 'kz-user-1', dueDate: '2026-03-01' },
        { id: 'kz-sub-13', text: 'Collect the key', done: false },
      ],
      log: [
        { id: 'kz-log-102-1', at: at('2026-01-04T09:42:00Z'), kind: 'created', by: 'kz-user-1' },
        { id: 'kz-log-102-2', at: at('2026-01-05T09:42:00Z'), kind: 'moved', note: 'into Not started', boardId: 'kz-board-20', toStage: 'notStarted' },
        { id: 'kz-log-102-3', at: at('2026-01-07T09:42:00Z'), kind: 'moved', note: 'into In progress', boardId: 'kz-board-20', toStage: 'inProgress' },
        { id: 'kz-log-102-4', at: at('2026-01-11T08:01:00Z'), kind: 'noted', note: 'Office replies on Monday.', by: 'kz-user-2' },
      ],
    }
    expect(item(items, 102)).toEqual(expected)
  })

  it('maps type, owners, tags, stickers, dates and priority of a card with every field', () => {
    const { items } = convert()
    expect(item(items, 101)).toMatchObject({
      typeId: 'kz-type-1',
      assignees: ['kz-user-1', 'kz-user-2', 'kz-user-3'],
      tagIds: ['kz-tag-20-1'],
      priority: 'urgent',
      dueDate: '2026-03-15',
      rev: 1,
    })
    expect(item(items, 103)).toMatchObject({ typeId: NONE_TYPE_ID, tagIds: ['kz-tag-20-1', 'kz-tag-20-2', 'kz-sticker-20-1', 'kz-sticker-20-2'] })
    expect(item(items, 103).assignees).toBeUndefined()
    expect(item(items, 104)).toMatchObject({ priority: 'low' })
    expect(item(items, 109)).toMatchObject({ targetStartDate: '2026-03-01', targetEndDate: '2026-05-31' })
    expect(item(items, 106).typeId).toBe('kz-type-2')
  })

  it('leaves the default colour and the default priority out', () => {
    const { items } = convert()
    const bare = item(items, 112)
    expect(bare.color).toBeUndefined()
    expect(bare.priority).toBeUndefined()
    expect(bare.blocked).toBeUndefined()
    expect(bare.blockedReason).toBeUndefined()
    expect(item(items, 101).color).toBeUndefined()
    // Every priority of the export, 1 to 4.
    const priorities = [1, 2, 3, 4].map((priority) => {
      const { items: converted } = convert((exp) => edit(exp, 112, { priority }))
      return item(converted, 112).priority
    })
    expect(priorities).toEqual(['urgent', 'high', undefined, 'low'])
  })

  it('turns the description into Markdown, with table cells and check boxes', () => {
    const { items } = convert()
    expect(item(items, 103).description).toBe(
      [
        '## Flyer checklist',
        '',
        '- Pick the paper',
        '- Proof the text',
        '',
        'Template: [flyer template](https://example.invalid/flyer)',
        '',
        'Size | Copies',
        '',
        'A5 | 200',
        '',
        '- [x] Text approved',
        '- [ ] Paper ordered',
      ].join('\n'),
    )
    expect(item(items, 108).description).toBeUndefined()
  })

  it('writes descriptions the editor leaves as they are', () => {
    const { items, report } = convert()
    const described = items.filter((i) => i.description !== undefined)
    expect(described.length).toBeGreaterThanOrEqual(7)
    for (const one of described) expect(editorRoundTrip(one.description!), one.id).toBe(one.description)
    expect(report.warnings.filter((w) => w.code === 'beschreibung_nicht_stabil')).toEqual([])
    // A line break in a paragraph and literal stars, the two things the real run showed.
    expect(item(items, 105).description).toBe('**Note:**\n\nSend them by Friday.')
    expect(item(items, 111).description).toBe('Weights (10 \u2217 3 \u2217 2) and a \u2217 b are final.')
    expect(report.counts.sterne_ersetzt).toBe(1)
  })

  it('keeps the content of image links, refused addresses, list items and literal links', () => {
    const { items, report } = convert()
    expect(item(items, 110).description).toBe('Follow us: [Examplenet](https://social.invalid/seite?v=1&utm_source=mail)')
    expect(item(items, 301).description).toBe('See Document (x-webdoc://ABC-123) and [Page](https://www.example.invalid/page)')
    expect(item(items, 202).description).toBe('1. **Title one** Explanation one.\n2. **Title two** Explanation two.')
    expect(item(items, 203).description).toBe(
      'see [Page](https://b.invalid/)[](https://b.invalid) and more\n\n1.\u2060 **First**:\n\n- point a\n\n2.\u2060 **Second**:\n\n- point b\n\n- [ ] Block A or Block B\n- [ ] sub item\n\nand afterword',
    )
    expect(report.counts.link_als_text).toBe(1)
    expect(report.counts.marker_geschuetzt).toBe(1)
    expect(report.warnings.filter((w) => w.code === 'beschreibung_nicht_stabil')).toEqual([])
    // Counted once per card, however many links.
    const more = convert((exp) => {
      edit(exp, 112, { description: '<p><a href="x-a://1">a</a> <a href="/b">b</a></p>' })
      edit(exp, 104, { description: '<p>[a](ftp://x.invalid/) [b](ftp://y.invalid/)</p>' })
    })
    expect(more.report.counts.link_als_text).toBe(2)
    expect(more.report.counts.marker_geschuetzt).toBe(2)
  })

  it('counts a list number only for a start that is a number other than 1', () => {
    const count = (html: string) => convert((exp) => edit(exp, 112, { description: html })).report.counts.listennummer_entfaellt
    expect(count('<ol start="1"><li>a</li></ol>')).toBeUndefined()
    expect(count('<ol start=""><li>a</li></ol>')).toBeUndefined()
    expect(count('<ol start="x"><li>a</li></ol>')).toBeUndefined()
    expect(count('<ol><li>a</li></ol>')).toBeUndefined()
    expect(count('<ol start="0"><li>a</li></ol>')).toBe(1)
    expect(count('<ol start="3"><li>a</li></ol>')).toBe(1)
  })

  it('counts the cards that had a literal star replaced, once each', () => {
    const { items, report } = convert((exp) => edit(exp, 112, { description: '<p>a * b</p><p>c * d</p>' }))
    expect(item(items, 112).description).toBe('a \u2217 b\n\nc \u2217 d')
    expect(report.counts.sterne_ersetzt).toBe(2)
  })

  it('counts the cards whose description lost a list number or got a protecting character', () => {
    const base = convert()
    expect(base.report.counts.marker_geschuetzt).toBe(1) // card 203: numbered list with sublists
    expect(base.report.counts.listennummer_entfaellt).toBeUndefined()
    const { items, report } = convert((exp) => {
      edit(exp, 112, { description: '<p>1. y</p><p>- z</p><ol start="3"><li>a</li></ol>' })
      edit(exp, 104, { description: '<ol start="1"><li>a</li></ol><ol start="4"><li>b</li></ol><ol start="5"><li>c</li></ol>' })
    })
    expect(item(items, 112).description).toBe('1.\u2060 y\n\n-\u2060 z\n\n1. a')
    expect(report.counts.marker_geschuetzt).toBe(2)
    expect(report.counts.listennummer_entfaellt).toBe(2)
    expect(report.warnings.filter((w) => w.code === 'beschreibung_nicht_stabil')).toEqual([])
  })

  /** The card ids the report names for a code, in order. */
  const refs = (report: { warnings: { code: string; ref: string }[] }, code: string) => report.warnings.filter((w) => w.code === code).map((w) => w.ref)

  it('names the cards behind every counter of a changed description, and keeps the counter a number', () => {
    const base = convert()
    expect(refs(base.report, 'sterne_ersetzt')).toEqual(['111'])
    expect(refs(base.report, 'link_als_text')).toEqual(['301'])
    expect(refs(base.report, 'marker_geschuetzt')).toEqual(['203'])
    expect(base.report.counts).toMatchObject({ sterne_ersetzt: 1, link_als_text: 1, marker_geschuetzt: 1 })
    const { report } = convert((exp) => {
      edit(exp, 112, { description: '<p>1. y * z</p><ol start="3"><li>a</li></ol><p><a href="x-a://1">a</a> <a href="/b">b</a></p>' })
      edit(exp, 104, { description: '<ol start="4"><li>b</li></ol>' })
    })
    expect(refs(report, 'listennummer_entfaellt')).toEqual(['104', '112'])
    expect(refs(report, 'sterne_ersetzt')).toEqual(['111', '112'])
    expect(refs(report, 'link_als_text')).toEqual(['112', '301'])
    expect(refs(report, 'marker_geschuetzt')).toEqual(['112', '203'])
    expect(report.counts).toMatchObject({ listennummer_entfaellt: 2, sterne_ersetzt: 2, link_als_text: 2, marker_geschuetzt: 2 })
  })

  it('counts an image of a description that is not written as [Bild: name], with the card id', () => {
    // Card 110: a link that holds only a remote image.
    expect(refs(convert().report, 'bild_entfaellt')).toEqual(['110'])
    const { report, items } = convert((exp) => {
      edit(exp, 112, { description: '<p>Hi <img src="data:image/png;base64,AAAA"><img src="https://cdn.invalid/x.png"></p>' })
      edit(exp, 104, { description: '<p>Plan <img src="/inlineImages/a/plan.png"></p>' })
    })
    expect(item(items, 112).description).toBe('Hi')
    expect(item(items, 104).description).toBe('Plan [Bild: plan.png]')
    expect(refs(report, 'bild_entfaellt')).toEqual(['110', '112'])
    expect(report.counts.bild_entfaellt).toBe(2)
  })

  it('keeps addresses, images, angle brackets and to-do states in the plain-text fields, and counts the images it cannot name once per card', () => {
    const comment = (id: number, text: string): KzComment => ({ id, type: 'regular', text, authorUserId: 1, createdAt: '2026-01-10T09:00:00Z', lastModified: '' })
    const { items, report } = convert((exp) => {
      edit(exp, 102, {
        blockComment: '<p>Warten auf <a href="https://example.invalid/doc?id=7">hier</a></p>',
        subtasks: exp.cards.find((c) => c.id === 102)!.subtasks.map((t, i) => (i === 0 ? { ...t, description: '<p>Preis < 5 und > 3 <img src="data:image/png;base64,AAAA"></p>' } : t)),
      })
      edit(exp, 301, { discardComment: '<p>Foto: <img src="/inlineImages/abc/photo.png"></p>' })
      exp.comments.set(104, [
        comment(1, '<ul class="todo-list"><li><label><input type="checkbox" checked="checked"><span>Done</span></label></li></ul>'),
        comment(2, '<p><img src="/"> <a href="mailto:anna@example.invalid">Anna</a></p>'),
        comment(3, '<p>again <img src="data:image/gif;base64,AAAA"></p>'),
      ])
    })
    expect(item(items, 102).blockedReason).toBe('Warten auf hier (https://example.invalid/doc?id=7)')
    expect(item(items, 102).checklist![0]!.text).toBe('Preis < 5 und > 3')
    expect(item(items, 301).log!.at(-1)).toMatchObject({ kind: 'discarded', note: 'Foto: [Bild: photo.png]' })
    expect(item(items, 104).log!.filter((e) => e.kind === 'noted').map((e) => e.note)).toEqual(['[x] Done', 'Anna (anna@example.invalid)', 'again'])
    expect(refs(report, 'bild_entfaellt')).toEqual(['102', '104', '110'])
    expect(report.counts.bild_entfaellt).toBe(3)
  })

  it('applies the length limit to the text with its addresses', () => {
    const address = `https://example.invalid/${'p'.repeat(40)}`
    const { items, report } = convert((exp) => edit(exp, 102, { blockComment: `<p>${'y'.repeat(1_980)} <a href="${address}">doc</a></p>` }))
    expect(item(items, 102).blockedReason).toHaveLength(2_000)
    expect(report.warnings).toContainEqual({ code: 'text_gekuerzt', ref: '102', detail: String(1_980 + ' doc ('.length + address.length + 1) })
  })

  it('names the live cards that sit in Done with a time they were finished, whatever the date', () => {
    const { report, items } = convert()
    // 108 sits in Done with an end time; 101 sits in Done without one; 201 is archived.
    expect(item(items, 108).resolvedAt).toBe(at('2026-01-17T09:48:00Z'))
    expect(item(items, 108).archived).toBeUndefined()
    expect(refs(report, 'fertig_laufend')).toEqual(['108'])
    expect(report.counts.fertig_laufend).toBe(1)
    const more = convert((exp) => {
      edit(exp, 101, { times: { ...exp.cards.find((c) => c.id === 101)!.times, lastEndTime: '2020-01-01T00:00:00Z' } })
      edit(exp, 102, { times: { ...exp.cards.find((c) => c.id === 102)!.times, lastEndTime: '2026-01-17T09:42:00Z' } }) // not in Done
    })
    expect(refs(more.report, 'fertig_laufend')).toEqual(['101', '108'])
  })

  it('warns, with the card id only, about a description the editor would rewrite', () => {
    // Three backticks inside a line: the Toolkit's renderer reads them as a code fence of its own.
    const { items, report } = convert((exp) => edit(exp, 112, { description: '<p>see ```odd``` here</p>' }))
    expect(item(items, 112).description).toContain('```odd```')
    expect(report.warnings.filter((w) => w.code === 'beschreibung_nicht_stabil')).toEqual([{ code: 'beschreibung_nicht_stabil', ref: '112' }])
  })

  it('names a card without a title', () => {
    const { items } = convert((exp) => edit(exp, 112, { title: '   ' }))
    expect(item(items, 112).title).toBe('(ohne Titel)')
  })

  it('carries subtasks with owner, due date and completion time, in the order of position', () => {
    const { items } = convert((exp) => {
      const subtasks = exp.cards.find((c) => c.id === 102)!.subtasks
      edit(exp, 102, { subtasks: [subtasks[2]!, { ...subtasks[0]!, description: '<p>Call&nbsp;the <strong>office</strong></p>' }, subtasks[1]!].map((t, i) => ({ ...t, position: [3, 1, 2][i]! })) })
    })
    const list = item(items, 102).checklist!
    expect(list.map((e) => e.id)).toEqual(['kz-sub-11', 'kz-sub-12', 'kz-sub-13'])
    expect(list[0]).toEqual({ id: 'kz-sub-11', text: 'Call the office', done: true, assigneeId: 'kz-user-2', dueDate: '2026-02-20', doneAt: at('2026-01-13T08:11:00Z') })
    expect(list[1]).toEqual({ id: 'kz-sub-12', text: 'Pay the deposit', done: false, assigneeId: 'kz-user-1', dueDate: '2026-03-01' })
    expect(list[2]).toEqual({ id: 'kz-sub-13', text: 'Collect the key', done: false })
  })

  it('shortens a subtask text to the limit and keeps at most 200 points', () => {
    const { items, report } = convert((exp) => {
      const task = exp.cards.find((c) => c.id === 102)!.subtasks[0]!
      edit(exp, 102, { subtasks: Array.from({ length: 201 }, (_, i) => ({ ...task, id: 1000 + i, position: i, description: 'x'.repeat(2_500) })) })
    })
    expect(item(items, 102).checklist).toHaveLength(200)
    expect(item(items, 102).checklist![0]!.text).toHaveLength(2_000)
    expect(report.warnings).toContainEqual({ code: 'checkliste_gekuerzt', ref: '102', detail: '201' })
    expect(report.warnings).toContainEqual({ code: 'text_gekuerzt', ref: '102', detail: '2500' })
  })

  it('carries ticked criteria under the id of the card’s own lane', () => {
    const { items } = convert()
    expect(item(items, 101).criteriaChecks).toEqual([{ criterionId: 'kz-crit-1-11', at: at('2026-01-16T08:01:00Z'), note: 'Photographer booked' }])
    // Card 108 sits in the second lane: same column, other lane, other criterion ids.
    expect(item(items, 108).criteriaChecks).toEqual([
      { criterionId: 'kz-crit-2-12', at: at('2026-01-16T08:02:00Z') },
      { criterionId: 'kz-crit-3-12', at: at('2026-01-16T08:03:00Z'), note: 'Done by Carla' },
    ])
    expect(item(items, 112).criteriaChecks).toBeUndefined()
  })

  it('writes created, moved and noted entries in time order', () => {
    const { items } = convert()
    expect(item(items, 106).log).toEqual([
      { id: 'kz-log-106-1', at: at('2026-01-04T09:46:00Z'), kind: 'created', by: 'kz-user-1' },
      { id: 'kz-log-106-2', at: at('2026-01-05T09:46:00Z'), kind: 'moved', note: 'into Not started', boardId: 'kz-board-20', toStage: 'notStarted' },
      { id: 'kz-log-106-3', at: at('2026-01-07T09:46:00Z'), kind: 'moved', note: 'into In progress', boardId: 'kz-board-20', toStage: 'inProgress' },
      // The comment file wins over `last_comment`: both comments, not only the last.
      { id: 'kz-log-106-4', at: at('2026-01-12T08:02:00Z'), kind: 'noted', note: 'Visitors liked the music.', by: 'kz-user-1' },
      { id: 'kz-log-106-5', at: at('2026-01-13T08:03:00Z'), kind: 'noted', note: 'Too few chairs, though.', by: 'kz-user-2' },
    ])
    for (const one of items) {
      const log = one.log ?? []
      expect(log.map((e) => e.at), one.id).toEqual(log.map((e) => e.at).sort((a, b) => a - b))
      expect(log.map((e) => e.id), one.id).toEqual(log.map((_, i) => `kz-log-${one.id.slice(8)}-${i + 1}`))
      expect(log.filter((e) => e.kind === 'created'), one.id).toHaveLength(1)
      const stages = log.filter((e) => e.kind === 'moved').map((e) => e.toStage)
      expect(new Set(stages).size, one.id).toBe(stages.length)
    }
  })

  it('takes last_comment when there is no comment file', () => {
    const { items } = convert()
    expect(item(items, 102).log!.filter((e) => e.kind === 'noted')).toHaveLength(1)
    expect(item(items, 201).log!.filter((e) => e.kind === 'noted').map((e) => e.note)).toEqual(['Closing note.'])
    expect(item(items, 112).log!.filter((e) => e.kind === 'noted')).toEqual([])
  })

  it('keeps the later of equal times and skips a missing one', () => {
    const { items } = convert((exp) => {
      const times = exp.cards.find((c) => c.id === 112)!.times
      edit(exp, 112, { times: { ...times, firstRequestTime: times.createdAt, firstStartTime: null } })
    })
    expect(item(items, 112).log!.map((e) => e.kind)).toEqual(['created', 'moved'])
    // Request and start at the same moment (Backlog straight to In Progress): the later stage is kept.
    const same = convert((exp) => {
      const times = exp.cards.find((c) => c.id === 112)!.times
      edit(exp, 112, { times: { ...times, firstStartTime: times.firstRequestTime } })
    })
    expect(item(same.items, 112).log!.map((e) => e.toStage ?? e.kind)).toEqual(['created', 'inProgress'])
    // Start and end at the same moment: done is kept.
    const ended = convert((exp) => {
      const times = exp.cards.find((c) => c.id === 201)!.times
      edit(exp, 201, { times: { ...times, lastEndTime: times.firstStartTime } })
    })
    expect(item(ended.items, 201).log!.map((e) => e.toStage ?? e.kind)).toEqual(['created', 'notStarted', 'done', 'noted', 'archived'])
  })

  it('keeps the stage a card was created in', () => {
    const stages = (id: number, change: (t: KzCard['times']) => KzCard['times']) => {
      const { items } = convert((exp) => edit(exp, id, { times: change(exp.cards.find((c) => c.id === id)!.times) }))
      const log = item(items, id).log!
      expect(parseItem(item(items, id))).toEqual(item(items, id))
      expect(log.map((e) => e.id)).toEqual(log.map((_, i) => `kz-log-${id}-${i + 1}`))
      expect(log.map((e) => e.at)).toEqual(log.map((e) => e.at).sort((a, b) => a - b))
      return log.map((e) => e.toStage ?? e.kind)
    }
    expect(stages(112, (t) => ({ ...t, firstRequestTime: null, firstStartTime: t.createdAt }))).toEqual(['created', 'inProgress'])
    expect(stages(112, (t) => ({ ...t, firstRequestTime: t.createdAt }))).toEqual(['created', 'notStarted', 'inProgress'])
    expect(stages(112, (t) => ({ ...t, firstRequestTime: t.createdAt, firstStartTime: t.createdAt }))).toEqual(['created', 'inProgress'])
    expect(stages(201, (t) => ({ ...t, firstRequestTime: t.createdAt, firstStartTime: t.createdAt, lastEndTime: t.createdAt }))).toEqual(['created', 'done', 'noted', 'archived'])
  })

  it('moves a card to done at its last end time only when it is in section 4 or 5, or archived', () => {
    const end = '2026-01-20T09:41:00Z'
    const done = convert((exp) => edit(exp, 101, { times: { ...exp.cards.find((c) => c.id === 101)!.times, lastEndTime: end } }))
    expect(item(done.items, 101).log!.at(-1)).toMatchObject({ kind: 'moved', toStage: 'done', at: at(end) })
    expect(item(done.items, 101).resolvedAt).toBe(at(end))
    // Card 102 is in section 3: an end time does not make it done.
    const working = convert((exp) => edit(exp, 102, { times: { ...exp.cards.find((c) => c.id === 102)!.times, lastEndTime: end } }))
    expect(item(working.items, 102).log!.some((e) => e.toStage === 'done')).toBe(false)
    expect(item(working.items, 102).resolvedAt).toBeUndefined()
    // An archived card was done; a discarded one was not.
    const { items } = convert()
    expect(item(items, 201).log!.some((e) => e.toStage === 'done')).toBe(true)
    expect(item(items, 301).log!.some((e) => e.toStage === 'done')).toBe(false)
  })

  it('marks an archived card archived and a discarded one discarded', () => {
    const { items, placements, structure } = convert()
    const archived = item(items, 201)
    expect(archived).toMatchObject({ archived: true, archivedAt: at('2026-02-02T11:21:00Z'), resolvedAt: at('2026-01-09T11:21:00Z') })
    expect(archived.discarded).toBe(false)
    expect(parseItem(archived)).toEqual(archived)
    // Card 201 sits in a column that is not Done: the explicit flag is what makes it completed.
    const graph = { items, edges: [], links: [], placements, lanes: structure.lanes }
    expect(archiveOutcome(archived, graph)).toBe('completed')
    const { discarded: _flag, ...unflagged } = archived
    expect(archiveOutcome(unflagged, graph)).toBe('discarded')
    expect(archiveOutcome(item(items, 301), graph)).toBe('discarded')
    expect(archived.log!.at(-1)).toEqual({ id: 'kz-log-201-6', at: at('2026-02-02T11:21:00Z'), kind: 'archived' })

    const discarded = item(items, 301)
    expect(discarded).toMatchObject({ archived: true, discarded: true, archivedAt: at('2026-02-02T13:01:00Z') })
    expect(discarded.resolvedAt).toBeUndefined()
    expect(discarded.log!.at(-1)).toEqual({ id: 'kz-log-301-4', at: at('2026-02-02T13:01:00Z'), kind: 'discarded' })

    const live = item(items, 112)
    expect(live.archived).toBeUndefined()
    expect(live.archivedAt).toBeUndefined()
    expect(live.discarded).toBeUndefined()
  })

  it('puts the discard comment into the entry', () => {
    const { items } = convert((exp) => edit(exp, 301, { discardComment: '<p>Booked twice</p>' }))
    expect(item(items, 301).log!.at(-1)).toMatchObject({ kind: 'discarded', note: 'Booked twice' })
  })

  it('places every card, with the time it entered its cell and a rank', () => {
    const { placements, structure, exp } = convert()
    const cells = new Set(structure.lanes.map((l) => l.id))
    for (const placement of placements) {
      const card = exp.cards.find((c) => `kz-pl-${c.id}` === placement.id)!
      expect(cells.has(placement.laneId), placement.id).toBe(true)
      expect(placement.boardId).toBe('kz-board-20')
      expect(placement.laneEnteredAt, placement.id).toBe(Date.parse(card.times.inCurrentPositionSince))
      expect(Number.isInteger(placement.rank), placement.id).toBe(true)
    }
    const byCell = new Map<string, number[]>()
    for (const p of placements) byCell.set(p.laneId, [...(byCell.get(p.laneId) ?? []), p.rank!].sort((a, b) => a - b))
    for (const [cell, ranks] of byCell) expect(ranks, cell).toEqual(ranks.map((_, i) => i))
    expect(placements.find((p) => p.id === 'kz-pl-101')).toMatchObject({ laneId: 'kz-col-1006-11', rank: 0 })
  })

  it('ranks the cards of a cell by position, live cards before archived ones', () => {
    const { placements } = convert((exp) => {
      // 104 and 112 share the Backlog column of lane 11 once 104 moves there; positions 4 and 3 order them.
      edit(exp, 104, { laneId: 11, columnId: 1001, position: 1 })
      edit(exp, 112, { position: 7 })
    })
    const backlog = placements.filter((p) => p.laneId === 'kz-stage-1-11-backlog').sort((a, b) => a.rank! - b.rank!)
    expect(backlog.map((p) => p.itemId)).toEqual(['kz-card-104', 'kz-card-112', 'kz-card-202'])
  })

  it('places a card whose lane is gone and says so', () => {
    const { placements, report } = convert()
    expect(placements.find((p) => p.itemId === 'kz-card-202')).toBeDefined()
    expect(placements.find((p) => p.itemId === 'kz-card-203')).toBeDefined()
    const replaced = report.warnings.filter((w) => w.code === 'platz_ersetzt')
    expect(replaced).toEqual([
      { code: 'platz_ersetzt', ref: '202', detail: 'lane' },
      { code: 'platz_ersetzt', ref: '203', detail: 'column' },
    ])
  })

  it('shortens a description over the limit and keeps the original aside', () => {
    const { items, oversized, exp, report } = convert()
    const long = item(items, 107)
    expect(long.description!.length).toBeLessThanOrEqual(20_000)
    expect(long.description!.endsWith('… (gekürzt, Original als Anhang „beschreibung-original.html“)')).toBe(true)
    expect(long.description!.length).toBe(19_900 + '… (gekürzt, Original als Anhang „beschreibung-original.html“)'.length)
    expect(oversized).toHaveLength(1)
    expect(oversized[0]).toEqual({ cardId: 107, html: exp.cards.find((c) => c.id === 107)!.description })
    expect(report.warnings).toContainEqual(expect.objectContaining({ code: 'beschreibung_gekuerzt', ref: '107' }))
  })

  it('makes initiatives of the cards in the initiatives workflow, with their kind and column', () => {
    const { items, structure } = convert()
    const programme = item(items, 109)
    expect(programme.typeId).toBe(initiativeTypeId(structure.issueTypes))
    expect(programme.initiativeTypeId).toBe('kz-kind-1')
    expect(structure.boards[0]!.initiativeTypes).toEqual([{ id: 'kz-kind-1', name: 'Task', color: '#3498db' }])
    expect(programme.log!.at(-1)).toEqual({ id: 'kz-log-109-4', at: at('2026-01-21T09:49:00Z'), kind: 'noted', note: 'Kanbanize column: In Progress' })
    // No type in Kanbanize: an initiative of no kind.
    const talks = item(items, 110)
    expect(talks.typeId).toBe(initiativeTypeId(structure.issueTypes))
    expect(talks.initiativeTypeId).toBeUndefined()
    expect(talks.log!.at(-1)).toMatchObject({ kind: 'noted', note: 'Kanbanize column: Requested' })
    // Cards of the other workflows are not initiatives, whatever their type.
    expect(item(items, 101).initiativeTypeId).toBeUndefined()
    expect(item(items, 111).typeId).toBe(NONE_TYPE_ID)
  })

  it('adds an initiative kind to its board once', () => {
    const exp = readExport(FIXTURE)
    const report = newReport()
    const structure = convertStructure(exp, [20], report)
    convertCards(exp, structure, report)
    convertCards(exp, structure, report)
    expect(structure.boards[0]!.initiativeTypes).toHaveLength(1)
  })

  it('counts missing comments per card', () => {
    const { report } = convert((exp) => edit(exp, 112, { commentCount: 2 }))
    expect(report.warnings).toContainEqual({ code: 'kommentare_fehlen', ref: '112', detail: '0 von 2' })
    expect(report.counts.kommentare_fehlen).toBe(1)
    // The fixture alone has every comment its cards announce.
    expect(convert().report.warnings.filter((w) => w.code === 'kommentare_fehlen')).toEqual([])
  })

  it('leaves out a card of a board that was not converted, and a person the export does not list', () => {
    const { items, report } = convert((exp) => {
      edit(exp, 112, { boardId: 99 })
      const comments = new Map<number, KzComment[]>(exp.comments)
      comments.set(104, [{ id: 1, type: 'regular', text: '<p>Hi</p>', authorUserId: 77, createdAt: '2026-01-10T09:00:00Z', lastModified: '2026-01-10T09:00:00Z' }])
      exp.comments = comments
    })
    expect(items.some((i) => i.id === 'kz-card-112')).toBe(false)
    expect(report.counts.karten_ausserhalb).toBe(1)
    expect(report.warnings.filter((w) => w.code === 'person_fehlt')).toEqual([{ code: 'person_fehlt', ref: '77' }])
    expect(item(items, 104).log!.find((e) => e.kind === 'noted')).toEqual(expect.objectContaining({ note: 'Hi' }))
    expect(item(items, 104).log!.find((e) => e.kind === 'noted')!.by).toBeUndefined()
  })

  it('reports every text cut to a limit with the card id', () => {
    const long = '<p>' + 'y'.repeat(2_100) + '</p>'
    const { items, report } = convert((exp) => {
      edit(exp, 102, { blockComment: long })
      edit(exp, 108, { checkedCriteria: exp.cards.find((c) => c.id === 108)!.checkedCriteria.map((t) => ({ ...t, comment: long })) })
      edit(exp, 301, { discardComment: long })
      exp.comments.set(112, [{ id: 5, type: 'regular', text: long, authorUserId: 1, createdAt: '2026-01-10T09:00:00Z', lastModified: '2026-01-10T09:00:00Z' }])
    })
    expect(item(items, 102).blockedReason).toHaveLength(2_000)
    const cut = report.warnings.filter((w) => w.code === 'text_gekuerzt').map((w) => w.ref)
    expect(cut.sort()).toEqual(['102', '108', '108', '112', '301'])
  })

  it('reports values it drops, with the card id', () => {
    const { report, items } = convert((exp) => {
      edit(exp, 101, { priority: 9, color: 'red' })
      edit(exp, 112, { times: { ...exp.cards.find((c) => c.id === 112)!.times, createdAt: '' } })
      edit(exp, 108, { checkedCriteria: exp.cards.find((c) => c.id === 108)!.checkedCriteria.map((t) => ({ ...t, checkedAt: 'never' })) })
      edit(exp, 109, { typeId: 77 })
      exp.comments.set(104, [
        { id: 1, type: 'regular', text: '<p>x</p>', authorUserId: 1, createdAt: '', lastModified: '' },
        { id: 2, type: 'regular', text: '<p> </p>', authorUserId: 1, createdAt: '2026-01-10T09:00:00Z', lastModified: '' },
      ])
    })
    const codes = report.warnings.map((w) => `${w.code}:${w.ref}`)
    for (const expected of ['prioritaet_unbekannt:101', 'farbe_unbekannt:101', 'zeit_fehlt:112', 'art_fehlt:109']) expect(codes, expected).toContain(expected)
    expect(codes.filter((c) => c === 'eintrag_ohne_zeit:108')).toHaveLength(2)
    expect(codes.filter((c) => c === 'eintrag_ohne_zeit:104')).toHaveLength(2)
    expect(item(items, 108).criteriaChecks).toBeUndefined()
  })

  it('warns about a tick on a card whose lane was replaced', () => {
    const { report } = convert((exp) => edit(exp, 202, { checkedCriteria: [{ itemId: 1, comment: '', checkedAt: '2026-01-10T09:00:00Z' }] }))
    expect(report.warnings).toContainEqual({ code: 'kriterium_ohne_zelle', ref: '202', detail: '1' })
  })

  it('names a card of a converted board that has no cell, and still counts one out of scope', () => {
    const exp = readExport(FIXTURE)
    edit(exp, 111, { boardId: 99 })
    const report = newReport()
    const structure = convertStructure(exp, [20], report)
    const real = structure.cellFor
    structure.cellFor = (card) => (card.id === 104 ? undefined : real(card))
    const { items } = convertCards(exp, structure, report)
    expect(items.some((i) => i.id === 'kz-card-104')).toBe(false)
    expect(report.warnings.filter((w) => w.code === 'karte_ohne_platz')).toEqual([{ code: 'karte_ohne_platz', ref: '104' }])
    expect(report.counts.karten_ausserhalb).toBe(1)
  })

  it('keeps titles and texts out of the report', () => {
    const { report, exp } = convert((e) => edit(e, 108, { title: 'T'.repeat(400) }))
    const printed = JSON.stringify(report)
    for (const card of exp.cards) {
      if (card.title.length > 4) expect(printed, String(card.id)).not.toContain(card.title)
      for (const comment of exp.comments.get(card.id) ?? []) expect(printed).not.toContain(comment.text)
    }
    expect(report.warnings).toContainEqual({ code: 'text_gekuerzt', ref: '108', detail: '400' })
  })

  it('produces items the server accepts unchanged', () => {
    const { items } = convert()
    expect(items).toHaveLength(16)
    for (const one of items) expect(parseItem(one), one.id).toEqual(one)
    // The same for the edge cases the limits are about.
    const { items: edge } = convert((exp) => {
      edit(exp, 108, { title: `${'T'.repeat(310)}`, color: '#ABCDEF', deadline: '2026-05-01T10:00:00Z' })
      edit(exp, 112, { description: '<p>x</p>'.repeat(5_000) })
    })
    for (const one of edge) expect(parseItem(one), one.id).toEqual(one)
    expect(item(edge, 108)).toMatchObject({ color: 'abcdef', dueDate: '2026-05-01' })
    expect(item(edge, 108).title).toHaveLength(300)
  })
})
