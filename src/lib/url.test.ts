import { describe, expect, it } from 'vitest'
import { placeFromQuery, urlQuery, viewOf, type Place, type ViewFlags } from './url'

const flags = (over: Partial<ViewFlags> = {}): ViewFlags => ({
  showBoards: false,
  showArchive: false,
  showDashboard: false,
  showMetrics: false,
  showPlanning: false,
  showWorkMap: false,
  showTimeline: false,
  showSearch: false,
  showAdmin: false,
  showToday: false,
  showFiles: false,
  ...over,
})

const place = (over: Partial<Place> = {}): Place => ({ boardId: 'b-atlas', view: 'board', itemId: null, ...over })

describe('the view a place is in', () => {
  it('names every view, and the board’s own flow is the one with no flag set', () => {
    expect(viewOf(flags())).toBe('board')
    expect(viewOf(flags({ showDashboard: true }))).toBe('dashboard')
    expect(viewOf(flags({ showTimeline: true }))).toBe('timeline')
    expect(viewOf(flags({ showPlanning: true }))).toBe('planning')
    expect(viewOf(flags({ showWorkMap: true }))).toBe('workmap')
    expect(viewOf(flags({ showMetrics: true }))).toBe('flow')
    expect(viewOf(flags({ showArchive: true }))).toBe('archive')
    expect(viewOf(flags({ showSearch: true }))).toBe('search')
    expect(viewOf(flags({ showBoards: true }))).toBe('boards')
    expect(viewOf(flags({ showToday: true }))).toBe('today')
    expect(viewOf(flags({ showFiles: true }))).toBe('files')
  })

  it('resolves a state holding two flags to the view App would actually render', () => {
    // App's order: Today, Files, workspace, archive, dashboard, flow, timeline, board.
    expect(viewOf(flags({ showToday: true, showBoards: true }))).toBe('today')
    expect(viewOf(flags({ showFiles: true, showBoards: true }))).toBe('files')
    expect(viewOf(flags({ showBoards: true, showDashboard: true }))).toBe('boards')
    expect(viewOf(flags({ showArchive: true, showTimeline: true }))).toBe('archive')
    expect(viewOf(flags({ showDashboard: true, showTimeline: true }))).toBe('dashboard')
    expect(viewOf(flags({ showPlanning: true, showWorkMap: true }))).toBe('planning')
    expect(viewOf(flags({ showWorkMap: true, showMetrics: true }))).toBe('workmap')
    expect(viewOf(flags({ showPlanning: true, showMetrics: true }))).toBe('planning')
    expect(viewOf(flags({ showMetrics: true, showTimeline: true }))).toBe('flow')
    expect(viewOf(flags({ showSearch: true, showAdmin: true }))).toBe('search')
  })
})

