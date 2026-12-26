import { expect, test } from '@playwright/test'
import { cardsIn, dropAbove, dropAtEnd, dropBelow, lane, openBoard } from './support'

/**
 * The one gesture the board is built around. What is asserted is the *position*, not just the
 * lane: a drop that lands somewhere else is the difference between a board and a pile.
 */
test('a card dragged to another lane lands above the card it was dropped above', async ({ page }) => {
  await openBoard(page)
  const backlog = await cardsIn(page, 'Backlog')
  const target = await cardsIn(page, 'Not Started')
  const [moved] = backlog

  await dropAbove(page, moved, target[0])

  await expect.poll(() => cardsIn(page, 'Not Started')).toEqual([moved, ...target])
  await expect.poll(() => cardsIn(page, 'Backlog')).toEqual(backlog.slice(1))
})

test('a wide card leaving a column does not change the column widths mid-drag', async ({ page }) => {
  await openBoard(page)
  const flow = page.locator('[data-flow-band]').first().locator('[data-workflow="cards"]')
  // Every column of the flow, at every depth: the Dev cell that holds this card is nested inside
  // the In Progress column, and it is the one that shrinks when the card leaves.
  const columns = flow.locator('[data-lane-col]')
  const widths = () =>
    columns.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().width))
  const before = await widths()

  // The Dev column is wider than its neighbours because this card is its widest content.
  const card = page.locator('[data-card-id="st-enterprise-sso"]')
  const target = lane(page, 'Backlog')
  const cardBox = (await card.boundingBox())!
  const targetBox = (await target.boundingBox())!
  await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 18)
  await page.mouse.down()
  await page.mouse.move(cardBox.x + cardBox.width / 2 + 20, cardBox.y + 24, { steps: 5 })
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height - 10, { steps: 12 })

  await expect(page.locator('[data-drag-layer]')).toHaveCount(1)
  const during = await widths()
  expect(during).toHaveLength(before.length)
  during.forEach((width, i) => expect(width).toBeCloseTo(before[i], 0))

  // The gesture still does what it says: the card lands where it was aimed.
  await page.mouse.up()
  await expect.poll(() => cardsIn(page, 'Backlog')).toContain('st-enterprise-sso')
})

test('starting a drag does not make the flow scroll sideways', async ({ page }) => {
  await openBoard(page)
  const flow = page.locator('[data-flow-band]').first().locator('[data-workflow="cards"]')
  const scroller = flow.locator('[data-flow-scroll]')
  const fits = () =>
    scroller.evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth }))
  const before = await fits()
  expect(before.scroll).toBeLessThanOrEqual(before.client)

  const card = page.locator('[data-card-id="st-usage-billing"]')
  const box = (await card.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + 18)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 20, box.y + 24, { steps: 5 })
  await expect(page.locator('[data-drag-layer]')).toHaveCount(1)
  const during = await fits()
  expect(during.scroll).toBeLessThanOrEqual(during.client)
  await page.mouse.up()
})

test('a workflow holds its starting height while a card is in the air', async ({ page }) => {
  await openBoard(page)
  const flow = page.locator('[data-flow-band]').first().locator('[data-workflow="cards"]')
  const grid = flow.locator('[data-lane-grid]')
  const before = (await flow.boundingBox())!.height
  const gridBefore = (await grid.boundingBox())!.height
  const laneBefore = (await lane(page, 'Done').boundingBox())!.height
  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  const target = lane(page, 'Done')
  const cardBox = (await card.boundingBox())!
  const targetBox = (await target.boundingBox())!

  await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 18)
  await page.mouse.down()
  await page.mouse.move(cardBox.x + cardBox.width / 2 + 20, cardBox.y + 24, { steps: 5 })
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height - 10, { steps: 12 })

  await expect(page.locator('[data-drag-layer]')).toHaveCount(1)
  // The row of columns is pinned, so the tallest column — and the lane in it — keeps the shape
  // the drop is aimed at. Only the outer workflow can be measured afterwards.
  const minHeight = await grid.evaluate((el) => (el as HTMLElement).style.minHeight)
  expect(Number.parseFloat(minHeight)).toBeCloseTo(gridBefore, 0)
  expect((await flow.boundingBox())!.height).toBeGreaterThanOrEqual(before - 1)
  expect((await lane(page, 'Done').boundingBox())!.height).toBeCloseTo(laneBefore, 0)

  await page.mouse.up()
  await expect.poll(() => grid.evaluate((el) => (el as HTMLElement).style.minHeight)).toBe('')
})

