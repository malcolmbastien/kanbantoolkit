import { expect, test, type Locator, type Page } from '@playwright/test'
import { board, pageOverflow, smallTargets, swipe } from './support'

/**
 * The board on a handheld screen: one column of a flow at a time, at a width a card can be read
 * at, the next column's edge in view. The flow comes to rest on a column, and a strip in the flow's
 * header names every column with its count, marks the one in view and takes a reader to any other.
 * Mini stays the whole flow at a glance, and a wide window is the board it was.
 */

const STORE_KEY = 'kanbantoolkit-state-v3'
type Level = 'mini' | 'compact' | 'summary' | 'full'

const cardsFlow = (page: Page) => page.locator('section[data-flow-name="Cards"]')
const cardsScroller = (page: Page) => cardsFlow(page).locator('[data-flow-scroll]')
const cardsColumns = (page: Page) => cardsScroller(page).locator('[data-column-id]')
const strip = (page: Page, flow = 'Cards') => page.locator(`nav[aria-label="Columns of ${flow}"]`)
const stripButton = (page: Page, name: string) =>
  strip(page).getByRole('button').filter({ has: page.locator('[data-strip-name]', { hasText: new RegExp(`^${name}$`) }) })

/** Open a board at a level of detail, written into the stored workspace before the board loads. */
async function openAt(page: Page, level: Level, id = 'b-atlas'): Promise<void> {
  await page.goto(board(id))
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await page.evaluate(
    ({ key, id, level }) => {
      const stored = JSON.parse(localStorage.getItem(key)!)
      stored.state.boardDetail = { ...stored.state.boardDetail, [id]: level }
      localStorage.setItem(key, JSON.stringify(stored))
    },
    { key: STORE_KEY, id, level },
  )
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await page.waitForLoadState('networkidle')
}

