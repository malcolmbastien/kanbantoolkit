import { cpSync, existsSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import { readExport } from './read.ts'

const FIXTURE = fileURLToPath(new URL('./fixture/', import.meta.url))
const temp: string[] = []
afterEach(() => {
  for (const dir of temp.splice(0)) rmSync(dir, { recursive: true, force: true })
})
/** A writable copy of the fixture to break on purpose. */
function copyOfFixture(): string {
  const dir = mkdtempSync(join(tmpdir(), 'kz-fixture-'))
  temp.push(dir)
  cpSync(FIXTURE, dir, { recursive: true })
  return dir
}

describe('readExport', () => {
  it('reads live, archived and discarded cards into one list', () => {
    const exp = readExport(FIXTURE)
    expect(exp.cards.filter((c) => c.state === 'live')).toHaveLength(12)
    expect(exp.cards.filter((c) => c.state === 'archived')).toHaveLength(3) // from two pages
    expect(exp.cards.filter((c) => c.state === 'discarded')).toHaveLength(1)
    expect(new Set(exp.cards.map((c) => c.id)).size).toBe(16)
  })

  it('takes links and ticks from the single card files', () => {
    const card = readExport(FIXTURE).cards.find((c) => c.id === 101)!
    expect(card.linkedCards).toHaveLength(2)
    expect(card.checkedCriteria).toHaveLength(1)
    expect(card.checkedCriteria[0]).toMatchObject({ itemId: 1, comment: 'Photographer booked' })
    expect(card.coOwnerIds).toEqual([2, 3])
    expect(card.ownerUserId).toBe(1)
    expect(card.priority).toBe(1)
  })

  it('gives an archived card its last column and lane', () => {
    const cards = readExport(FIXTURE).cards
    const old = cards.find((c) => c.id === 201)!
    expect(old).toMatchObject({ state: 'archived', columnId: 2003, laneId: 21, section: null, position: null })
    expect(old.archivedAt).not.toBeNull()
    // archived cards carry no links of their own; the live card names them
    expect(old.linkedCards).toEqual([])
    expect(old.tagIds).toEqual([])
    expect(cards.find((c) => c.id === 112)!.linkedCards).toEqual([{ cardId: 201, type: 'relative' }])
    // ids that no longer exist in the structure are kept as they are
    expect(cards.find((c) => c.id === 202)).toMatchObject({ laneId: 99, columnId: 1001 })
    expect(cards.find((c) => c.id === 203)).toMatchObject({ laneId: 11, columnId: 999 })
    const discarded = cards.find((c) => c.state === 'discarded')!
    expect(discarded).toMatchObject({ id: 301, columnId: 1002, laneId: 12, discardComment: null })
    expect(discarded.discardedAt).not.toBeNull()
  })

  it('reads the manifest, with and without a file', () => {
    const { attachments } = readExport(FIXTURE)
    expect(attachments).toHaveLength(3)
    expect(attachments.filter((a) => a.path === null)).toHaveLength(1)
    const missing = attachments.find((a) => a.path === null)!
    expect(missing).toMatchObject({ cardId: 102, attachmentId: 5003, bytes: null, sha256: null })
    expect(missing.error).toContain('404')
    expect(attachments[0]).toMatchObject({ contentType: 'text/plain', path: '103/5001_flyer-draft.txt' })
    expect(attachments[1]!.contentType).toBeNull()
  })

  it('lists files whose size and checksum match the manifest', () => {
    for (const entry of readExport(FIXTURE).attachments.filter((a) => a.path !== null)) {
      const file = join(FIXTURE, 'anhaenge', entry.path!)
      expect(existsSync(file)).toBe(true)
      const bytes = readFileSync(file)
      expect(bytes.length).toBe(entry.bytes)
      expect(createHash('sha256').update(bytes).digest('hex')).toBe(entry.sha256)
    }
  })

  it('says which file is missing', () => {
    const dir = copyOfFixture()
    rmSync(join(dir, 'rohdaten', 'cards_full.json'))
    expect(() => readExport(dir)).toThrow(join(dir, 'rohdaten', 'cards_full.json'))
  })

  it('refuses a card id that is in the export twice, naming the card and both files', () => {
    const page = (dir: string, name: string) => join(dir, 'rohdaten', name)
    const entries = (file: string) => JSON.parse(readFileSync(file, 'utf8')) as { data: { data: { card_id: number }[] } }
    const add = (file: string, card: { card_id: number }) => {
      const value = entries(file)
      value.data.data.push(card)
      writeFileSync(file, JSON.stringify(value))
    }

    // Live and archived: card 112 also on an archive page.
    const live = copyOfFixture()
    const card112 = entries(page(live, 'cards_full.json')).data.data.find((c) => c.card_id === 112)!
    add(page(live, 'cards_archiviert_p2.json'), { ...card112, last_column_id: 1001, last_lane_id: 11, archived_at: '2026-01-25T09:00:00Z' } as { card_id: number })
    expect(() => readExport(live)).toThrow(`Card 112 is in the export twice: ${page(live, 'cards_full.json')} and ${page(live, 'cards_archiviert_p2.json')}`)

    // Two archive pages: card 201 on page 1 and page 2.
    const pages = copyOfFixture()
    const card201 = entries(page(pages, 'cards_archiviert_p1.json')).data.data.find((c) => c.card_id === 201)!
    add(page(pages, 'cards_archiviert_p2.json'), card201)
    expect(() => readExport(pages)).toThrow(`Card 201 is in the export twice: ${page(pages, 'cards_archiviert_p1.json')} and ${page(pages, 'cards_archiviert_p2.json')}`)
  })

  it('says which file does not parse', () => {
    const dir = copyOfFixture()
    writeFileSync(join(dir, 'rohdaten', 'cards', '101.json'), '{ not json')
    expect(() => readExport(dir)).toThrow(join(dir, 'rohdaten', 'cards', '101.json'))
  })

  it('turns the structure maps into lists that carry their id', () => {
    const structure = readExport(FIXTURE).structures.get(20)!
    expect(structure.workflowOrder).toEqual([1, 2, 3, 4, 5])
    expect(structure.workflows.map((w) => [w.id, w.type, w.isEnabled])).toEqual([
      [1, 0, true],
      [2, 0, false],
      [3, 0, false],
      [4, 1, true],
      [5, 2, true],
    ])
    expect(structure.lanes.filter((l) => l.workflowId === 1).map((l) => l.id)).toEqual([11, 12])
    expect(structure.lanes.every((l) => l.parentLaneId === null)).toBe(true)
    const byId = new Map(structure.columns.map((c) => [c.id, c]))
    expect(byId.get(1004)).toMatchObject({ parentColumnId: 1003, flowType: 1, section: 3 })
    expect(byId.get(1005)).toMatchObject({ parentColumnId: 1003, flowType: 2 })
    expect(byId.get(1003)!.parentColumnId).toBeNull()
    expect(byId.get(1002)!.limit).toBe(3)
    expect(byId.get(1001)!.limit).toBeNull()
    expect(byId.get(1006)!.checklistItemIds).toEqual([1, 2, 3])
    expect(structure.checklistItems.map((i) => [i.id, i.columnId, i.position])).toEqual([
      [1, 1006, 1],
      [2, 1006, 2],
      [3, 1006, 3],
    ])
    expect(structure.cellLimits).toEqual([{ columnId: 1002, laneId: 11, limit: 2 }])
    for (const wf of structure.workflows) {
      expect(new Set(structure.columns.filter((c) => c.workflowId === wf.id).map((c) => c.section))).toEqual(new Set([1, 2, 3, 4, 5]))
    }
  })

  it('reads users, card types and tags', () => {
    const exp = readExport(FIXTURE)
    expect(exp.boards).toEqual([expect.objectContaining({ id: 20, workspaceId: 1, isArchived: false })])
    expect(exp.users.map((u) => u.id)).toEqual([1, 2, 3])
    expect(exp.users[1]!.avatar).not.toBeNull()
    expect(exp.cardTypes.map((t) => t.id)).toEqual([1, 2])
    expect(exp.tags.map((t) => t.id)).toEqual([1, 2, 3])
  })

  it('reads a bare card file and a bare comment file too', () => {
    const dir = copyOfFixture()
    for (const [path, pick] of [['cards/101.json', 'data'], ['comments/106.json', 'data']] as const) {
      const file = join(dir, 'rohdaten', path)
      writeFileSync(file, JSON.stringify(JSON.parse(readFileSync(file, 'utf8'))[pick]))
    }
    const exp = readExport(dir)
    expect(exp.cards.find((c) => c.id === 101)!.linkedCards).toHaveLength(2)
    expect(exp.comments.get(106)).toHaveLength(2)
  })

  it('takes comments from the comment file, else last_comment, else nothing', () => {
    const { comments } = readExport(FIXTURE)
    expect(comments.size).toBe(16)
    // the file wins over last_comment
    expect(comments.get(106)!.map((c) => [c.id, c.authorUserId])).toEqual([[902, 1], [903, 2]])
    // no file: the last comment of the list, whose author is called user_id there
    expect(comments.get(102)!.map((c) => [c.id, c.authorUserId])).toEqual([[901, 2]])
    expect(comments.get(201)!).toHaveLength(1)
    expect(comments.get(101)).toEqual([])
    expect(comments.get(202)).toEqual([])
  })

  it('reads every field kind of a live card', () => {
    const cards = new Map(readExport(FIXTURE).cards.map((c) => [c.id, c]))
    const blocked = cards.get(102)!
    expect(blocked).toMatchObject({ isBlocked: true, blockComment: 'Waiting for the town office', priority: 2, color: 'e67e22', columnId: 1004, laneId: 11 })
    expect(blocked.subtasks.map((s) => [s.id, s.ownerUserId, s.finishedAt !== null, s.deadline !== null])).toEqual([
      [11, 2, true, true],
      [12, 1, false, true],
      [13, null, false, false],
    ])
    expect(blocked.attachments).toEqual([{ id: 5003, fileName: 'hall-plan.txt', link: 'https://example.invalid/files/5003' }])
    const rich = cards.get(103)!
    for (const part of ['<h2>', '<ul>', '<a href=', '<table>', 'class="todo-list"']) expect(rich.description).toContain(part)
    expect(rich.description.match(/<input type="checkbox"/g)).toHaveLength(2)
    expect(rich.description.match(/checked="checked"/g)).toHaveLength(1)
    expect(rich).toMatchObject({ typeId: null, ownerUserId: null, tagIds: [1, 2] })
    expect(rich.stickers).toEqual([{ id: 1, stickerId: 1 }, { id: 2, stickerId: 2 }])
    expect(cards.get(104)).toMatchObject({ priority: 4, plannedStartDate: '2026-04-01', plannedEndDate: '2026-04-10' })
    expect(cards.get(105)!.linkedCards).toEqual([{ cardId: 104, type: 'successor' }, { cardId: 9999, type: 'relative' }])
    expect(cards.get(104)!.linkedCards.map((l) => l.type)).toEqual(['predecessor', 'parent'])
    expect(cards.get(101)).toMatchObject({ deadline: '2026-03-15', color: '34a97b', isBlocked: false, blockComment: null, typeId: 1 })
    expect(cards.get(106)!.typeId).toBe(2)
    expect(cards.get(109)).toMatchObject({ workflowId: 4, laneId: 41 })
    expect(cards.get(109)!.linkedCards.map((l) => l.type)).toEqual(['child', 'child'])
    expect(cards.get(111)).toMatchObject({ workflowId: 5, laneId: 51 })
  })

  it('writes every link between live cards on both ends with the inverse type', () => {
    const cards = readExport(FIXTURE).cards
    const live = new Map(cards.filter((c) => c.state === 'live').map((c) => [c.id, c]))
    const inverse = { child: 'parent', parent: 'child', relative: 'relative', predecessor: 'successor', successor: 'predecessor' } as const
    let checked = 0
    for (const card of live.values()) {
      for (const link of card.linkedCards) {
        const other = live.get(link.cardId)
        if (!other) continue
        expect(other.linkedCards).toContainEqual({ cardId: card.id, type: inverse[link.type] })
        checked++
      }
    }
    expect(checked).toBeGreaterThan(8)
  })

  it('keeps a long description and falls back to the list when there is no single file', () => {
    const long = readExport(FIXTURE).cards.find((c) => c.id === 107)!
    expect(long.description.length).toBeGreaterThan(20_000)
    expect(long.linkedCards).toEqual([])
    expect(long.tagIds).toEqual([])
  })

  it('keeps the list priority when the single file has none', () => {
    expect(readExport(FIXTURE).cards.find((c) => c.id === 112)!.priority).toBe(3)
  })

  it('returns structure lists in the export display order, not in key order', () => {
    const s = readExport(FIXTURE).structures.get(20)!
    const three = s.workflows.find((w) => w.id === 3)!
    // workflow 3 lists its lanes as [32, 31] and its third section as [3006, 3003]
    expect(three.topLaneIds).toEqual([32, 31])
    expect(s.lanes.filter((l) => l.workflowId === 3).map((l) => l.id)).toEqual([32, 31])
    expect(three.sectionColumnIds).toEqual({ 1: [3001], 2: [3002], 3: [3006, 3003], 4: [3004], 5: [3005] })
    expect(s.columns.filter((c) => c.workflowId === 3).map((c) => c.id)).toEqual([3001, 3002, 3006, 3003, 3004, 3005])
    expect(three.topColumnIds).toEqual([3001, 3002, 3006, 3003, 3004, 3005])
    // the lanes of the whole board follow the workflows, and workflow 1 keeps its own order
    expect(s.workflowOrder).toEqual([1, 2, 3, 4, 5])
    expect(s.workflows.map((w) => w.id)).toEqual([1, 2, 3, 4, 5])
    expect(s.lanes.map((l) => l.id)).toEqual([11, 12, 21, 32, 31, 41, 51])
    expect(s.childColumnIds).toEqual({ 1003: [1004, 1005] })
    expect(s.workflows[0]!.sectionColumnIds[3]).toEqual([1003, 1004, 1005])
  })

  it('sorts by workflow_order, whatever the key order', () => {
    const dir = copyOfFixture()
    const file = join(dir, 'rohdaten', 'boards', 'structure_20.json')
    const raw = JSON.parse(readFileSync(file, 'utf8'))
    raw.data.workflow_order = [5, 4, 3, 2, 1]
    writeFileSync(file, JSON.stringify(raw))
    const s = readExport(dir).structures.get(20)!
    expect(s.workflows.map((w) => w.id)).toEqual([5, 4, 3, 2, 1])
    expect(s.lanes.map((l) => l.workflowId)).toEqual([5, 4, 3, 3, 2, 1, 1])
    expect(s.columns.map((c) => c.workflowId).filter((id, i, all) => id !== all[i - 1])).toEqual([5, 4, 3, 2, 1])
  })

  it('fails when a page of the archive is missing', () => {
    const dir = copyOfFixture()
    rmSync(join(dir, 'rohdaten', 'cards_archiviert_p2.json'))
    expect(() => readExport(dir)).toThrow(/Page 2 of 2 is missing.*cards_archiviert_p2\.json/)
  })

  it('fails when the first page is renamed', () => {
    const dir = copyOfFixture()
    renameSync(join(dir, 'rohdaten', 'cards_verworfen_p1.json'), join(dir, 'rohdaten', 'cards_verworfen_alt.json'))
    // no page file is left for the discarded cards, so nothing says they are missing; the archive pages still do
    expect(readExport(dir).cards.filter((c) => c.state === 'discarded')).toHaveLength(0)
    renameSync(join(dir, 'rohdaten', 'cards_archiviert_p1.json'), join(dir, 'rohdaten', 'cards_archiviert_alt.json'))
    expect(() => readExport(dir)).toThrow(/Page 1 of 2 is missing/)
  })

  it('fails when a page file lies beyond the last page', () => {
    const dir = copyOfFixture()
    cpSync(join(dir, 'rohdaten', 'cards_archiviert_p2.json'), join(dir, 'rohdaten', 'cards_archiviert_p3.json'))
    expect(() => readExport(dir)).toThrow(/cards_archiviert_p3\.json is page 3, but the export has only 2 pages/)
  })

  it('fails when the live cards come in more than one page', () => {
    const dir = copyOfFixture()
    const file = join(dir, 'rohdaten', 'cards_full.json')
    const raw = JSON.parse(readFileSync(file, 'utf8'))
    raw.data.pagination.all_pages = 2
    writeFileSync(file, JSON.stringify(raw))
    expect(() => readExport(dir)).toThrow(/live cards are incomplete/)
  })

  it('refuses a link type and a workflow type it does not know', () => {
    const dir = copyOfFixture()
    const card = join(dir, 'rohdaten', 'cards', '101.json')
    const raw = JSON.parse(readFileSync(card, 'utf8'))
    raw.data.linked_cards[0].link_type = 'duplicate'
    writeFileSync(card, JSON.stringify(raw))
    expect(() => readExport(dir)).toThrow(/Unknown link_type "duplicate" in .*card 101/)

    const other = copyOfFixture()
    const structure = join(other, 'rohdaten', 'boards', 'structure_20.json')
    const s = JSON.parse(readFileSync(structure, 'utf8'))
    s.data.workflows['3'].type = 7
    writeFileSync(structure, JSON.stringify(s))
    expect(() => readExport(other)).toThrow(/Unknown workflow type 7 in .*structure_20\.json workflow 3/)
  })

  it('has ISO times, in the order a card lives them', () => {
    const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/
    const exp = readExport(FIXTURE)
    for (const card of exp.cards) {
      const t = card.times
      const sequence = [t.createdAt, t.firstRequestTime, t.firstStartTime, t.lastEndTime ?? t.lastStartTime, t.inCurrentPositionSince, t.lastModified, card.archivedAt ?? card.discardedAt ?? t.lastModified]
      for (const time of sequence) expect(time).toMatch(iso)
      expect([...sequence].sort()).toEqual(sequence)
      for (const s of card.subtasks) if (s.finishedAt) expect(s.finishedAt > t.firstStartTime! && s.finishedAt < t.inCurrentPositionSince).toBe(true)
      for (const c of card.checkedCriteria) expect(c.checkedAt).toMatch(iso)
    }
    for (const comment of [...exp.comments.values()].flat()) expect(comment.createdAt).toMatch(iso)
    expect(new Set(exp.cards.map((c) => c.times.createdAt)).size).toBe(exp.cards.length)
  })
})