describe('the query a place writes', () => {
  it('writes the board, and only what else there is to say', () => {
    expect(urlQuery(place())).toBe('?board=b-atlas')
    expect(urlQuery(place({ view: 'timeline' }))).toBe('?board=b-atlas&view=timeline')
    expect(urlQuery(place({ view: 'workmap' }))).toBe('?board=b-atlas&view=workmap')
    expect(urlQuery(place({ itemId: 'init-signup' }))).toBe('?board=b-atlas&item=init-signup')
    expect(urlQuery(place({ view: 'flow', itemId: 'st-email' }))).toBe('?board=b-atlas&view=flow&item=st-email')
  })

  it('writes a Flow reading, but not the default window', () => {
    expect(urlQuery(place({ view: 'flow', range: 4 }))).toBe('?board=b-atlas&view=flow&range=4')
    expect(urlQuery(place({ view: 'flow', range: 'all' }))).toBe('?board=b-atlas&view=flow&range=all')
    expect(urlQuery(place({ view: 'flow', range: 12 }))).toBe('?board=b-atlas&view=flow')
    expect(urlQuery(place({ view: 'flow', flowId: 'f-support' }))).toBe('?board=b-atlas&view=flow&flow=f-support')
    expect(urlQuery(place({ view: 'flow', range: 26, flowId: 'f-support' }))).toBe(
      '?board=b-atlas&view=flow&range=26&flow=f-support',
    )
    expect(urlQuery(place({ view: 'flow', typeId: 't-bug' }))).toBe('?board=b-atlas&view=flow&type=t-bug')
    expect(urlQuery(place({ view: 'flow', range: 26, flowId: 'f-support', typeId: 't-bug' }))).toBe(
      '?board=b-atlas&view=flow&range=26&flow=f-support&type=t-bug',
    )
    // A service-level clock and confidence are part of the Flow reading; the defaults are silent.
    expect(urlQuery(place({ view: 'flow', serviceBasis: 'cycle', serviceShare: 85 }))).toBe('?board=b-atlas&view=flow')
    expect(urlQuery(place({ view: 'flow', serviceBasis: 'lead' }))).toBe('?board=b-atlas&view=flow&sle=lead')
    expect(urlQuery(place({ view: 'flow', serviceShare: 90 }))).toBe('?board=b-atlas&view=flow&sle-share=90')
    expect(urlQuery(place({ view: 'flow', serviceBasis: 'lead', serviceShare: 87.5 }))).toBe(
      '?board=b-atlas&view=flow&sle=lead&sle-share=87.5',
    )
    // A window, a flow and a type mean nothing on a board's own flow or on another view: one place,
    // one URL.
    expect(urlQuery(place({ range: 4 }))).toBe('?board=b-atlas')
    expect(urlQuery(place({ view: 'timeline', flowId: 'f-support', typeId: 't-bug' }))).toBe(
      '?board=b-atlas&view=timeline',
    )
  })

  it('writes the Timeline’s zoom, but not the default, and only for the Timeline', () => {
    expect(urlQuery(place({ view: 'timeline', zoom: 'wide' }))).toBe('?board=b-atlas&view=timeline&zoom=wide')
    expect(urlQuery(place({ view: 'timeline', zoom: 'compact' }))).toBe('?board=b-atlas&view=timeline&zoom=compact')
    // The default is what a link without the parameter already means.
    expect(urlQuery(place({ view: 'timeline', zoom: 'normal' }))).toBe('?board=b-atlas&view=timeline')
    // A width means nothing on another view: one place, one URL.
    expect(urlQuery(place({ zoom: 'wide' }))).toBe('?board=b-atlas')
    expect(urlQuery(place({ view: 'dashboard', zoom: 'wide' }))).toBe('?board=b-atlas&view=dashboard')
  })

  it('writes the Search view’s query, and only for the Search view', () => {
    expect(urlQuery(place({ view: 'search', q: 'gateway' }))).toBe('?board=b-atlas&view=search&q=gateway')
    expect(urlQuery(place({ view: 'search', q: '  gateway retry  ' }))).toBe('?board=b-atlas&view=search&q=gateway+retry')
    // A blank query is the view's empty state, not a parameter.
    expect(urlQuery(place({ view: 'search', q: '   ' }))).toBe('?board=b-atlas&view=search')
    // A query means nothing on another view.
    expect(urlQuery(place({ q: 'gateway' }))).toBe('?board=b-atlas')
    expect(urlQuery(place({ view: 'dashboard', q: 'gateway' }))).toBe('?board=b-atlas&view=dashboard')
  })

  it('writes a Planning reading, but not the default window', () => {
    expect(urlQuery(place({ view: 'planning' }))).toBe('?board=b-atlas&view=planning')
    expect(urlQuery(place({ view: 'planning', planningWindow: 12 }))).toBe('?board=b-atlas&view=planning')
    expect(urlQuery(place({ view: 'planning', planningWindow: 6 }))).toBe('?board=b-atlas&view=planning&periods=6')
    expect(urlQuery(place({ view: 'planning', planningWindow: 'all' }))).toBe('?board=b-atlas&view=planning&periods=all')
    expect(urlQuery(place({ view: 'planning', planningKindId: 'k-bet' }))).toBe(
      '?board=b-atlas&view=planning&kind=k-bet',
    )
    expect(urlQuery(place({ view: 'planning', planningWindow: 24, planningKindId: 'k-bet' }))).toBe(
      '?board=b-atlas&view=planning&periods=24&kind=k-bet',
    )
    // Planning's parts mean nothing on another view.
    expect(urlQuery(place({ planningWindow: 6, planningKindId: 'k-bet' }))).toBe('?board=b-atlas')
  })

  it('says nothing at all for a place with no board', () => {
    expect(urlQuery(place({ boardId: '' }))).toBe('')
  })

  it('writes one URL per place — no two places share one, no one place has two', () => {
    const places: Place[] = [
      place(),
      place({ view: 'dashboard' }),
      place({ view: 'timeline' }),
      place({ view: 'flow' }),
      place({ view: 'flow', range: 4 }),
      place({ view: 'flow', range: 'all' }),
      place({ view: 'timeline', zoom: 'compact' }),
      place({ view: 'timeline', zoom: 'wide' }),
      place({ view: 'flow', flowId: 'f-support' }),
      place({ boardId: 'b-nova' }),
      place({ itemId: 'init-signup' }),
      place({ itemId: 'st-email' }),
      place({ view: 'archive', itemId: 'st-email' }),
    ]
    const written = places.map(urlQuery)
    expect(new Set(written).size).toBe(places.length)
    // And stable: the same place written twice is the same string, key order and all.
    for (const p of places) expect(urlQuery({ ...p })).toBe(urlQuery(p))
  })

  it('never writes a view for the board’s own flow', () => {
    expect(urlQuery(place({ view: 'board' }))).not.toContain('view=')
  })
})