/** Wait until a scroller has stopped moving: the same scroll position over several frames. */
async function settled(scroller: Locator): Promise<void> {
  await scroller.evaluate(
    (el) =>
      new Promise<void>((resolve) => {
        let last = el.scrollLeft
        let still = 0
        const tick = () => {
          if (el.scrollLeft === last) still += 1
          else {
            still = 0
            last = el.scrollLeft
          }
          if (still >= 8) resolve()
          else requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      }),
  )
}

/** Where each column's left edge sits from its scroller's left edge, by column id. */
async function offsets(scroller: Locator): Promise<Array<{ id: string; left: number; right: number }>> {
  return scroller.evaluate((el) => {
    const port = el.getBoundingClientRect()
    return [...el.querySelectorAll<HTMLElement>('[data-column-id]')].map((column) => {
      const box = column.getBoundingClientRect()
      return { id: column.dataset.columnId!, left: box.left - port.left, right: box.right - port.left }
    })
  })
}

test('a column is readable', async ({ page }) => {
  await openAt(page, 'summary')
  const first = (await cardsColumns(page).nth(0).boundingBox())!
  expect(first.width).toBeGreaterThanOrEqual(300)
  expect(first.width).toBeLessThanOrEqual(352)
  const second = (await cardsColumns(page).nth(1).boundingBox())!
  expect(second.x, 'the next column’s edge is in view').toBeLessThan(390)
})

test('the board opens at its top', async ({ page }) => {
  // The strips arrive a render after the flows; the board must not scroll to make room for them.
  await openAt(page, 'summary')
  await page.waitForTimeout(500)
  expect(await page.locator('[data-board-scroll]').evaluate((el) => el.scrollTop)).toBe(0)
})

test('the initiatives flow pages too', async ({ page }) => {
  await openAt(page, 'summary')
  const first = (await page.locator('[data-workflow="initiatives"] [data-column-id]').first().boundingBox())!
  expect(first.width).toBeGreaterThanOrEqual(300)
  await expect(page.locator('[data-workflow="initiatives"]')).toHaveAttribute('data-flow-scroll', /.+/)
  await expect(strip(page, 'Initiatives workflow')).toBeVisible()
})

test('the strip names the columns', async ({ page }) => {
  await openAt(page, 'summary')
  // Atlas splits In Progress into Dev and Test: the strip lists the places a reader pages through.
  const buttons = strip(page).getByRole('button')
  await expect(buttons).toHaveCount(5)
  expect(await strip(page).locator('[data-strip-name]').allTextContents()).toEqual([
    'Backlog',
    'Not Started',
    'In Progress › Dev',
    'In Progress › Test',
    'Done',
  ])
  // Each count is the column's own, as its header says it.
  const headerCounts = await cardsColumns(page).evaluateAll((columns) =>
    columns.map((column) => column.querySelector('[data-lane-count]')?.textContent?.trim() ?? ''),
  )
  expect(await strip(page).locator('[data-strip-count]').allTextContents()).toEqual(headerCounts)
  await expect(stripButton(page, 'Backlog')).toHaveAttribute('aria-current', 'true')
  await expect(strip(page).locator('[aria-current="true"]')).toHaveCount(1)
})

test('jumping to a column', async ({ page }) => {
  await openAt(page, 'summary')
  await stripButton(page, 'Done').tap()
  await settled(cardsScroller(page))
  const doneId = await cardsColumns(page).last().getAttribute('data-column-id')
  const done = (await offsets(cardsScroller(page))).find((c) => c.id === doneId)!
  expect(Math.abs(done.left)).toBeLessThanOrEqual(12)
  await expect(stripButton(page, 'Done')).toHaveAttribute('aria-current', 'true')
  await expect(stripButton(page, 'Backlog')).not.toHaveAttribute('aria-current', 'true')
})

test('swiping comes to rest on a column', async ({ page }) => {
  await openAt(page, 'summary')
  // On the column's own header, not on a card: a card's swipe is a later task's business.
  const header = (await cardsColumns(page).nth(0).locator('[data-lane-header] [title]').first().boundingBox())!
  const y = header.y + header.height / 2
  await swipe(page, { x: 300, y }, { x: 100, y })
  await settled(cardsScroller(page))
  const columns = await offsets(cardsScroller(page))
  const resting = columns.find((c) => Math.abs(c.left) <= 12)
  expect(resting, `a column at the left edge: ${JSON.stringify(columns)}`).toBeTruthy()
  expect(await cardsScroller(page).evaluate((el) => el.scrollLeft), 'the swipe moved the flow').toBeGreaterThan(0)
  const index = columns.findIndex((c) => c.id === resting!.id)
  await expect(strip(page).getByRole('button').nth(index)).toHaveAttribute('aria-current', 'true')
})

test('a column over its limit', async ({ page }) => {
  await openAt(page, 'summary')
  const notStarted = stripButton(page, 'Not Started')
  await expect(notStarted).toHaveAttribute('data-wip', 'over')
  await expect(notStarted.locator('[data-strip-count]')).toHaveText('2/1')
  // Said by more than colour: the hazard mark, and the words for a reader who cannot see either.
  await expect(notStarted.locator('[data-wip-mark]')).toBeVisible()
  await expect(notStarted).toHaveAccessibleName(/over its limit/)
})

test('a flow that is not four plain columns', async ({ page }) => {
  await openAt(page, 'summary')
  // Not Started in two, In Progress in three, Done in two: eight columns, one of them folded.
  const expected = await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key)!)
    const state = stored.state as {
      flows: Array<{ id: string; boardId: string; kind: string; name: string }>
      lanes: Array<{ id: string; boardId: string; parentId: string | null; order: number; name: string; flowId: string; orientation?: string; stage?: string; wipLimit?: number }>
      placements: Array<{ itemId: string; boardId: string; laneId: string }>
      collapsedLanes: Record<string, boolean>
    }
    const flow = state.flows.find((f) => f.boardId === 'b-atlas' && f.name === 'Cards')!
    const root = state.lanes.find((l) => l.flowId === flow.id && l.parentId === null)!
    const tops = state.lanes.filter((l) => l.parentId === root.id).sort((a, b) => a.order - b.order)
    const topIds = new Set(tops.map((l) => l.id))
    // Start from four plain columns: anything below them goes, and its cards move up to them.
    const below = state.lanes.filter((l) => l.flowId === flow.id && l.parentId !== null && !topIds.has(l.id))
    const topOf = (id: string): string => {
      let lane = state.lanes.find((l) => l.id === id)!
      while (lane.parentId && !topIds.has(lane.id)) lane = state.lanes.find((l) => l.id === lane.parentId)!
      return lane.id
    }
    for (const p of state.placements) if (p.boardId === 'b-atlas' && below.some((l) => l.id === p.laneId)) p.laneId = topOf(p.laneId)
    state.lanes = state.lanes.filter((l) => !below.includes(l))
    const splits: Record<string, string[]> = {
      notStarted: ['Refining', 'Ready'],
      inProgress: ['Building', 'Reviewing', 'Testing'],
      done: ['Accepted', 'Released'],
    }
    const names: string[] = []
    let folded = ''
    for (const top of tops) {
      const parts = splits[top.stage ?? '']
      top.wipLimit = undefined
      if (!parts) {
        names.push(top.name)
        continue
      }
      top.orientation = 'columns'
      parts.forEach((name, order) => {
        const id = `${top.id}-${name.toLowerCase()}`
        state.lanes.push({ id, boardId: 'b-atlas', parentId: top.id, order, name, flowId: flow.id })
        names.push(`${top.name} › ${name}`)
        if (name === 'Reviewing') folded = id
      })
      for (const p of state.placements) if (p.boardId === 'b-atlas' && p.laneId === top.id) p.laneId = `${top.id}-${parts[0].toLowerCase()}`
    }
    state.collapsedLanes = { ...state.collapsedLanes, [folded]: true }
    localStorage.setItem(key, JSON.stringify(stored))
    return { names, folded }
  }, STORE_KEY)
  await page.reload()
  await expect(strip(page)).toBeVisible()
  await page.waitForLoadState('networkidle')

  expect(await strip(page).locator('[data-strip-name]').allTextContents()).toEqual(expected.names)
  expect(await offsets(cardsScroller(page)).then((c) => c.map((x) => x.id).length)).toBe(8)

  // The folded column stays a rail: it is listed, it is not a page.
  const rail = (await cardsScroller(page).locator(`[data-column-id="${expected.folded}"]`).boundingBox())!
  expect(rail.width).toBeLessThan(60)

  // The last column can be reached, and comes into view whole.
  const last = expected.names[expected.names.length - 1]
  await stripButton(page, last).tap()
  await settled(cardsScroller(page))
  const width = await cardsScroller(page).evaluate((el) => el.clientWidth)
  const end = (await offsets(cardsScroller(page))).at(-1)!
  expect(end.left).toBeGreaterThanOrEqual(-1)
  expect(end.right).toBeLessThanOrEqual(width + 1)
  await expect(stripButton(page, last)).toHaveAttribute('aria-current', 'true')

  // Tapping the folded column's name opens it, and takes the reader there.
  await stripButton(page, 'In Progress › Reviewing').tap()
  await settled(cardsScroller(page))
  const opened = (await offsets(cardsScroller(page))).find((c) => c.id === expected.folded)!
  expect(opened.right - opened.left).toBeGreaterThanOrEqual(300)
  expect(Math.abs(opened.left)).toBeLessThanOrEqual(12)
})

