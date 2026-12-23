/**
 * The workspace's words, kept on the server.
 *
 * The sync is a watcher, not a save button: these tests drive the debounce directly, then check the
 * four promises the module makes — one write per settled edit, the revision adoption set, a 409 that
 * re-reads instead of overwriting, and nothing at all while nobody is signed in.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStore } from '@/store'
import { useAuth } from './auth'
import { WORKSPACE_SCHEMA } from './workspaceSync'
import {
  cancelVocabularyWrite,
  flushVocabularyWrite,
  noteVocabularyRev,
  pendingVocabularyDocument,
  scheduleVocabularyWrite,
  useVocabulary,
  vocabularyChanged,
  vocabularyDocument,
} from './vocabularySync'

const data = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (key: string) => data.get(key) ?? null,
  setItem: (key: string, value: string) => {
    data.set(key, value)
  },
  removeItem: (key: string) => {
    data.delete(key)
  },
})

const realFetch = globalThis.fetch

const signedIn = () =>
  useAuth.setState({
    providers: [],
    user: { id: 'u_ada', name: 'Ada', email: 'ada@example.com', role: 'admin', instanceRole: 'admin' },
    dev: false,
    loaded: true,
  })

const answered = (body: Record<string, unknown>, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }))

describe('keeping the workspace’s words on the server', () => {
  beforeEach(async () => {
    data.clear()
    vi.useFakeTimers()
    cancelVocabularyWrite()
    // Signing in is what starts the live feed and the account read; let those settle against a
    // server that is simply not there, so a test's own fetch count is its own.
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })))
    signedIn()
    await vi.advanceTimersByTimeAsync(0)
    useVocabulary.setState({ rev: null, error: undefined, field: undefined })
    useStore.setState({
      issueTypes: [
        { id: 't-none', name: 'None', color: '#64748b' },
        { id: 't-init', name: 'Initiative', color: '#7c3aed' },
      ],
      boardTemplates: [],
      periods: [],
      objectives: [],
      keyResults: [],
    })
    // Forget whatever a previous test last sent, without claiming any revision.
    noteVocabularyRev(null)
  })

  afterEach(() => {
    cancelVocabularyWrite()
    vi.useRealTimers()
    vi.stubGlobal('fetch', realFetch)
  })

  it('sends one write after the edits settle, based on the revision adoption set', async () => {
    const fetchMock = answered({ rev: 5 })
    vi.stubGlobal('fetch', fetchMock)
    noteVocabularyRev(4)

    // Two edits inside the debounce are one document, not two writes.
    useStore.getState().addIssueType('Probe', '#123456')
    useStore.getState().addIssueType('Probe again', '#123456')
    // A period is a record now, so its window travels with the words like an objective does.
    useStore.getState().addPeriod('FY27 Q2', '2027-04-01', '2027-06-30')
    scheduleVocabularyWrite()
    scheduleVocabularyWrite()
    await vi.advanceTimersByTimeAsync(700)

    // A type made from a board also leaves a board-activity row, which is its own request; the
    // question here is how many times the workspace's *words* were written.
    const calls = fetchMock.mock.calls as unknown as Array<[string, RequestInit]>
    const writes = calls.filter(([input]) => String(input) === '/api/workspace/vocabulary')
    expect(writes).toHaveLength(1)
    const [path, init] = writes[0]
    expect(path).toBe('/api/workspace/vocabulary')
    const body = JSON.parse(String(init.body)) as Record<string, unknown>
    expect(body.rev).toBe(4)
    expect((body.issueTypes as { name: string }[]).map((t) => t.name)).toContain('Probe again')
    expect(body.periods).toEqual([expect.objectContaining({ name: 'FY27 Q2', start: '2027-04-01', end: '2027-06-30' })])
    // The revision the server answered is the one the next write is based on.
    expect(useVocabulary.getState().rev).toBe(5)
  })

  it('flushes a pending write when the page goes away, with keepalive and a persisted copy', async () => {
    const fetchMock = answered({ rev: 5 })
    vi.stubGlobal('fetch', fetchMock)
    noteVocabularyRev(4)

    useStore.getState().addIssueType('Probe', '#123456')
    scheduleVocabularyWrite()
    flushVocabularyWrite()
    await vi.advanceTimersByTimeAsync(0)

    const calls = fetchMock.mock.calls as unknown as Array<[string, RequestInit]>
    const writes = calls.filter(([input]) => String(input) === '/api/workspace/vocabulary')
    expect(writes).toHaveLength(1)
    expect(writes[0][1].keepalive).toBe(true)
    const body = JSON.parse(String(writes[0][1].body)) as Record<string, unknown>
    expect(body.rev).toBe(4)
    expect((body.issueTypes as { name: string }[]).map((type) => type.name)).toContain('Probe')
    // The write landed, so the persisted pending copy is cleared.
    expect(pendingVocabularyDocument('u_ada')).toBeUndefined()
  })

  it('keeps a pending edit readable from storage when this session has no baseline', () => {
    noteVocabularyRev(4)
    useStore.getState().addIssueType('Reload Probe', '#123456')
    scheduleVocabularyWrite()
    cancelVocabularyWrite()

    // A new page has no in-memory baseline, but the persisted pending document survives.
    noteVocabularyRev(null)
    expect(pendingVocabularyDocument('u_ada')?.issueTypes.map((type) => type.name)).toContain('Reload Probe')
    expect(pendingVocabularyDocument('someone-else')).toBeUndefined()
  })

  it('sends nothing when the document has not changed since adoption', async () => {
    const fetchMock = answered({ rev: 5 })
    vi.stubGlobal('fetch', fetchMock)
    noteVocabularyRev(4)

    // No edit: the document adopted is the one the server already has.
    scheduleVocabularyWrite()
    await vi.advanceTimersByTimeAsync(700)

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('re-reads somebody else’s words after a 409, rather than sending its own again', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === '/api/workspace/vocabulary') {
        return new Response(JSON.stringify({ rev: 9 }), { status: 409 })
      }
      // The re-read: another administrator's words, which are the workspace's now.
      return new Response(
        JSON.stringify({
          schema: WORKSPACE_SCHEMA,
          boards: [{ id: 'b-server', name: 'From the server', band: 'team', description: '' }],
          flows: [],
          lanes: [],
          placements: [],
          items: [],
          edges: [],
          links: [],
          users: [{ id: 'u_ada', name: 'Ada' }],
          issueTypes: [{ id: 't-server', name: 'Theirs', color: '#0ea5e9' }],
          periods: [],
          objectives: [],
          keyResults: [],
          boardTemplates: [],
          savedFilters: [],
          collapsedLanes: {},
          structureRev: 1,
          vocabularyRev: 9,
        }),
      )
    })
    vi.stubGlobal('fetch', fetchMock)
    noteVocabularyRev(4)

    useStore.getState().addIssueType('Mine', '#123456')
    scheduleVocabularyWrite()
    await vi.advanceTimersByTimeAsync(700)

    // One write, one re-read — and no retry of the edit that lost.
    const calls = () => fetchMock.mock.calls.filter(([input]) => !String(input).includes('/activity'))
    expect(calls()).toHaveLength(2)
    expect(useVocabulary.getState().rev).toBe(9)
    expect(useStore.getState().issueTypes.map((t) => t.id)).toContain('t-server')
    expect(useStore.getState().issueTypes.some((t) => t.name === 'Mine')).toBe(false)

    // And the synced revision is now the one the next edit starts from.
    await vi.advanceTimersByTimeAsync(5_000)
    expect(calls()).toHaveLength(2)
  })

  it('says why a write was refused, and keeps the edit in this browser', async () => {
    const fetchMock = answered({ error: 'a editor may not change boardTemplates', field: 'boardTemplates' }, 422)
    vi.stubGlobal('fetch', fetchMock)
    noteVocabularyRev(4)

    useStore.getState().addIssueType('Probe', '#123456')
    scheduleVocabularyWrite()
    await vi.advanceTimersByTimeAsync(700)

    expect(useVocabulary.getState().error).toContain('boardTemplates')
    expect(useVocabulary.getState().field).toBe('boardTemplates')
    // A refusal is not a lost edit: the words stay where the person put them.
    expect(useStore.getState().issueTypes.some((t) => t.name === 'Probe')).toBe(true)
    expect(useVocabulary.getState().rev).toBe(4)
  })

  it('writes nothing while nobody is signed in — the browser is the whole workspace', async () => {
    const fetchMock = answered({ rev: 5 })
    vi.stubGlobal('fetch', fetchMock)
    useAuth.setState({ user: null })
    noteVocabularyRev(4)

    useStore.getState().addIssueType('Probe', '#123456')
    scheduleVocabularyWrite()
    await vi.advanceTimersByTimeAsync(700)

    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('is due for a type, a template or an objective — and never for a saved filter', () => {
    noteVocabularyRev(4)
    expect(vocabularyChanged()).toBe(false)

    // This device's view state moves; the server has no opinion about it.
    useStore.setState({
      savedFilters: [{ id: 'f-1', name: 'Mine', boardId: 'b-1', filters: { typeIds: [], blocked: false, overdue: false, dueSoon: false, lateStart: false, unassigned: false, unowned: false, assigneeIds: [], priorities: [], tagIds: [] } }],
      collapsedLanes: { 'l-1': true },
    })
    expect(vocabularyChanged()).toBe(false)

    // A word moves, and the document is due.
    useStore.getState().addIssueType('Probe', '#123456')
    expect(vocabularyChanged()).toBe(true)
  })

  it('carries the words and never this device’s view state — or an auto-archive age', () => {
    useStore.setState({
      savedFilters: [{ id: 'f-1', name: 'Mine', boardId: 'b-1', filters: { typeIds: [], blocked: false, overdue: false, dueSoon: false, lateStart: false, unassigned: false, unowned: false, assigneeIds: [], priorities: [], tagIds: [] } }],
      collapsedLanes: { 'l-1': true },
    })

    const document = vocabularyDocument()
    expect(document.issueTypes.map((t) => t.name)).toEqual(['None', 'Initiative'])
    expect(document).not.toHaveProperty('savedFilters')
    expect(document).not.toHaveProperty('collapsedLanes')
    // How long finished work stays on a board is the product's constant, not a workspace word.
    expect(document).not.toHaveProperty('autoArchiveDays')
  })
})