test('split container headers share the top-level stage tone and refuse drops while leaf cells accept them', async ({ page }) => {
  await openBoard(page)
  await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key)!)
    const state = stored.state as {
      flows: Array<{ id: string; boardId: string; name: string }>
      lanes: Array<{
        id: string
        boardId: string
        parentId: string | null
        order: number
        name: string
        flowId: string
        stage?: string
        orientation?: string
        wipLimit?: number
      }>
      placements: Array<{ itemId: string; boardId: string; laneId: string }>
    }
    const flow = state.flows.find((entry) => entry.boardId === 'b-atlas' && entry.name === 'Cards')!
    const notStarted = state.lanes.find((lane) => lane.flowId === flow.id && lane.stage === 'notStarted')!
    const oldKids = state.lanes.filter((lane) => lane.parentId === notStarted.id).map((lane) => lane.id)
    state.lanes = state.lanes.filter((lane) => !oldKids.includes(lane.id))
    notStarted.orientation = 'columns'
    notStarted.wipLimit = undefined
    const add = (id: string, parentId: string, order: number, name: string, orientation?: string) =>
      state.lanes.push({
        id,
        boardId: 'b-atlas',
        parentId,
        order,
        name,
        flowId: flow.id,
        ...(orientation ? { orientation } : {}),
      })
    // Not Started → Column 1 (leaf) and Column 2 (a columns container holding a rows container
    // with Row 1 / Row 2 and a leaf Column 2): the shape that makes valid targets hard to see.
    add('ns-left', notStarted.id, 0, 'Column 1')
    add('ns-right', notStarted.id, 1, 'Column 2', 'columns')
    add('ns-right-a', 'ns-right', 0, 'Column 1', 'rows')
    add('ns-right-b', 'ns-right', 1, 'Column 2')
    add('ns-row-1', 'ns-right-a', 0, 'Row 1')
    add('ns-row-2', 'ns-right-a', 1, 'Row 2')
    const movedFrom = new Set([notStarted.id, ...oldKids])
    for (const placement of state.placements) {
      if (placement.boardId === 'b-atlas' && movedFrom.has(placement.laneId)) placement.laneId = 'ns-left'
    }
    localStorage.setItem(key, JSON.stringify(stored))
  }, 'kanbantoolkit-state-v3')
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()

  const cards = page.locator('[data-workflow="cards"]').first()
  const groupHeader = cards
    .locator('[data-lane-header][data-lane-group]')
    .filter({ hasText: 'Column 2' })
    .first()
  const leafHeader = cards
    .locator('[data-lane-header]:not([data-lane-group])')
    .filter({ hasText: 'Row 1' })
    .first()
  await expect(groupHeader.locator('[data-lane-group-icon]')).toBeVisible()
  const notStartedHeader = cards
    .locator('[data-lane-header]')
    .filter({ has: page.locator('[data-lane-name]', { hasText: 'Not Started' }) })
    .first()
  const rowsGroupHeader = cards
    .locator('[data-lane-header][data-lane-group]')
    .filter({ has: page.locator('[data-lane-name]', { hasText: 'Column 1' }) })
    .first()
  const [groupBackground, rowsGroupBackground, stageBackground, leafBackground] = await Promise.all(
    [groupHeader, rowsGroupHeader, notStartedHeader, leafHeader].map((locator) =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor),
    ),
  )
  expect(groupBackground, 'a nested container shares the top-level stage header').toBe(stageBackground)
  expect(rowsGroupBackground, 'nested containers share the same stage header').toBe(groupBackground)
  await expect(leafHeader).toBeVisible()
  await expect(leafHeader.locator('[data-lane-group-icon]')).toHaveCount(0)
  expect(stageBackground, 'a top-level header keeps its stage tint').not.toBe(leafBackground)
  expect(groupBackground).not.toBe(leafBackground)

  const leftCards = () =>
    cards
      .locator('[data-lane-id="ns-left"] [data-card-id]')
      .evaluateAll((elements) => elements.map((element) => (element as HTMLElement).dataset.cardId ?? ''))
  const before = await leftCards()
  const sourceId = before[0]!
  const source = cards.locator(`[data-card-id="${sourceId}"]`)
  const sourceBox = (await source.boundingBox())!
  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + 18)
  await page.mouse.down()
  await page.mouse.move(sourceBox.x + sourceBox.width / 2 + 20, sourceBox.y + 24, { steps: 5 })
  await expect(page.locator('[data-drag-layer]')).toHaveCount(1)

  // Leaf cells stay plain while a card is in the air; a container header refuses the pointer.
  const outlines = await cards
    .locator('[data-lane-cell]')
    .evaluateAll((elements) => elements.map((element) => getComputedStyle(element).outlineStyle))
  expect(outlines.every((style) => style === 'none')).toBe(true)
  await expect(groupHeader).toHaveCSS('cursor', 'not-allowed')
  const groupBox = (await groupHeader.boundingBox())!
  await page.mouse.move(groupBox.x + groupBox.width / 2, groupBox.y + groupBox.height / 2, { steps: 8 })
  await expect(page.locator('[data-drop-placeholder]')).toHaveCount(0)
  await page.mouse.up()
  await expect(source).toHaveCount(1)
  expect(await leftCards()).toEqual(before)

  // A leaf cell inside the nested split accepts the same card.
  const sourceBoxAgain = (await source.boundingBox())!
  await page.mouse.move(sourceBoxAgain.x + sourceBoxAgain.width / 2, sourceBoxAgain.y + 18)
  await page.mouse.down()
  await page.mouse.move(sourceBoxAgain.x + sourceBoxAgain.width / 2 + 20, sourceBoxAgain.y + 24, { steps: 5 })
  const rowOne = cards.locator('[data-lane-id="ns-row-1"]')
  const rowBox = (await rowOne.boundingBox())!
  await page.mouse.move(rowBox.x + rowBox.width / 2, rowBox.y + rowBox.height / 2, { steps: 10 })
  await expect(page.locator('[data-drop-placeholder]')).toHaveCount(1)
  await page.mouse.up()
  await expect(cards.locator(`[data-lane-id="ns-row-1"] [data-card-id="${sourceId}"]`)).toHaveCount(1)
})