test('long names', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await openAt(page, 'summary')
  const name = 'Waiting for the customer to sign the form'.slice(0, 40)
  const title = ('Reconcile the quarterly invoice export with the ledger before the auditors arrive, ' as string).repeat(3).slice(0, 200)
  expect(name.length).toBe(40)
  expect(title.length).toBe(200)
  const cardId = await page.evaluate(
    ({ key, name, title }) => {
      const stored = JSON.parse(localStorage.getItem(key)!)
      const state = stored.state
      const flow = state.flows.find((f: { boardId: string; name: string }) => f.boardId === 'b-atlas' && f.name === 'Cards')
      const backlog = state.lanes.find((l: { flowId: string; stage?: string }) => l.flowId === flow.id && l.stage === 'backlog')
      backlog.name = name
      const placement = state.placements.find((p: { boardId: string; laneId: string }) => p.boardId === 'b-atlas' && p.laneId === backlog.id)
      state.items.find((i: { id: string }) => i.id === placement.itemId).title = title
      localStorage.setItem(key, JSON.stringify(stored))
      return placement.itemId as string
    },
    { key: STORE_KEY, name, title },
  )
  await page.reload()
  await expect(cardsScroller(page)).toBeVisible()
  await page.waitForLoadState('networkidle')

  expect(await pageOverflow(page)).toBeLessThanOrEqual(0)
  const header = cardsColumns(page).first().locator('[data-lane-header]').first()
  const label = header.locator(`[title="${name}"]`)
  const reading = await label.evaluate((el) => ({
    overflow: getComputedStyle(el).textOverflow,
    lineHeight: parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.2,
    height: el.getBoundingClientRect().height,
  }))
  expect(reading.overflow).toBe('ellipsis')
  expect(reading.height, 'one line').toBeLessThan(reading.lineHeight * 1.5)
  // The header's controls are still on it.
  const headerBox = (await header.boundingBox())!
  const count = (await header.locator('[data-lane-count]').boundingBox())!
  expect(count.x + count.width).toBeLessThanOrEqual(headerBox.x + headerBox.width + 0.5)

  const card = page.locator(`[data-card-id="${cardId}"]`)
  const cardBox = (await card.boundingBox())!
  const titleBox = (await card.getByText(title.slice(0, 30)).first().boundingBox())!
  expect(titleBox.x + titleBox.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 0.5)
  expect(titleBox.height, 'the title wraps').toBeGreaterThan(30)
})

