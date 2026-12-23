import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useStore } from '@/store'
import { useAuth } from './auth'
import { queue } from './queue'
import {
  cancelVocabularyWrite,
  noteVocabularyRev,
  pendingVocabularyDocument,
  scheduleVocabularyWrite,
  useVocabulary,
} from './vocabularySync'
import {
  copyToAccount,
  declineImport,
  reflectAccount,
  useWorkspaceSync,
  WORKSPACE_SCHEMA,
} from './workspaceSync'

const useVocabularyRev = () => useVocabulary.getState().rev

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

const slice = {
  boards: [{ id: 'b-server', name: 'From the server', band: 'team', description: '' }],
  lanes: [],
  items: [],
  users: [{ id: 'u-ada', name: 'Ada' }],
  issueTypes: [],
  edges: [],
  links: [],
  objectives: [],
  keyResults: [],
  boardTemplates: [],
  savedFilters: [],
  collapsedLanes: {},
  boardId: 'b-server',
}

const answers = (body: Record<string, unknown>, status = 200) =>
  vi.fn(async () => new Response(JSON.stringify(body), { status }))

describe('what this browser should show, given the account', () => {
  beforeEach(() => {
    data.clear()
    queue.clear()
    useWorkspaceSync.setState({ offer: false, busy: false, error: undefined })
    useStore.getState().resetDemo()
  })

  afterEach(() => {
    vi.stubGlobal('fetch', realFetch)
    useStore.getState().resetDemo()
  })

  it('adopts the account’s workspace when it has one', async () => {
    vi.stubGlobal('fetch', answers({ ...slice, schema: WORKSPACE_SCHEMA, meUserId: 'u_account' }))
    useAuth.setState({ providers: [], user: { id: 'u_account', name: 'Ada', email: 'ada@example.com', role: 'admin', instanceRole: 'admin' }, dev: false, loaded: true })

    expect(await reflectAccount('u_account')).toBe('adopted')
    expect(useStore.getState().boards.map((board) => board.id)).toEqual(['b-server'])
    // The server's pointer at a person is not the browser's: the session decides that.
    expect(useStore.getState().meUserId).toBe('u-ada')
  })

  it('shows an empty workspace when the account has nothing — the demo is not work', async () => {
    vi.stubGlobal('fetch', answers({ boards: [], schema: WORKSPACE_SCHEMA }))

    // The browser holds the demo it was handed. That is not this person's workspace, so it is not
    // offered and it is not adopted: an account with nothing shows nothing.
    expect(await reflectAccount('u_ada')).toBe('empty')
    expect(useWorkspaceSync.getState().offer).toBe(false)
    expect(useStore.getState().boards).toEqual([])
    expect(useStore.getState().showBoards).toBe(true)
  })

  it('offers to copy a workspace a person actually made', async () => {
    // One edit is enough: the demo stops being the demo the moment somebody changes it.
    const [board] = useStore.getState().boards
    useStore.getState().renameBoard(board.id, 'Our own board')
    vi.stubGlobal('fetch', answers({ boards: [], schema: WORKSPACE_SCHEMA }))

    expect(await reflectAccount('u_ada')).toBe('offered')
    expect(useWorkspaceSync.getState().offer).toBe(true)
    // Nothing was taken away while the question is open.
    expect(useStore.getState().boards.length).toBeGreaterThan(0)
  })

  it('keeps a word edited while the adoption read was in flight', async () => {
    // The race the vocabulary e2e caught: sign-in adoption is still answering when a person adds
    // a type. The answer replaces the store wholesale, so the edit has to go back on top — based
    // on the revision just read — or the debounced write sends the server's older words instead.
    useAuth.setState({ providers: [], user: { id: 'u_account', name: 'Ada', email: 'ada@example.com', role: 'admin', instanceRole: 'admin' }, dev: false, loaded: true })
    // A baseline adoption has happened this session, so an edit now is unacknowledged work.
    noteVocabularyRev(3)
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        useStore.setState((state) => ({
          issueTypes: [...state.issueTypes, { id: 't-probe', name: 'Probe Type', color: '#64748b' }],
        }))
        return new Response(JSON.stringify({ ...slice, schema: WORKSPACE_SCHEMA, vocabularyRev: 3 }))
      }),
    )

    expect(await reflectAccount('u_account')).toBe('adopted')
    expect(useStore.getState().boards.map((board) => board.id)).toEqual(['b-server'])
    expect(useStore.getState().issueTypes.map((type) => type.name)).toContain('Probe Type')
  })

  it('re-sends a word persisted before a reload against the adopted revision', async () => {
    const user = { id: 'u_account', name: 'Ada', email: 'ada@example.com', role: 'admin', instanceRole: 'admin' }
    useAuth.setState({ providers: [], user, dev: false, loaded: true })
    // Let the sign-in subscriber's own account read settle before this test drives one directly.
    await new Promise((resolve) => setTimeout(resolve, 0))
    noteVocabularyRev(4)
    useStore.getState().addIssueType('Reload Probe', '#123456')
    scheduleVocabularyWrite()
    cancelVocabularyWrite()
    // Simulate the reload: the module loses its in-memory baseline; the store keeps the edit and
    // storage keeps the pending document.
    noteVocabularyRev(null)

    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === '/api/workspace/vocabulary') return new Response(JSON.stringify({ rev: 8 }), { status: 200 })
      return new Response(
        JSON.stringify({ ...slice, schema: WORKSPACE_SCHEMA, vocabularyRev: 7 }),
        { status: 200 },
      )
    })
    vi.stubGlobal('fetch', fetchMock)
    vi.useFakeTimers()
    try {
      expect(await reflectAccount('u_account')).toBe('adopted')
      expect(useStore.getState().issueTypes.map((type) => type.name)).toContain('Reload Probe')

      // The watcher sends the restored document based on the revision adoption just read.
      await vi.advanceTimersByTimeAsync(700)
      const writes = (fetchMock.mock.calls as unknown as Array<[string, RequestInit]>).filter(
        ([input]) => String(input) === '/api/workspace/vocabulary',
      )
      expect(writes).toHaveLength(1)
      const body = JSON.parse(String(writes[0][1].body)) as Record<string, unknown>
      expect(body.rev).toBe(7)
      expect((body.issueTypes as { name: string }[]).map((type) => type.name)).toContain('Reload Probe')
      expect(useVocabularyRev()).toBe(8)
      expect(pendingVocabularyDocument('u_account')).toBeUndefined()
    } finally {
      cancelVocabularyWrite()
      vi.useRealTimers()
    }
  })

  it('does not re-send a persisted edit the server already received before adoption', async () => {
    const user = { id: 'u_account', name: 'Ada', email: 'ada@example.com', role: 'admin', instanceRole: 'admin' }
    useAuth.setState({ providers: [], user, dev: false, loaded: true })
    // Let the sign-in subscriber's own account read settle before this test drives one directly.
    await new Promise((resolve) => setTimeout(resolve, 0))
    // The store's own migration gives every objective an order; do it before taking the snapshot so
    // the fixture represents a workspace already in the current shape.
    useStore.setState({
      objectives: useStore.getState().objectives.map((objective, order) => ({ ...objective, order })),
    })
    noteVocabularyRev(4)
    useStore.getState().addIssueType('Landed Probe', '#123456')
    scheduleVocabularyWrite()
    cancelVocabularyWrite()
    const landed = pendingVocabularyDocument('u_account')!
    noteVocabularyRev(null)

    // The account's own copy already has the edit (as a server read would): objectives come back
    // with their order, as the store's migration writes them.
    const serverWords = {
      ...landed,
      objectives: landed.objectives.map((objective, order) => ({ ...objective, order })),
    }
    const fetchMock = vi.fn(async (_input: RequestInfo | URL) =>
      new Response(
        JSON.stringify({ ...slice, ...serverWords, schema: WORKSPACE_SCHEMA, vocabularyRev: 5 }),
        { status: 200 },
      ),
    )
    vi.stubGlobal('fetch', fetchMock)
    vi.useFakeTimers()
    try {
      expect(await reflectAccount('u_account')).toBe('adopted')
      expect(useStore.getState().issueTypes.map((type) => type.name)).toContain('Landed Probe')
      await vi.advanceTimersByTimeAsync(1_000)
      expect(fetchMock.mock.calls.filter(([input]) => String(input) === '/api/workspace/vocabulary')).toHaveLength(0)
      expect(useVocabularyRev()).toBe(5)
      expect(pendingVocabularyDocument('u_account')).toBeUndefined()
    } finally {
      cancelVocabularyWrite()
      vi.useRealTimers()
    }
  })

  it('does not adopt over edits that have not been sent', async () => {
    queue.add({ key: 'k', item: { id: 'i', title: 'Waiting', typeId: 't', createdAt: 1 }, baseRev: 0, at: 1 })
    const fetchMock = answers({ ...slice, schema: WORKSPACE_SCHEMA })
    vi.stubGlobal('fetch', fetchMock)

    expect(await reflectAccount('u_ada')).toBe('held')
    expect(fetchMock).not.toHaveBeenCalled()
    expect(useStore.getState().boards.map((board) => board.id)).not.toEqual(['b-server'])
  })

  it('refuses a shape it cannot read rather than half-rendering it', async () => {
    vi.stubGlobal('fetch', answers({ ...slice, schema: WORKSPACE_SCHEMA + 1 }))

    expect(await reflectAccount('u_ada')).toBe('mismatch')
    expect(useWorkspaceSync.getState().error).toContain('cannot read')
    expect(useStore.getState().boards.map((board) => board.id)).not.toContain('b-server')
  })

  it('says nothing when there is nothing to say', async () => {
    vi.stubGlobal('fetch', answers({ boards: [], schema: WORKSPACE_SCHEMA }))
    // This browser has nothing to bring either, so there is no question to ask.
    useStore.setState({ boards: [] })

    expect(await reflectAccount('u_ada')).toBe('empty')
    expect(useWorkspaceSync.getState().offer).toBe(false)
  })

  it('remembers a refusal, so the question is asked once', async () => {
    vi.stubGlobal('fetch', answers({ boards: [], schema: WORKSPACE_SCHEMA }))
    await reflectAccount('u_ada')
    declineImport('u_ada')

    // It still asks what the account holds — that is how it knows there is nothing to show —
    // but it does not ask the question again.
    vi.stubGlobal('fetch', answers({ boards: [], schema: WORKSPACE_SCHEMA }))
    expect(await reflectAccount('u_ada')).toBe('empty')
    expect(useWorkspaceSync.getState().offer).toBe(false)
  })
})

describe('copying this workspace to the account', () => {
  beforeEach(() => {
    data.clear()
    queue.clear()
    useWorkspaceSync.setState({ offer: false, busy: false, error: undefined })
  })

  afterEach(() => {
    vi.stubGlobal('fetch', realFetch)
  })

  it('copies it, and stops offering', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ imported: { boards: 1 } }), { status: 200 })))
    useWorkspaceSync.setState({ offer: true })

    expect(await copyToAccount('u-ada', { boards: [{ id: 'b-1' }] })).toBe(true)
    expect(useWorkspaceSync.getState().offer).toBe(false)
    expect(data.get('kanbantoolkit-import-asked:u-ada')).toBe('1')
  })

  it('keeps the offer, and says why, when the server refuses', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ error: 'taken' }), { status: 409 })))

    expect(await copyToAccount('u-ada', { boards: [] })).toBe(false)
    expect(useWorkspaceSync.getState().error).toBe('This workspace already has boards to import into.')
  })
})
