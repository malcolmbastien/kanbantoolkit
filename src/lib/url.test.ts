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
    // The Flow section is part of the reading; the default Cycle time section is left out.
    expect(urlQuery(place({ view: 'flow', flowSection: 'cycle' }))).toBe('?board=b-atlas&view=flow')
    expect(urlQuery(place({ view: 'flow', flowSection: 'wip' }))).toBe('?board=b-atlas&view=flow&section=wip')
    expect(urlQuery(place({ view: 'flow', flowSection: 'delivery' }))).toBe(
      '?board=b-atlas&view=flow&section=delivery',
    )
    // A window, a flow and a type mean nothing on a board's own flow or on another view: one place,
    // one URL.
    expect(urlQuery(place({ range: 4 }))).toBe('?board=b-atlas')
    expect(urlQuery(place({ view: 'timeline', flowId: 'f-support', typeId: 't-bug' }))).toBe(
      '?board=b-atlas&view=timeline',
    )
  })

  it('writes the Timeline’s scale, but not the default, and only for the Timeline', () => {
    expect(urlQuery(place({ view: 'timeline', scale: 'week' }))).toBe('?board=b-atlas&view=timeline&scale=week')
    expect(urlQuery(place({ view: 'timeline', scale: 'year' }))).toBe('?board=b-atlas&view=timeline&scale=year')
    // The default is what a link without the parameter already means.
    expect(urlQuery(place({ view: 'timeline', scale: 'day' }))).toBe('?board=b-atlas&view=timeline')
    // A scale means nothing on another view: one place, one URL.
    expect(urlQuery(place({ scale: 'week' }))).toBe('?board=b-atlas')
    expect(urlQuery(place({ view: 'dashboard', scale: 'week' }))).toBe('?board=b-atlas&view=dashboard')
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
    expect(urlQuery(place({ view: 'planning', planningWindow: 6 }))).toBe('?board=b-atlas&view=planning&months=6')
    expect(urlQuery(place({ view: 'planning', planningWindow: 'all' }))).toBe('?board=b-atlas&view=planning&months=all')
    expect(urlQuery(place({ view: 'planning', planningCategoryId: 'c-bet' }))).toBe(
      '?board=b-atlas&view=planning&category=c-bet',
    )
    expect(urlQuery(place({ view: 'planning', planningWindow: 24, planningCategoryId: 'c-bet' }))).toBe(
      '?board=b-atlas&view=planning&months=24&category=c-bet',
    )
    expect(urlQuery(place({ view: 'planning', planningSection: 'plan' }))).toBe('?board=b-atlas&view=planning')
    expect(urlQuery(place({ view: 'planning', planningSection: 'open' }))).toBe(
      '?board=b-atlas&view=planning&section=open',
    )
    expect(urlQuery(place({ view: 'planning', planningSection: 'history' }))).toBe(
      '?board=b-atlas&view=planning&section=history',
    )
    // Planning's parts mean nothing on another view.
    expect(urlQuery(place({ planningWindow: 6, planningCategoryId: 'c-bet' }))).toBe('?board=b-atlas')
  })

  it('says nothing at all for a place with no board', () => {
    expect(urlQuery(place({ boardId: '' }))).toBe('')
  })

  it('writes workspace views without a board, and the plain home as /app', () => {
    expect(urlQuery(place({ view: 'boards' }))).toBe('')
    expect(urlQuery(place({ view: 'boards', boardId: 'b-strategy' }))).toBe('')
    expect(urlQuery(place({ view: 'boards', homeCategoryId: 'cat-engineering' }))).toBe('?category=cat-engineering')
    expect(urlQuery(place({ view: 'boards', tab: 'templates' }))).toBe('?tab=templates')
    expect(urlQuery(place({ view: 'today' }))).toBe('?view=today')
    expect(urlQuery(place({ view: 'files' }))).toBe('?view=files')
    expect(urlQuery(place({ view: 'admin' }))).toBe('?view=admin')
    expect(urlQuery(place({ view: 'admin', boardId: 'b-atlas' }))).toBe('?view=admin')
  })

  it('writes one URL per place — no two places share one, no one place has two', () => {
    const places: Place[] = [
      place(),
      place({ view: 'dashboard' }),
      place({ view: 'timeline' }),
      place({ view: 'flow' }),
      place({ view: 'flow', range: 4 }),
      place({ view: 'flow', range: 'all' }),
      place({ view: 'timeline', scale: 'week' }),
      place({ view: 'timeline', scale: 'year' }),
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

  it('reads a Flow section and drops one it does not know', () => {
    expect(placeFromQuery('?board=b-atlas&view=flow&section=wip').flowSection).toBe('wip')
    expect(placeFromQuery('?view=flow&section=cycle').flowSection).toBe('cycle')
    expect(placeFromQuery('?view=flow&section=delivery').flowSection).toBe('delivery')
    expect(placeFromQuery('?view=flow&section=nonsense').flowSection).toBeUndefined()
  })

  it('reads a Timeline scale, dropping the ones it does not know and mapping old zoom links', () => {
    expect(placeFromQuery('?board=b-atlas&view=timeline&scale=quarter')).toEqual({
      boardId: 'b-atlas',
      view: 'timeline',
      scale: 'quarter',
    })
    expect(placeFromQuery('?view=timeline&scale=week').scale).toBe('week')
    expect(placeFromQuery('?view=timeline&scale=year').scale).toBe('year')
    expect(placeFromQuery('?view=timeline&scale=normal').scale).toBeUndefined()
    expect(placeFromQuery('?view=timeline&scale=28').scale).toBeUndefined()
    expect(placeFromQuery('?view=timeline&scale=').scale).toBeUndefined()
    expect(placeFromQuery('?view=timeline&zoom=compact').scale).toBe('week')
    expect(placeFromQuery('?view=timeline&zoom=wide').scale).toBe('day')
    expect(placeFromQuery('?view=timeline&zoom=year').scale).toBeUndefined()
  })

  it('reads and writes timeline grouping, filters, columns and dependency visibility', () => {
    const query = urlQuery(
      place({
        view: 'timeline',
        scale: 'week',
        timelineGrouping: 'stage',
        timelineSort: 'title',
        timelineQuery: 'invoice',
        timelineOwnerId: 'u-1',
        timelineBoard: 'Team Atlas',
        timelineStage: 'inProgress',
        timelinePriority: 'high',
        timelineTypeId: 't-story',
        timelineCategoryId: 'c-bet',
        timelineTagId: 'tag-security',
        timelineWarningsOnly: true,
        timelineHideDone: true,
        timelineShowDependencies: false,
        timelineConflictsOnly: true,
        timelineCriticalPath: true,
        timelineWeekdays: true,
        timelineColourBy: 'health',
        timelineColumns: ['dates', 'owner'],
        timelineGroupState: { 'init-billing': false, 'group:stage:s:done': true },
        timelineManualOrder: ['st-a', 'st-b'],
      }),
    )
    expect(query).toContain('scale=week')
    expect(query).toContain('tlgroup=stage')
    expect(query).toContain('tlsort=title')
    expect(query).toContain('tlq=invoice')
    expect(query).toContain('tlowner=u-1')
    expect(query).toContain('tlboard=Team+Atlas')
    expect(query).toContain('tlstage=inProgress')
    expect(query).toContain('tlpriority=high')
    expect(query).toContain('tltype=t-story')
    expect(query).toContain('tlcategory=c-bet')
    expect(query).toContain('tltag=tag-security')
    expect(query).toContain('tlwarn=1')
    expect(query).toContain('tldone=1')
    expect(query).toContain('tldeps=off')
    expect(query).toContain('tlconflict=1')
    expect(query).toContain('tlcritical=1')
    expect(query).toContain('tlweekdays=1')
    expect(query).toContain('tlcolor=health')
    expect(query).toContain('tlcols=dates%2Cowner')
    expect(query).toContain('tlclosed=group%3Astage%3As%3Adone')
    expect(query).toContain('tlopen=init-billing')
    expect(query).toContain('tlorder=st-a&tlorder=st-b')
    const back = placeFromQuery(query)
    expect(back).toMatchObject({
      view: 'timeline',
      scale: 'week',
      timelineGrouping: 'stage',
      timelineSort: 'title',
      timelineQuery: 'invoice',
      timelineOwnerId: 'u-1',
      timelineBoard: 'Team Atlas',
      timelineStage: 'inProgress',
      timelinePriority: 'high',
      timelineTypeId: 't-story',
      timelineTagId: 'tag-security',
      timelineWarningsOnly: true,
      timelineHideDone: true,
      timelineShowDependencies: false,
      timelineConflictsOnly: true,
      timelineCriticalPath: true,
      timelineWeekdays: true,
      timelineColourBy: 'health',
      timelineColumns: ['dates', 'owner'],
      timelineGroupState: { 'init-billing': false, 'group:stage:s:done': true },
      timelineManualOrder: ['st-a', 'st-b'],
    })
    // Defaults stay out of the URL; junk values are dropped.
    expect(
      urlQuery(
        place({
          view: 'timeline',
          timelineGrouping: 'hierarchy',
          timelineSort: 'start',
          timelineShowDependencies: true,
          timelineConflictsOnly: false,
          timelineCriticalPath: false,
          timelineWeekdays: false,
          timelineColourBy: 'stage',
        }),
      ),
    ).toBe(
      '?board=b-atlas&view=timeline',
    )
    expect(placeFromQuery('?view=timeline&tlgroup=nope&tlsort=nope&tlstage=nope&tlpriority=nope&tldeps=1&tlcolor=nope&tlcols=nope&tlclosed=&tlopen=')).toMatchObject({
      view: 'timeline',
    })
    expect(placeFromQuery('?view=timeline&tlgroup=nope').timelineGrouping).toBeUndefined()
  })

  it('drops prototype keys from timeline group state links', () => {
    const place = placeFromQuery('?view=timeline&tlopen=__proto__&tlclosed=constructor&tlopen=init-billing')
    expect(place.timelineGroupState).toEqual({ 'init-billing': false })
    expect(Object.getPrototypeOf(place.timelineGroupState!)).toBe(Object.prototype)
    expect(({} as Record<string, unknown>).polluted).toBeUndefined()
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

  it('reads a Planning window and initiative category, dropping what it does not know', () => {
    expect(placeFromQuery('?board=b-atlas&view=planning&months=24&category=c-bet')).toEqual({
      boardId: 'b-atlas',
      view: 'planning',
      planningWindow: 24,
      planningCategoryId: 'c-bet',
    })
    // An old kind link still names the category.
    expect(placeFromQuery('?view=planning&kind=c-legacy').planningCategoryId).toBe('c-legacy')
    expect(placeFromQuery('?view=planning&months=all').planningWindow).toBe('all')
    // Old periods= links still read as months; the canonical link writes months=.
    expect(placeFromQuery('?view=planning&periods=6').planningWindow).toBe(6)
    expect(placeFromQuery('?view=planning&months=4').planningWindow).toBeUndefined()
    expect(placeFromQuery('?view=planning&months=nonsense').planningWindow).toBeUndefined()
  })

  it('reads a Planning section only on Planning and drops one it does not know', () => {
    expect(placeFromQuery('?board=b-atlas&view=planning&section=open').planningSection).toBe('open')
    expect(placeFromQuery('?view=planning&section=history').planningSection).toBe('history')
    expect(placeFromQuery('?view=planning&section=wip').planningSection).toBeUndefined()
    expect(placeFromQuery('?view=flow&section=open').flowSection).toBeUndefined()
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
      if (p.view === 'boards') expect(back.boardId).toBeUndefined()
      else expect(back.boardId).toBe(p.boardId)
      expect(back.view).toBe(p.view)
      expect(back.itemId ?? null).toBe(p.itemId)
      if (p.view === 'timeline') expect(back.scale ?? 'day').toBe(p.scale ?? 'day')
      if (p.view === 'search') expect(back.q ?? '').toBe(p.q ?? '')
    }
  })

  it('normalises a hand-written link to the same place', () => {
    // The board's flow spelled out, a legacy view name, and parameters that are not places.
    expect(placeFromQuery('?view=board&board=b-atlas&q=signup&stress=300')).toEqual({ boardId: 'b-atlas', view: 'board' })
    expect(urlQuery({ ...place(), ...placeFromQuery('?board=b-atlas&view=metrics&q=x') })).toBe('?board=b-atlas&view=flow')
  })
})