test('every top-level column keeps a stage-tinted header while nested leaves stay plain', async ({ page }) => {
  await openBoard(page)
  const cards = page.locator('[data-workflow="cards"]').first()
  const header = (name: string, group: boolean) =>
    cards
      .locator(`[data-lane-header]${group ? '[data-lane-group]' : ':not([data-lane-group])'}`)
      .filter({ has: page.locator('[data-lane-name]', { hasText: name }) })
      .first()
  const topContainer = header('In Progress', true)
  const topLeaf = header('Done', false)
  const nestedLeaf = header('Dev', false)
  await expect(topContainer.locator('[data-lane-group-icon]')).toBeVisible()
  await expect(topLeaf.locator('[data-lane-group-icon]')).toHaveCount(0)
  const [containerBackground, leafBackground, nestedLeafBackground] = await Promise.all(
    [topContainer, topLeaf, nestedLeaf].map((locator) =>
      locator.evaluate((element) => getComputedStyle(element).backgroundColor),
    ),
  )
  expect(containerBackground, 'a top-level split container keeps its stage header').not.toBe(nestedLeafBackground)
  expect(leafBackground, 'an unsplit top-level column wears the same kind of stage header').not.toBe(
    nestedLeafBackground,
  )
})

test('a card dragged within its lane reorders, and the order survives a reload', async ({ page }) => {
  await openBoard(page)
  const order = await cardsIn(page, 'Not Started')
  const [first, second] = order

  // Below the second card is after it: the two trade places. Above it would be the first card's
  // own place — the lifted card has left the list, so "above the second" means "at the top".
  await dropBelow(page, first, second)
  await expect.poll(() => cardsIn(page, 'Not Started')).toEqual([second, first, ...order.slice(2)])

  await page.reload()
  await expect(lane(page, 'Not Started')).toBeVisible()
  expect(await cardsIn(page, 'Not Started')).toEqual([second, first, ...order.slice(2)])
})

test('a drop within its own lane keeps the arrival clock, so the age warning stays', async ({ page }) => {
  await openBoard(page)
  // A card the demo has held in Not Started long enough to carry the “Nd in lane” warning.
  const card = page.locator('[data-workflow="cards"] [data-card-id]').filter({ hasText: 'Migrate invoice numbering' })
  const badge = card.getByText(/\d+d in lane/)
  await expect(badge).toBeVisible()
  const before = (await badge.innerText()).trim()
  const id = (await card.getAttribute('data-card-id'))!

  // A drop at the end of the same lane is a position, not an arrival. The warning must survive it.
  await dropAtEnd(page, id, 'Not Started')
  await expect(page.locator(`[data-card-id="${id}"]`).getByText(/\d+d in lane/)).toHaveText(before)
})

test('a card dropped past the last card lands at the end of the lane', async ({ page }) => {
  await openBoard(page)
  const backlog = await cardsIn(page, 'Backlog')
  const done = await cardsIn(page, 'Done')
  const moved = backlog[backlog.length - 1]

  await dropAtEnd(page, moved, 'Done')

  await expect.poll(() => cardsIn(page, 'Done')).toEqual([...done, moved])
  await expect.poll(() => cardsIn(page, 'Backlog')).toEqual(backlog.slice(0, -1))
})