describe('the place a query names', () => {
  it('reads the board, the view and the open card', () => {
    expect(placeFromQuery('?board=b-nova')).toEqual({ boardId: 'b-nova', view: 'board' })
    expect(placeFromQuery('?board=b-nova&view=timeline')).toEqual({ boardId: 'b-nova', view: 'timeline' })
    expect(placeFromQuery('?board=b-nova&view=dashboard&item=init-signup')).toEqual({
      boardId: 'b-nova',
      view: 'dashboard',
      itemId: 'init-signup',
    })
  })

  it('reads an absent view as the workspace home, unless the query names a board', () => {
    // The two directions have to agree, or the back button lands on a board still showing the
    // Timeline under a URL that no longer mentions it.
    expect(placeFromQuery('').view).toBe('boards')
    expect(placeFromQuery('?board=b-atlas').view).toBe('board')
    expect(placeFromQuery('?view=board').view).toBe('board')
    expect(placeFromQuery('?view=nonsense').view).toBe('board')
  })

  it('names no board and no card when the query does not', () => {
    expect(placeFromQuery('')).toEqual({ view: 'boards' })
    expect(placeFromQuery('?q=signup')).toEqual({ view: 'board' })
    expect(placeFromQuery('?stress=300')).toEqual({ view: 'board' })
    expect(placeFromQuery('?edit=1&select=a,b&collapse=l1')).toEqual({ view: 'board' })
  })

  it('reads a Flow window, flow and type, dropping the ones it does not know', () => {
    expect(placeFromQuery('?board=b-atlas&view=flow&range=26&flow=f-support&type=t-bug')).toEqual({
      boardId: 'b-atlas',
      view: 'flow',
      range: 26,
      flowId: 'f-support',
      typeId: 't-bug',
    })
    expect(placeFromQuery('?view=flow&range=all').range).toBe('all')
    expect(placeFromQuery('?view=flow&range=7').range).toBeUndefined()
    expect(placeFromQuery('?view=flow&range=nonsense').range).toBeUndefined()
    expect(placeFromQuery('?view=flow&flow=').flowId).toBeUndefined()
    expect(placeFromQuery('?view=flow&type=').typeId).toBeUndefined()
  })

  it('reads a Flow service-level basis and confidence, dropping the ones it does not know', () => {
    expect(placeFromQuery('?board=b-atlas&view=flow&sle=lead&sle-share=90')).toEqual({
      boardId: 'b-atlas',
      view: 'flow',
      serviceBasis: 'lead',
      serviceShare: 90,
    })
    expect(placeFromQuery('?view=flow&sle=cycle').serviceBasis).toBe('cycle')
    expect(placeFromQuery('?view=flow&sle=nonsense').serviceBasis).toBeUndefined()
    expect(placeFromQuery('?view=flow&sle-share=87.5').serviceShare).toBe(87.5)
    expect(placeFromQuery('?view=flow&sle-share=0').serviceShare).toBeUndefined()
    expect(placeFromQuery('?view=flow&sle-share=100').serviceShare).toBeUndefined()
    expect(placeFromQuery('?view=flow&sle-share=nonsense').serviceShare).toBeUndefined()
  })

  it('reads a Timeline zoom, dropping the ones it does not know', () => {
    expect(placeFromQuery('?board=b-atlas&view=timeline&zoom=wide')).toEqual({
      boardId: 'b-atlas',
      view: 'timeline',
      zoom: 'wide',
    })
    expect(placeFromQuery('?view=timeline&zoom=compact').zoom).toBe('compact')
    expect(placeFromQuery('?view=timeline&zoom=year').zoom).toBeUndefined()
    expect(placeFromQuery('?view=timeline&zoom=28').zoom).toBeUndefined()
    expect(placeFromQuery('?view=timeline&zoom=').zoom).toBeUndefined()
  })

  it('accepts the store’s older word for the Flow view', () => {
    expect(placeFromQuery('?view=metrics').view).toBe('flow')
    expect(placeFromQuery('?view=flow').view).toBe('flow')
  })

  it('drops a view this build no longer has, so an old objectives link lands on the board', () => {
    expect(placeFromQuery('?board=b-strategy&view=objectives').view).toBe('board')
  })

  it('reads the Search view’s words, and keeps ?q= an intention on every other view', () => {
    expect(placeFromQuery('?board=b-atlas&view=search&q=gateway')).toEqual({
      boardId: 'b-atlas',
      view: 'search',
      q: 'gateway',
    })
    expect(placeFromQuery('?view=search')).toEqual({ view: 'search' })
    // The old deep link still asks for a narrowed board, not the Search view.
    expect(placeFromQuery('?q=signup')).toEqual({ view: 'board' })
  })

  it('reads a Planning window and initiative kind, dropping what it does not know', () => {
    expect(placeFromQuery('?board=b-atlas&view=planning&periods=24&kind=k-bet')).toEqual({
      boardId: 'b-atlas',
      view: 'planning',
      planningWindow: 24,
      planningKindId: 'k-bet',
    })
    expect(placeFromQuery('?view=planning&periods=all').planningWindow).toBe('all')
    expect(placeFromQuery('?view=planning&periods=4').planningWindow).toBeUndefined()
    expect(placeFromQuery('?view=planning&periods=nonsense').planningWindow).toBeUndefined()
    expect(placeFromQuery('?view=planning&kind=').planningKindId).toBeUndefined()
  })

  it('reads every view the app has', () => {
    for (const name of ['dashboard', 'timeline', 'planning', 'flow', 'workmap', 'archive', 'search', 'boards', 'today', 'files']) {
      expect(placeFromQuery(`?view=${name}`).view).toBe(name)
    }
  })
})