test('mini is the overview', async ({ page }) => {
  await openAt(page, 'mini')
  // Atlas's Support flow has four plain columns: all four in the window at once.
  const support = page.locator('section[data-flow-name="Support"] [data-flow-scroll] [data-column-id]')
  await expect(support).toHaveCount(4)
  for (const box of await support.evaluateAll((columns) => columns.map((c) => c.getBoundingClientRect().toJSON()))) {
    expect(box.left).toBeGreaterThanOrEqual(0)
    expect(box.right).toBeLessThanOrEqual(390)
  }
  // Its Cards flow has five (In Progress in two halves): they share the width, each at least 4.5rem,
  // and the flow scrolls sideways only by what they cannot fit.
  await expect(cardsColumns(page)).toHaveCount(5)
  for (const width of await cardsColumns(page).evaluateAll((columns) => columns.map((c) => c.getBoundingClientRect().width))) {
    expect(width).toBeGreaterThanOrEqual(72 - 0.5)
    expect(width).toBeLessThan(176)
  }
  expect(await cardsScroller(page).evaluate((el) => getComputedStyle(el).scrollSnapType)).toBe('none')
  await expect(page.locator('[data-column-strip]')).toHaveCount(0)
  // Every name is said in full: a name cut to its first letter names nothing.
  const names = await page.locator('[data-board-scroll] [data-flow-scroll] [data-lane-header] [title]').evaluateAll((els) =>
    // The name is the span that says what its title says.
    els
      .filter((el) => el.tagName === 'SPAN' && el.textContent === el.getAttribute('title'))
      .map((el) => ({
        name: el.textContent,
        wide: el.scrollWidth - el.clientWidth,
        tall: el.scrollHeight - el.clientHeight,
      })),
  )
  expect(names.map((n) => n.name)).toEqual(expect.arrayContaining(['Backlog', 'Not Started', 'In Progress', 'Done', 'Dev', 'Test']))
  for (const n of names) {
    expect(n.wide, `${n.name} fits its width`).toBeLessThanOrEqual(0)
    expect(n.tall, `${n.name} fits its height`).toBeLessThanOrEqual(0)
  }
  // A column over its limit says so without a taller header than its neighbours need.
  const heights = await cardsColumns(page).evaluateAll((columns) =>
    columns.map((c) => {
      const header = c.querySelector('[data-lane-header]')!
      return { over: header.getAttribute('data-wip') === 'over', height: header.getBoundingClientRect().height }
    }),
  )
  expect(heights.some((h) => h.over), 'Atlas has a column over its limit').toBe(true)
  const tallest = Math.max(...heights.filter((h) => !h.over).map((h) => h.height))
  for (const h of heights.filter((h) => h.over)) expect(h.height).toBeLessThanOrEqual(tallest + 0.5)
  // And Support's four columns are all still in the window.
  for (const box of await support.evaluateAll((columns) => columns.map((c) => c.getBoundingClientRect().toJSON()))) {
    expect(box.left).toBeGreaterThanOrEqual(0)
    expect(box.right).toBeLessThanOrEqual(390)
  }
})

test('a column split into rows, one of them split into columns', async ({ page }) => {
  await openAt(page, 'summary')
  // In Progress runs Expedite above Standard, and Standard is Dev beside Test. In Progress is one
  // page: the strip lists it once, and what is inside it can still be reached.
  const { cardId } = await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key)!)
    const state = stored.state as {
      flows: Array<{ id: string; boardId: string; name: string }>
      lanes: Array<{ id: string; boardId: string; parentId: string | null; order: number; name: string; flowId: string; orientation?: string; stage?: string; wipLimit?: number }>
      placements: Array<{ itemId: string; boardId: string; laneId: string }>
    }
    const flow = state.flows.find((f) => f.boardId === 'b-atlas' && f.name === 'Cards')!
    const root = state.lanes.find((l) => l.flowId === flow.id && l.parentId === null)!
    const doing = state.lanes.find((l) => l.parentId === root.id && l.stage === 'inProgress')!
    const below = state.lanes.filter((l) => l.parentId === doing.id)
    const belowIds = new Set(below.map((l) => l.id))
    state.lanes = state.lanes.filter((l) => !belowIds.has(l.id))
    doing.orientation = 'rows'
    doing.wipLimit = undefined
    const add = (id: string, parentId: string, order: number, name: string, orientation?: string) =>
      state.lanes.push({ id, boardId: 'b-atlas', parentId, order, name, flowId: flow.id, ...(orientation ? { orientation } : {}) })
    add('rx-expedite', doing.id, 0, 'Expedite')
    add('rx-standard', doing.id, 1, 'Standard', 'columns')
    add('rx-dev', 'rx-standard', 0, 'Dev')
    add('rx-test', 'rx-standard', 1, 'Test')
    let moved = ''
    for (const p of state.placements) {
      if (p.boardId !== 'b-atlas' || !belowIds.has(p.laneId)) continue
      p.laneId = moved ? 'rx-dev' : 'rx-test'
      moved ||= p.itemId
    }
    localStorage.setItem(key, JSON.stringify(stored))
    return { cardId: moved }
  }, STORE_KEY)
  expect(cardId).not.toBe('')
  await page.reload()
  await expect(strip(page)).toBeVisible()
  await page.waitForLoadState('networkidle')

  // One rule: the strip's entries are the flow's columns, in order and in number.
  const listed = await strip(page).getByRole('button').evaluateAll((els) => els.map((el) => el.getAttribute('data-strip-id')))
  const drawn = await cardsColumns(page).evaluateAll((els) => els.map((el) => el.getAttribute('data-column-id')))
  expect(drawn).toEqual(listed)
  expect(await strip(page).locator('[data-strip-name]').allTextContents()).toEqual(['Backlog', 'Not Started', 'In Progress', 'Done'])

  // The card in the inner split's last sub-column comes into view and answers a tap.
  await stripButton(page, 'In Progress').tap()
  await settled(cardsScroller(page))
  const card = page.locator(`[data-card-id="${cardId}"]`)
  await card.scrollIntoViewIfNeeded()
  await settled(cardsScroller(page))
  const box = (await card.boundingBox())!
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(390 + 0.5)
  const hit = await page.evaluate(
    ({ x, y }) => document.elementFromPoint(x, y)?.closest('[data-card-id]')?.getAttribute('data-card-id'),
    { x: box.x + 12, y: box.y + 12 },
  )
  expect(hit, 'nothing covers the card').toBe(cardId)
  await card.tap({ position: { x: 12, y: 12 } })
  await expect(page.getByRole('dialog', { name: /^Card details:/ })).toBeVisible()
})

test('a phone on its side', async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 })
  await openAt(page, 'summary')
  const first = (await cardsColumns(page).nth(0).boundingBox())!
  expect(Math.round(first.width)).toBe(352)
  const width = await cardsScroller(page).evaluate((el) => el.clientWidth)
  const columns = await offsets(cardsScroller(page))
  expect(columns.filter((c) => c.left >= -1 && c.right <= width + 1).length).toBeGreaterThanOrEqual(2)
})

test('targets', async ({ page }) => {
  await openAt(page, 'summary')
  expect(await smallTargets(page, { within: '[data-board-scroll]' })).toEqual([])
  await openAt(page, 'mini')
  expect(await smallTargets(page, { within: '[data-board-scroll]' })).toEqual([])
})

test('a wide window', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await openAt(page, 'summary')
  await expect(page.locator('[data-column-strip]')).toHaveCount(0)
  expect(await cardsScroller(page).evaluate((el) => getComputedStyle(el).scrollSnapType)).toBe('none')

  // A folded column is the 36px rail it was before phones were thought of, in either flow.
  const folded = await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key)!)
    const state = stored.state as {
      flows: Array<{ id: string; boardId: string; kind: string; name: string }>
      lanes: Array<{ id: string; parentId: string | null; flowId: string; stage?: string }>
      collapsedLanes: Record<string, boolean>
    }
    const backlogOf = (flowId: string) => {
      const root = state.lanes.find((l) => l.flowId === flowId && l.parentId === null)!
      return state.lanes.find((l) => l.parentId === root.id && l.stage === 'backlog')!.id
    }
    const cards = backlogOf(state.flows.find((f) => f.boardId === 'b-atlas' && f.name === 'Cards')!.id)
    const initiatives = backlogOf(state.flows.find((f) => f.boardId === 'b-atlas' && f.kind === 'initiatives')!.id)
    state.collapsedLanes = { ...state.collapsedLanes, [cards]: true, [initiatives]: true }
    localStorage.setItem(key, JSON.stringify(stored))
    return { cards, initiatives }
  }, STORE_KEY)
  await page.reload()
  await expect(cardsScroller(page)).toBeVisible()
  await page.waitForLoadState('networkidle')
  expect((await page.locator(`[data-column-id="${folded.cards}"]`).boundingBox())!.width).toBe(36)
  expect((await page.locator(`[data-workflow="initiatives"] [data-column-id="${folded.initiatives}"]`).boundingBox())!.width).toBe(36)
})