describe('a place survives the round trip', () => {
  it('writes a query that reads back as the place it came from', () => {
    const places: Place[] = [
      place(),
      place({ view: 'timeline' }),
      place({ view: 'workmap' }),
      place({ view: 'flow', itemId: 'st-email' }),
      place({ view: 'flow', range: 4, flowId: 'f-support' }),
      place({ view: 'flow', range: 'all' }),
      place({ view: 'flow', serviceBasis: 'lead', serviceShare: 87.5 }),
      place({ boardId: 'b-strategy', view: 'boards' }),
      place({ view: 'search', q: 'gateway retry' }),
      place({ itemId: 'init-revenue' }),
    ]
    for (const p of places) {
      const back = placeFromQuery(urlQuery(p))
      // A query cannot say "no card open" — absence there means "leave it alone" — so the app's
      // own default supplies what the URL is silent about. Everything it *does* say must survive.
      expect(back.boardId).toBe(p.boardId)
      expect(back.view).toBe(p.view)
      expect(back.itemId ?? null).toBe(p.itemId)
      if (p.view === 'timeline') expect(back.zoom ?? 'normal').toBe(p.zoom ?? 'normal')
      if (p.view === 'search') expect(back.q ?? '').toBe(p.q ?? '')
    }
  })

  it('normalises a hand-written link to the same place', () => {
    // The board's flow spelled out, a legacy view name, and parameters that are not places.
    expect(placeFromQuery('?view=board&board=b-atlas&q=signup&stress=300')).toEqual({ boardId: 'b-atlas', view: 'board' })
    expect(urlQuery({ ...place(), ...placeFromQuery('?board=b-atlas&view=metrics&q=x') })).toBe('?board=b-atlas&view=flow')
  })
})
