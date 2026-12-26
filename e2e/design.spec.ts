import { expect, test, type Locator, type Page } from '@playwright/test'
import { cardsIn, dropAtEnd, lane, laneRegion, openBoard } from './support'

/**
 * Board design: the work is done in edit mode, and the draft only becomes the board on Save. So
 * each test saves before it asserts — the claim is about the board, not about the draft.
 */

const STORE_KEY = 'kanbantoolkit-state-v3'

const editBoard = (page: Page) => page.getByRole('button', { name: 'Edit layout' }).click()
const saveBoard = (page: Page) => page.getByRole('button', { name: 'Save' }).click()
const cardsHeader = (page: Page, name: string) =>
  page.locator('[data-workflow="cards"] [data-lane-header]').filter({ hasText: name }).first()
const layoutOptions = (scope: Locator) => scope.getByRole('button', { name: 'Layout options' }).click()
const layoutAction = (page: Page, name: string) => page.getByRole('menuitem', { name, exact: true }).click()
const splitIntoColumns = async (page: Page, name: string) => {
  await layoutOptions(laneRegion(page, name))
  await layoutAction(page, 'Split into columns')
}
const addColumn = async (page: Page) => {
  await layoutOptions(cardsHeader(page, 'Backlog'))
  await layoutAction(page, 'Add column')
}

test('an open board design closes the board switcher and asks before leaving for home', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)

  // The switcher is present but closed: another board cannot be opened around an unsaved design.
  const switcher = page.getByRole('button', { name: /Team Atlas/ })
  await expect(switcher).toBeDisabled()

  // The workspace link is still a way out, but it asks first and leaves the draft untouched on
  // Cancel.
  await page.getByTitle('Workspace home').click()
  const dialog = page.getByRole('dialog', { name: 'Leave design?' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('Unsaved changes')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Save' })).toBeVisible()

  // Confirming discards the draft and opens the workspace home.
  await page.getByTitle('Workspace home').click()
  await dialog.getByRole('button', { name: 'Discard', exact: true }).click()
  await expect(page.getByRole('tablist', { name: 'Workspace home sections' })).toBeVisible()
})

test('Save waits for a real change, and for the way back', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)

  // Nothing has changed yet, so there is nothing to save: Cancel is the way out.
  const save = page.getByRole('button', { name: 'Save' })
  await expect(save).toBeVisible()
  await expect(save).toBeDisabled()
  await expect(save).toHaveAttribute('title', 'No changes to save')

  const renameBacklog = async (to: string, from: string) => {
    // Scoped to the cards workflow: the initiatives band has a Backlog header of its own, and
    // the renamed cell is no longer found by its old name.
    const cards = page.locator('[data-workflow="cards"]').first()
    await cards.getByRole('button', { name: `Rename ${from}` }).click()
    await page.getByRole('textbox', { name: `Rename ${from}` }).fill(to)
    await page.keyboard.press('Enter')
  }

  await renameBacklog('Waiting', 'Backlog')
  await expect(save).toBeEnabled()
  await renameBacklog('Backlog', 'Waiting')
  await expect(save).toBeDisabled()

  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Edit layout' })).toBeVisible()
})

test('a column header is a shelf over its lane, and a split’s cells stand apart', async ({ page }) => {
  await openBoard(page)

  // The header is not a card: translucent ground, no shadow. A repeated bar that wore the card's
  // treatment competed with the work; one with no ground at all vanished into the lane's tint.
  const header = page.getByText('Dev', { exact: true }).first()
  const look = await header.evaluate((name) => {
    let node: HTMLElement | null = name as HTMLElement
    while (node && getComputedStyle(node).backgroundColor === 'rgba(0, 0, 0, 0)') node = node.parentElement
    if (!node) return null
    const style = getComputedStyle(node)
    return { background: style.backgroundColor, shadow: style.boxShadow }
  })
  expect(look, 'the header has a ground of its own').not.toBeNull()
  // Browsers report the computed colour in their own space; what matters is that it is a wash
  // (some ground, some transparency) rather than a plate or nothing at all.
  const alpha = Number(look!.background.match(/\/\s*([\d.]+)\)$/)?.[1] ?? '1')
  expect(look!.background, 'the header has a ground').not.toBe('rgba(0, 0, 0, 0)')
  expect(alpha, 'a wash, not an opaque plate').toBeGreaterThan(0)
  expect(alpha).toBeLessThan(1)
  expect(look!.shadow, 'no shadow: cards are the only plane that lifts').toBe('none')

  // Two cells of one split are separated by air, not drawn through by a rule, and each header
  // carries its own name so a reader can tell which side of the split a card belongs to.
  const cells = await page.evaluate(() => {
    const cellFor = (label: string) => {
      const name = [...document.querySelectorAll('span')].find((s) => s.textContent?.trim() === label)
      return name?.closest('[data-lane-cell]') as HTMLElement | null
    }
    const dev = cellFor('Dev')
    const test = cellFor('Test')
    if (!dev || !test) return null
    const a = dev.getBoundingClientRect()
    const b = test.getBoundingClientRect()
    return { devRight: Math.round(a.right), testLeft: Math.round(b.left), devWidth: Math.round(a.width), testWidth: Math.round(b.width) }
  })
  expect(cells, 'both cells of the split are on the board').not.toBeNull()
  expect(cells!.testLeft, 'the cells are apart, so neither reads as part of the other').toBeGreaterThan(cells!.devRight)
  // Siblings share the column equally, whatever their cards happen to say.
  expect(Math.abs(cells!.devWidth - cells!.testWidth), 'the split cells are equal').toBeLessThanOrEqual(1)
})

test('splitting a cell gives it the columns it promised, and the cards move into the first', async ({ page }) => {
  await openBoard(page)
  const cards = await cardsIn(page, 'Backlog')

  await editBoard(page)
  await splitIntoColumns(page, 'Backlog')
  await saveBoard(page)

  // The cell is now a container of two, and its cards are in the first of them.
  // The split happened in the board's own flow; the demo also carries a support queue, whose
  // lanes are not this count.
  await expect(page.locator('[data-flow-band]').first().locator('[data-workflow="cards"] [data-lane-id]')).toHaveCount(6)
  expect(await cardsIn(page, 'Column 1')).toEqual(cards)
})

test('a cell added to a split accepts a card', async ({ page }) => {
  await openBoard(page)
  const [moved] = await cardsIn(page, 'Backlog')

  await editBoard(page)
  await splitIntoColumns(page, 'Backlog')
  await addColumn(page)
  await saveBoard(page)

  // Column 3 is a real cell: a card dropped into it stays.
  await expect(lane(page, 'Column 3')).toBeVisible()
  await dropAtEnd(page, moved, 'Column 3')
  await expect.poll(() => cardsIn(page, 'Column 3')).toEqual([moved])
})

test('a cell that holds cards cannot be removed, and an empty one goes without confirmation', async ({ page }) => {
  await openBoard(page)
  const cards = await cardsIn(page, 'Backlog')

  await editBoard(page)
  await splitIntoColumns(page, 'Backlog')
  await addColumn(page)
  await saveBoard(page)
  // Splitting moved the cards into Column 1; put one in Column 3 so the third cell is occupied.
  const [moved] = cards
  await dropAtEnd(page, moved, 'Column 3')
  await expect.poll(() => cardsIn(page, 'Column 3')).toEqual([moved])

  // The occupied cell is refused, and says why: deletion never moves work.
  await editBoard(page)
  await layoutOptions(laneRegion(page, 'Column 3'))
  const removeOccupied = page.getByRole('menuitem', { name: 'Remove lane', exact: true })
  await expect(removeOccupied).toBeDisabled()
  await expect(removeOccupied).toHaveAttribute('title', /holds cards/)
  await expect(removeOccupied).toHaveClass(/text-rose-400/)
  await page.keyboard.press('Escape')

  // The empty cell may go — and because Column 1 still holds cards, the split is not folded over
  // them: the cards stay exactly where they were.
  await layoutOptions(laneRegion(page, 'Column 2'))
  const removeEmpty = page.getByRole('menuitem', { name: 'Remove lane', exact: true })
  await expect(removeEmpty).toHaveClass(/text-rose-700/)
  await expect(removeEmpty).toHaveClass(/hover:bg-rose-50/)
  await removeEmpty.click()
  await expect(page.locator('[role="dialog"]')).toHaveCount(0)
  await expect(lane(page, 'Column 2')).toHaveCount(0)
  await saveBoard(page)

  await expect(lane(page, 'Column 2')).toHaveCount(0)
  await expect(lane(page, 'Column 1')).toBeVisible()
  expect(await cardsIn(page, 'Column 1')).toEqual(cards.filter((id) => id !== moved))
  expect(await cardsIn(page, 'Column 3')).toEqual([moved])
})

test('Backlog and Not Started default to Queue, and a lane may be marked Active', async ({ page }) => {
  await openBoard(page)
  // The stage defaults mark waiting columns, and leave a working column plain.
  await expect(laneRegion(page, 'Backlog').getByRole('img', { name: 'Queue' })).toBeVisible()
  await expect(laneRegion(page, 'Not Started').getByRole('img', { name: 'Queue' })).toBeVisible()
  await expect(laneRegion(page, 'Done').getByRole('img', { name: 'Queue' })).toHaveCount(0)

  await editBoard(page)
  await laneRegion(page, 'Not Started')
    .getByRole('button', { name: 'Column properties' })
    .click()
  const settings = page.locator('[data-lane-settings]')
  await expect(settings.getByLabel('Kind')).toHaveValue('queue')
  await settings.getByLabel('Kind').selectOption('active')
  await page.keyboard.press('Escape')
  await saveBoard(page)

  await expect(laneRegion(page, 'Not Started').getByRole('img', { name: 'Queue' })).toHaveCount(0)
})

test('a split In Progress column does not starve Backlog, and narrow cards keep their type header whole', async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 })
  await openBoard(page, '/app?board=b-nova')
  await expect(laneRegion(page, 'Backlog')).toBeVisible()

  // The root grid that holds the Dev/Test split: its four top-level columns share the row.
  // In Progress holds two cells, so it may be wider — but a split cell floor must not let it
  // take three times a single column's share and squeeze Backlog to its minimum.
  const widths = await page.locator('[data-lane-grid]').evaluateAll((grids) => {
    const grid = grids.find((g) => {
      const text = g.textContent?.toUpperCase() ?? ''
      return text.includes('DEV') && text.includes('TEST')
    })
    if (!grid) return []
    return [...grid.querySelectorAll(':scope > [data-lane-col]')].map((el) => Math.round(el.getBoundingClientRect().width))
  })
  expect(widths).toHaveLength(4)
  const [backlog, , inProgress] = widths
  // Leaf columns are equally sized: In Progress holds two cells, so it takes two shares —
  // neither starved to one column's width nor grown to several columns' worth.
  expect(inProgress / backlog, 'In Progress is two leaf columns wide').toBeGreaterThan(1.7)
  expect(inProgress / backlog, 'but not three Backlogs worth').toBeLessThan(2.3)

  // At a narrow width the board scrolls instead of squishing: every leaf column keeps its
  // Full 280px floor (Backlog alone; In Progress as two of them plus the gap).
  await page.setViewportSize({ width: 1000, height: 800 })
  const narrow = await page.locator('[data-lane-grid]').evaluateAll((grids) => {
    const grid = grids.find((g) => {
      const text = g.textContent?.toUpperCase() ?? ''
      return text.includes('DEV') && text.includes('TEST')
    })
    if (!grid) return []
    return [...grid.querySelectorAll(':scope > [data-lane-col]')].map((el) => Math.round(el.getBoundingClientRect().width))
  })
  expect(narrow[0], 'Backlog keeps its leaf minimum').toBeGreaterThanOrEqual(276)
  expect(narrow[2] / narrow[0], 'In Progress keeps two leaf minimums').toBeGreaterThan(1.7)
  expect(narrow[2] / narrow[0]).toBeLessThan(2.3)
  const card = page.locator('[data-card-id="st-cost-attribution"]')
  await expect(card.getByText(/Waiting on/)).toBeVisible()
  const strip = card.locator('[data-card-type-strip]')
  await expect(strip).toBeVisible()
  const fit = await strip.evaluate((el) => {
    const card = el.closest('[data-card-id]') as HTMLElement
    const label = [...el.querySelectorAll('span')].find(
      (span) => span.childElementCount === 0 && Boolean(span.textContent?.trim()),
    ) as HTMLElement
    return {
      stripWidth: el.getBoundingClientRect().width,
      cardWidth: card.getBoundingClientRect().width,
      labelWidth: label.getBoundingClientRect().width,
      labelScroll: label.scrollWidth,
    }
  })
  expect(fit.stripWidth, 'the type header spans the card').toBeGreaterThan(fit.cardWidth - 4)
  expect(fit.labelScroll, 'the type name is not cut off at a narrow column').toBeLessThanOrEqual(Math.ceil(fit.labelWidth) + 1)
})

test('a column split into rows counts its widest row, and the flow keeps to 100% of the window', async ({ page }) => {
  await page.setViewportSize({ width: 1500, height: 900 })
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
      }>
      placements: Array<{ itemId: string; boardId: string; laneId: string }>
      boardDetail: Record<string, string>
    }
    state.boardDetail = { ...state.boardDetail, 'b-atlas': 'compact' }
    const flow = state.flows.find((f) => f.boardId === 'b-atlas' && f.name === 'Cards')!
    const doing = state.lanes.find((l) => l.flowId === flow.id && l.stage === 'inProgress')!
    const oldKids = state.lanes.filter((l) => l.parentId === doing.id).map((l) => l.id)
    state.lanes = state.lanes.filter((l) => !oldKids.includes(l.id))
    doing.orientation = 'rows'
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
    // Dev sits over three columns and Test over two: the widest row is three leaf columns wide.
    add('rx-dev', doing.id, 0, 'Dev', 'columns')
    add('rx-test', doing.id, 1, 'Test', 'columns')
    for (let i = 0; i < 3; i++) add(`rx-dev-${i}`, 'rx-dev', i, `Column ${i + 1}`)
    for (let i = 0; i < 2; i++) add(`rx-test-${i}`, 'rx-test', i, `Column ${i + 1}`)
    let moved = 0
    for (const p of state.placements) {
      if (p.boardId !== 'b-atlas' || !oldKids.includes(p.laneId)) continue
      p.laneId = moved % 2 === 0 ? `rx-dev-${moved % 3}` : `rx-test-${moved % 2}`
      moved += 1
    }
    localStorage.setItem(key, JSON.stringify(stored))
  }, STORE_KEY)
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await expect(page.locator('[data-card-detail="compact"]').first()).toBeVisible()

  const measured = await page.evaluate(() => {
    const scroller = document.querySelector('section[data-flow-name="Cards"] [data-flow-scroll]') as HTMLElement
    const grid = [...document.querySelectorAll<HTMLElement>('[data-lane-grid]')].find((g) => {
      const text = g.textContent?.toUpperCase() ?? ''
      return text.includes('DEV') && text.includes('TEST') && text.includes('COLUMN 3')
    })
    if (!grid) return null
    return {
      client: scroller.clientWidth,
      scroll: scroller.scrollWidth,
      grid: grid.getBoundingClientRect().width,
      widths: [...grid.querySelectorAll<HTMLElement>(':scope > [data-lane-col]')].map((el) =>
        Math.round(el.getBoundingClientRect().width),
      ),
    }
  })
  expect(measured, 'the nested split column is on the board').not.toBeNull()
  expect(measured!.scroll, 'the flow stays inside the window instead of scrolling sideways').toBeLessThanOrEqual(
    measured!.client + 1,
  )
  expect(Math.abs(measured!.grid - measured!.client), 'the columns fill the window').toBeLessThanOrEqual(2)
  expect(measured!.widths).toHaveLength(4)
  const [backlog, , inProgress] = measured!.widths
  // Backlog, Not Started and Done are one leaf wide; In Progress is its widest row, three leaves —
  // not the five cells its two rows hold between them.
  expect(backlog).toBeGreaterThanOrEqual(196)
  expect(inProgress / backlog, 'In Progress is its widest row wide').toBeGreaterThan(2.7)
  expect(inProgress / backlog, 'not every leaf in both rows added together').toBeLessThan(3.3)
})

test('a nested split weights its parent cell and never clips the child columns', async ({ page }) => {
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
      }>
      placements: Array<{ itemId: string; boardId: string; laneId: string }>
    }
    const flow = state.flows.find((f) => f.boardId === 'b-atlas' && f.name === 'Cards')!
    const notStarted = state.lanes.find((l) => l.flowId === flow.id && l.stage === 'notStarted')!
    const oldKids = state.lanes.filter((l) => l.parentId === notStarted.id).map((l) => l.id)
    state.lanes = state.lanes.filter((l) => !oldKids.includes(l.id))
    notStarted.orientation = 'columns'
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
    // Not Started is split into a simple Column 1 and a Column 2 that is itself split in two.
    add('ns-left', notStarted.id, 0, 'Column 1')
    add('ns-right', notStarted.id, 1, 'Column 2', 'columns')
    add('ns-right-a', 'ns-right', 0, 'Column 1')
    add('ns-right-b', 'ns-right', 1, 'Column 2')
    for (const p of state.placements) if (p.boardId === 'b-atlas' && oldKids.includes(p.laneId)) p.laneId = 'ns-left'
    localStorage.setItem(key, JSON.stringify(stored))
  }, STORE_KEY)
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()

  const boxes = await page.evaluate(() => {
    const rootGrid = [...document.querySelectorAll<HTMLElement>('[data-lane-grid]')].find((grid) => {
      const text = grid.textContent?.toUpperCase() ?? ''
      return text.includes('BACKLOG') && text.includes('NOT STARTED') && grid.querySelector(':scope > [data-lane-col]')
    })
    if (!rootGrid) return null
    const column = [...rootGrid.querySelectorAll<HTMLElement>(':scope > [data-lane-col]')].find((el) =>
      el.textContent?.toUpperCase().includes('NOT STARTED'),
    )
    if (!column) return null
    const parent = column.getBoundingClientRect()
    const cells = [...column.querySelectorAll<HTMLElement>('[data-lane-cell]')].map((el) => {
      const box = el.getBoundingClientRect()
      return { left: box.left, right: box.right, width: box.width }
    })
    return { parent: { left: parent.left, right: parent.right }, cells }
  })
  expect(boxes, 'Not Started and its nested cells are on the board').not.toBeNull()
  expect(boxes!.cells.length).toBeGreaterThanOrEqual(3)
  for (const cell of boxes!.cells) {
    expect(cell.left, 'the cell starts inside its parent column').toBeGreaterThanOrEqual(boxes!.parent.left - 0.5)
    expect(cell.right, 'the cell is not clipped by its parent column').toBeLessThanOrEqual(boxes!.parent.right + 0.5)
  }
  const widths = boxes!.cells.map((c) => c.width)
  expect(Math.max(...widths) - Math.min(...widths), 'the nested leaves share one leaf width').toBeLessThanOrEqual(3)
})

test('a folded sub-column gives its width back to its parent column', async ({ page }) => {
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
      }>
      placements: Array<{ itemId: string; boardId: string; laneId: string }>
    }
    const flow = state.flows.find((f) => f.boardId === 'b-atlas' && f.name === 'Cards')!
    const notStarted = state.lanes.find((l) => l.flowId === flow.id && l.stage === 'notStarted')!
    const oldKids = state.lanes.filter((l) => l.parentId === notStarted.id).map((l) => l.id)
    state.lanes = state.lanes.filter((l) => !oldKids.includes(l.id))
    notStarted.orientation = 'columns'
    state.lanes.push(
      { id: 'fold-left', boardId: 'b-atlas', parentId: notStarted.id, order: 0, name: 'Left', flowId: flow.id },
      { id: 'fold-right', boardId: 'b-atlas', parentId: notStarted.id, order: 1, name: 'Right', flowId: flow.id },
    )
    for (const p of state.placements) if (p.boardId === 'b-atlas' && oldKids.includes(p.laneId)) p.laneId = 'fold-left'
    localStorage.setItem(key, JSON.stringify(stored))
  }, STORE_KEY)
  await page.setViewportSize({ width: 1600, height: 900 })
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await expect(page.locator('[data-card-detail="full"]').first()).toBeVisible()

  const measure = () =>
    page.evaluate(() => {
      const rootGrid = [...document.querySelectorAll<HTMLElement>('[data-lane-grid]')].find((grid) =>
        grid.querySelector(':scope > [data-lane-col]'),
      )
      if (!rootGrid) return null
      const columns = [...rootGrid.querySelectorAll<HTMLElement>(':scope > [data-lane-col]')].map((wrapper) => {
        const lane = wrapper.querySelector<HTMLElement>(':scope > [role="treeitem"]')
        const grid = lane ? [...lane.children].find((child) => child.getAttribute('role') === 'group') : null
        const header = lane?.querySelector<HTMLElement>('[data-lane-header]')
        return {
          name: lane?.querySelector('[data-lane-name]')?.textContent?.trim() ?? '',
          width: wrapper.getBoundingClientRect().width,
          headerFits: header ? header.scrollWidth <= header.clientWidth + 1 : true,
          cells: grid
            ? [...grid.querySelectorAll<HTMLElement>(':scope > [data-lane-col]')].map((cell) => ({
                id: cell.dataset.laneCol ?? '',
                width: cell.getBoundingClientRect().width,
              }))
            : [],
        }
      })
      return { columns }
    })
  const stage = (snapshot: NonNullable<Awaited<ReturnType<typeof measure>>>, name: string) =>
    snapshot.columns.find((column) => column.name === name)!

  const before = await measure()
  expect(before).not.toBeNull()
  const notStartedBefore = stage(before!, 'Not Started')
  const doneBefore = stage(before!, 'Done')
  expect(notStartedBefore.cells.map((cell) => cell.id)).toEqual(['fold-left', 'fold-right'])
  expect(
    notStartedBefore.width / doneBefore.width,
    'the split column starts with two leaf shares of the row',
  ).toBeGreaterThan(1.8)

  await laneRegion(page, 'Right').getByTitle('Collapse column').first().click()
  const strip = page.locator('[role="treeitem"][aria-expanded="false"]').filter({ hasText: 'Right' })
  await expect(strip).toBeVisible()
  const folded = await measure()
  expect(folded).not.toBeNull()
  const notStartedFolded = stage(folded!, 'Not Started')
  const doneFolded = stage(folded!, 'Done')
  const rightRail = notStartedFolded.cells.find((cell) => cell.id === 'fold-right')!
  const leftOpen = notStartedFolded.cells.find((cell) => cell.id === 'fold-left')!
  expect(rightRail.width, 'the folded sub-column is still a rail').toBeLessThan(50)
  expect(leftOpen.width, 'the open sub-column keeps its Full floor').toBeGreaterThanOrEqual(279)
  expect(
    notStartedFolded.width,
    'the parent releases the share the folded sub-column no longer needs',
  ).toBeLessThan(notStartedBefore.width - 150)
  expect(
    notStartedFolded.width / doneFolded.width,
    'the parent is now an open leaf plus its rail, not two leaf shares',
  ).toBeLessThan(1.25)
  expect(doneFolded.width, 'the freed width goes to the other top-level columns').toBeGreaterThan(doneBefore.width)

  // Folding the other sub-column too leaves only the rails: the parent keeps its header readable
  // and no leaf share, so it narrows again.
  await laneRegion(page, 'Left').getByTitle('Collapse column').first().click()
  await expect(page.locator('[role="treeitem"][aria-expanded="false"]').filter({ hasText: 'Left' })).toBeVisible()
  const both = await measure()
  expect(both).not.toBeNull()
  const notStartedBoth = stage(both!, 'Not Started')
  expect(notStartedBoth.cells.every((cell) => cell.width < 50), 'both cells are rails').toBe(true)
  expect(notStartedBoth.width, 'rails take less room than rails plus an open leaf').toBeLessThan(notStartedFolded.width - 50)
  expect(notStartedBoth.headerFits, 'the parent header still fits its narrowed column').toBe(true)

  await page.locator('[role="treeitem"][aria-expanded="false"]').filter({ hasText: 'Left' }).getByTitle('Expand').first().click()
  await page.locator('[role="treeitem"][aria-expanded="false"]').filter({ hasText: 'Right' }).getByTitle('Expand').first().click()
  await expect(page.locator('[role="treeitem"][aria-expanded="false"]').filter({ hasText: /Left|Right/ })).toHaveCount(0)
  const reopened = await measure()
  expect(reopened).not.toBeNull()
  const notStartedReopened = stage(reopened!, 'Not Started')
  expect(Math.abs(notStartedReopened.width - notStartedBefore.width)).toBeLessThanOrEqual(2)
  expect(notStartedReopened.cells.find((cell) => cell.id === 'fold-right')!.width).toBeGreaterThanOrEqual(279)
})

test('Mini fills the window with equal stage columns even with a nested split', async ({ page }) => {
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
      }>
      placements: Array<{ itemId: string; boardId: string; laneId: string }>
      boardDetail: Record<string, string>
    }
    state.boardDetail = { ...state.boardDetail, 'b-atlas': 'mini' }
    const flow = state.flows.find((f) => f.boardId === 'b-atlas' && f.name === 'Cards')!
    const notStarted = state.lanes.find((l) => l.flowId === flow.id && l.stage === 'notStarted')!
    const oldKids = state.lanes.filter((l) => l.parentId === notStarted.id).map((l) => l.id)
    state.lanes = state.lanes.filter((l) => !oldKids.includes(l.id))
    notStarted.orientation = 'columns'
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
    add('mini-left', notStarted.id, 0, 'Column 1')
    add('mini-right', notStarted.id, 1, 'Column 2', 'columns')
    add('mini-right-a', 'mini-right', 0, 'Column 1')
    add('mini-right-b', 'mini-right', 1, 'Column 2')
    for (const p of state.placements) if (p.boardId === 'b-atlas' && oldKids.includes(p.laneId)) p.laneId = 'mini-left'
    localStorage.setItem(key, JSON.stringify(stored))
  }, STORE_KEY)
  await page.setViewportSize({ width: 1520, height: 860 })
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await expect(page.locator('[data-card-detail="mini"]').first()).toBeVisible()

  const measured = await page.evaluate(() => {
    const scroller = document.querySelector<HTMLElement>('section[data-flow-name="Cards"] [data-flow-scroll]')
    const rootGrid = [...document.querySelectorAll<HTMLElement>('[data-lane-grid]')].find((grid) => {
      const text = grid.textContent?.toUpperCase() ?? ''
      return text.includes('BACKLOG') && text.includes('NOT STARTED') && grid.querySelector(':scope > [data-lane-col]')
    })
    if (!scroller || !rootGrid) return null
    const widths = [...rootGrid.querySelectorAll<HTMLElement>(':scope > [data-lane-col]')].map(
      (el) => el.getBoundingClientRect().width,
    )
    const names = [...rootGrid.querySelectorAll<HTMLElement>('[data-lane-name]')].map((el) => ({
      text: el.textContent ?? '',
      wide: el.scrollWidth - el.clientWidth,
      tall: el.scrollHeight - el.clientHeight,
    }))
    return { widths, names, scroll: scroller.scrollWidth, client: scroller.clientWidth }
  })
  expect(measured, 'the Cards flow and its root grid are drawn').not.toBeNull()
  expect(measured!.widths).toHaveLength(4)
  expect(Math.max(...measured!.widths) - Math.min(...measured!.widths), 'the four stages share one width').toBeLessThanOrEqual(1.5)
  expect(measured!.scroll, 'the nested split does not push the flow past the window').toBeLessThanOrEqual(measured!.client + 1)
  for (const name of measured!.names) {
    expect(name.wide, `${name.text} fits its width`).toBeLessThanOrEqual(0)
    expect(name.tall, `${name.text} fits its height`).toBeLessThanOrEqual(0)
  }
})

test('both workflows put the column editor controls on the header row', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)

  const cardsHead = page
    .locator('[data-workflow="cards"] [data-lane-header]')
    .filter({ has: page.locator('[data-lane-controls]') })
    .first()
  const initiativesHead = page
    .locator('[data-workflow="initiatives"] [data-lane-header]')
    .filter({ has: page.locator('[data-lane-controls]') })
    .first()
  for (const [name, head] of [['cards', cardsHead], ['initiatives', initiativesHead]] as const) {
    await expect(head.locator('[data-lane-controls] button')).toHaveCount(2)
    await expect(head.getByRole('button', { name: 'Column properties' })).toBeVisible()
    await expect(head.getByRole('button', { name: 'Layout options' })).toBeVisible()
    const control = await head.getByRole('button', { name: 'Layout options' }).boundingBox()
    const properties = await head.getByRole('button', { name: 'Column properties' }).boundingBox()
    expect(control && properties, `${name}: both controls are on the header`).toBeTruthy()
    expect(control!.x + control!.width, `${name}: Layout options stands before Column properties`).toBeLessThanOrEqual(properties!.x)
    const count = await head.locator('[data-lane-count]').first().boundingBox()
    expect(count, `${name}: the count is on the header`).toBeTruthy()
    expect(
      Math.abs((control!.y + control!.height / 2) - (count!.y + count!.height / 2)),
      `${name}: the editor controls sit on the header row`,
    ).toBeLessThan(3)
  }
  const cardsBox = (await cardsHead.boundingBox())!
  const initiativesBox = (await initiativesHead.boundingBox())!
  expect(Math.abs(cardsBox.height - initiativesBox.height), 'both workflows draw the header the same height').toBeLessThan(3)
})

test('top-level column names step up from sub-columns and workflow headers lead', async ({ page }) => {
  await openBoard(page)
  const header = (name: string) =>
    page.locator('[data-workflow="cards"] [data-lane-header]').filter({ hasText: name }).first()
  const names = async (name: string) =>
    header(name)
      .locator('[data-lane-name]')
      .evaluate((el) => {
        const style = getComputedStyle(el)
        return { size: parseFloat(style.fontSize), transform: style.textTransform }
      })
  const top = await names('Backlog')
  const sub = await names('Dev')
  const workflow = await page
    .locator('[data-flow-header] h2')
    .filter({ hasText: 'Cards' })
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize))

  expect(top.transform).toBe('uppercase')
  expect(sub.transform).toBe('none')
  expect(top.size, 'a top-level name is a step above its sub-columns').toBeGreaterThan(sub.size)
  expect(workflow, 'a workflow header uses the title step, clearly above the top-level column size').toBeGreaterThanOrEqual(
    top.size + 2,
  )
})

test('edit-mode lane headers keep their height and centre their controls', async ({ page }) => {
  await openBoard(page)
  const header = (name: string) =>
    page.locator('[data-workflow="cards"] [data-lane-header]').filter({ hasText: name }).first()
  const heights = async () => {
    const read: Record<string, number> = {}
    for (const name of ['Backlog', 'Not Started', 'In Progress', 'Dev']) {
      read[name] = Math.round((await header(name).boundingBox())!.height)
    }
    return read
  }
  const readMode = await heights()
  await editBoard(page)
  expect(await heights(), 'Edit layout does not add height to a lane header').toEqual(readMode)

  for (const name of ['Backlog', 'In Progress', 'Dev']) {
    const box = (await header(name).boundingBox())!
    const controls = (await header(name).locator('[data-lane-controls]').boundingBox())!
    expect(
      Math.abs(controls.y + controls.height / 2 - (box.y + box.height / 2)),
      `${name}: the edit controls sit at the header's vertical midpoint`,
    ).toBeLessThanOrEqual(1)
  }

  // The hazard tape stays flush with the top edge of an over-limit lane.
  const over = header('Not Started')
  const overBox = (await over.boundingBox())!
  const band = (await over.locator('[data-wip-stripe="over"]').boundingBox())!
  expect(Math.abs(band.y - overBox.y), 'the WIP band stays at the top').toBeLessThanOrEqual(1)
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
})

test('column properties holds fields and layout options holds the structure', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)

  // A typed top-level column can split but is fixed in place: its layout menu has no sibling or
  // removal actions.
  await layoutOptions(cardsHeader(page, 'Backlog'))
  for (const item of ['Split into columns', 'Split into rows']) {
    await expect(page.getByRole('menuitem', { name: item, exact: true })).toBeVisible()
  }
  for (const item of ['Move left', 'Insert column after', 'Duplicate column', 'Remove lane']) {
    await expect(page.getByRole('menuitem', { name: item, exact: true })).toHaveCount(0)
  }
  await page.keyboard.press('Escape')
  await expect(cardsHeader(page, 'Backlog').getByRole('button', { name: 'Layout options' })).toBeFocused()

  // Column properties edits the lane's own fields; Remove lane is not repeated there.
  await laneRegion(page, 'Dev').getByRole('button', { name: 'Column properties' }).click()
  const properties = page.locator('[data-lane-settings]')
  await expect(properties.locator('#lane-name')).toBeVisible()
  await expect(properties.locator('#lane-wip')).toBeVisible()
  await expect(properties.locator('#lane-kind')).toBeVisible()
  // WIP limit and Kind share one row, and the kind options are named without extra description.
  const wipBox = (await properties.locator('#lane-wip').boundingBox())!
  const kindBox = (await properties.locator('#lane-kind').boundingBox())!
  expect(Math.abs(wipBox.y - kindBox.y), 'WIP limit and Kind share a row').toBeLessThanOrEqual(1)
  expect(kindBox.x, 'Kind sits beside WIP limit').toBeGreaterThan(wipBox.x + wipBox.width)
  await expect(properties.locator('#lane-kind option')).toHaveText(['Active', 'Queue'])
  await expect(properties.locator('#lane-policy')).toBeVisible()
  await expect(properties.getByText('Exit criteria', { exact: true })).toBeVisible()
  await expect(properties.getByRole('button', { name: 'Remove lane' })).toHaveCount(0)
  await page.keyboard.press('Escape')
})

test('adding a sibling names a column for a column split and a row for a row split', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)

  // Atlas splits In Progress into Dev and Test: the cells stand side by side, so inserting a
  // sibling adds another vertical column — and says so rather than "a new lane".
  const dev = laneRegion(page, 'Dev')
  await layoutOptions(dev)
  await expect(page.getByRole('menuitem', { name: 'Insert column after', exact: true })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Duplicate column', exact: true })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Insert a new lane after this one', exact: true })).toHaveCount(0)
  await page.keyboard.press('Escape')

  // Flip the parent to rows: its cells are horizontal rows now, and the same controls say row.
  await layoutOptions(cardsHeader(page, 'In Progress'))
  await layoutAction(page, 'Flip columns ↔ rows')
  const devRow = laneRegion(page, 'Dev')
  await layoutOptions(devRow)
  await expect(page.getByRole('menuitem', { name: 'Insert row after', exact: true })).toBeVisible()
  await expect(page.getByRole('menuitem', { name: 'Duplicate row', exact: true })).toBeVisible()
  const controlsBefore = await page.locator('[data-workflow="cards"] [data-lane-controls]').count()
  await layoutAction(page, 'Insert row after')
  await expect(page.locator('[data-workflow="cards"] [data-lane-controls]')).toHaveCount(controlsBefore + 1)
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
})

test('Connections is disabled while editing the layout', async ({ page }) => {
  await openBoard(page)
  const connections = page.getByRole('button', { name: 'Connections', exact: true })
  await expect(connections).toBeEnabled()
  await editBoard(page)
  await expect(connections).toBeDisabled()
  await expect(connections).toHaveClass(/disabled:opacity-40/)
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(connections).toBeEnabled()
})

test('the design controls are not on the working board', async ({ page }) => {
  await openBoard(page)
  const layout = page.getByRole('button', { name: 'Layout options' })
  const properties = page.getByRole('button', { name: 'Column properties' })

  await expect(layout).toHaveCount(0)
  await expect(properties).toHaveCount(0)
  await editBoard(page)
  expect(await layout.count()).toBeGreaterThan(0)
  expect(await properties.count()).toBeGreaterThan(0)
  // Nothing changed, so Save has nothing to do: Cancel is the way out.
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(layout).toHaveCount(0)
  await expect(properties).toHaveCount(0)
})

test('Board settings keeps one size across tabs and keeps Cards and Initiatives apart', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await expect(dialog).toBeVisible()
  await expect(dialog.getByRole('tab')).toHaveText(['General', 'Cards', 'Initiatives', 'Tags', 'Export'])

  const bounds = async () => {
    const box = (await dialog.boundingBox())!
    return { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) }
  }
  const initial = await bounds()
  expect(initial.width).toBeGreaterThan(0)
  expect(initial.height).toBeGreaterThan(0)
  for (const name of ['Cards', 'Initiatives', 'Tags', 'Export', 'General']) {
    await dialog.getByRole('tab', { name, exact: true }).click()
    expect(await bounds(), `${name} keeps the dialog’s size and position`).toEqual(initial)
  }

  await dialog.getByRole('tab', { name: 'Cards', exact: true }).click()
  const cardsPanel = dialog.locator('#board-settings-panel-cards')
  await expect(cardsPanel.getByText('Card types', { exact: true })).toBeVisible()
  await expect(cardsPanel.getByRole('button', { name: 'New card type' })).toBeVisible()
  await expect(cardsPanel.getByText('Initiative kinds', { exact: true })).toHaveCount(0)

  await dialog.getByRole('tab', { name: 'Initiatives', exact: true }).click()
  const initiativesPanel = dialog.locator('#board-settings-panel-initiatives')
  await expect(initiativesPanel.getByText('Initiative kinds', { exact: true })).toBeVisible()
  await expect(initiativesPanel.getByRole('button', { name: 'New initiative kind' })).toBeVisible()
  await expect(initiativesPanel.getByRole('button', { name: 'New card type' })).toHaveCount(0)
})

test('board settings is a tabbed modal, and its tabs work from the keyboard', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await expect(dialog).toBeVisible()

  // A team board has its identity and its policies on General, its card vocabulary on Cards,
  // initiative kinds on Initiatives, its tags on their own tab and the rare CSV download on
  // Export — one tab per kind of question, and the board's type is not one.
  await expect(dialog.getByRole('tab')).toHaveText(['General', 'Cards', 'Initiatives', 'Tags', 'Export'])
  await expect(dialog.getByLabel('Title')).toBeVisible()
  // How the board treats a full column is General's, and so is turning it into a template.
  await expect(dialog.getByLabel('WIP limit enforcement')).toBeVisible()
  await expect(dialog.getByRole('button', { name: /Save as template/ })).toBeVisible()

  // Arrow keys move between tabs, and the panel behind the selected tab is the one on screen.
  await dialog.getByRole('tab', { name: 'General' }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(dialog.getByRole('tab', { name: 'Cards' })).toHaveAttribute('aria-selected', 'true')
  await expect(dialog.getByRole('button', { name: 'New card type' })).toBeVisible()
  await expect(dialog.getByPlaceholder('Define a new card type…')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'New card type' }).click()
  await expect(dialog.getByPlaceholder('Define a new card type…')).toBeVisible()
  // Each vocabulary lives on its own tab; the cards panel says nothing about kinds or tags.
  const cardsPanel = dialog.locator('#board-settings-panel-cards')
  await expect(cardsPanel.getByText('Initiative kinds', { exact: true })).toHaveCount(0)
  await expect(cardsPanel.getByText('Tags', { exact: true })).toHaveCount(0)
  // Cancelling puts the form away again; the tab key walk resumes from the tab itself.
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(dialog.getByPlaceholder('Define a new card type…')).toHaveCount(0)
  await dialog.getByRole('tab', { name: 'Cards' }).focus()

  // The next arrow reaches Initiatives, where the kinds and their button live.
  await page.keyboard.press('ArrowRight')
  await expect(dialog.getByRole('tab', { name: 'Initiatives' })).toHaveAttribute('aria-selected', 'true')
  await expect(dialog.getByRole('button', { name: 'New initiative kind' })).toBeVisible()
  await expect(
    dialog.locator('#board-settings-panel-initiatives').getByText('Initiative kinds', { exact: true }),
  ).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'New card type' })).toHaveCount(0)
  await dialog.getByRole('tab', { name: 'Initiatives' }).focus()

  // The next arrow reaches Tags, where its list and button live.
  await page.keyboard.press('ArrowRight')
  await expect(dialog.getByRole('tab', { name: 'Tags' })).toHaveAttribute('aria-selected', 'true')
  await expect(dialog.getByRole('button', { name: 'New tag' })).toBeVisible()
  await expect(dialog.locator('#board-settings-panel-tags').getByPlaceholder('Define a new tag…')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'New tag' }).click()
  await expect(dialog.locator('#board-settings-panel-tags').getByPlaceholder('Define a new tag…')).toBeVisible()

  // End lands on Export, the rarely used tab at the far end.
  await dialog.getByRole('tab', { name: 'Tags' }).focus()
  await page.keyboard.press('End')
  await expect(dialog.getByRole('tab', { name: 'Export' })).toHaveAttribute('aria-selected', 'true')
  await expect(dialog.getByRole('button', { name: 'Export CSV' })).toBeVisible()

  await dialog.getByRole('button', { name: 'Done' }).click()
  await expect(dialog).toHaveCount(0)
})

test('a new type and kind start from colours the vocabulary is not using', async ({ page }) => {
  await openBoard(page)
  const palette = await page.evaluate(() => {
    const raw = localStorage.getItem('kanbantoolkit-state-v3')
    if (!raw) return { types: [], kinds: [] }
    const parsed = JSON.parse(raw) as { state?: Record<string, unknown> }
    const state = (parsed.state ?? parsed) as {
      issueTypes: Array<{ color: string }>
      boards: Array<{ id: string; initiativeTypes?: Array<{ color: string }> }>
    }
    return {
      types: state.issueTypes.map((type) => type.color.toLowerCase()),
      kinds: (state.boards.find((board) => board.id === 'b-portfolio')?.initiativeTypes ?? []).map((kind) =>
        kind.color.toLowerCase(),
      ),
    }
  })

  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Cards', exact: true }).click()

  const typeColour = () => dialog.getByRole('button', { name: 'Edit New type appearance' }).getAttribute('data-color')
  await dialog.getByRole('button', { name: 'New card type' }).click()
  const newType = await typeColour()
  expect(palette.types).not.toContain(newType)

  // Once a colour is spent, the next new type starts from the next free one.
  await dialog.getByPlaceholder('Define a new card type…').fill('Colour probe')
  await dialog.getByRole('button', { name: 'Add type' }).click()
  await expect(dialog.getByText('Colour probe').first()).toBeVisible()
  await dialog.getByRole('button', { name: 'New card type' }).click()
  await expect.poll(typeColour).not.toBe(newType)
  const nextType = await typeColour()
  expect(palette.types).not.toContain(nextType)
  await page.keyboard.press('Escape')

  // Kinds are per board: the Growth value stream defines Workstream and Enabler.
  await page.goto('/app?board=b-portfolio')
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const kinds = page.locator('[data-board-settings]')
  await kinds.getByRole('tab', { name: 'Initiatives', exact: true }).click()
  await kinds.getByRole('button', { name: 'New initiative kind' }).click()
  expect(palette.kinds).not.toContain(
    await kinds.getByRole('button', { name: 'Edit New kind appearance' }).getAttribute('data-color'),
  )
})

test('a vocabulary colour is a preset, named for the reader', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Cards', exact: true }).click()
  await dialog.getByRole('button', { name: 'New card type' }).click()

  const trigger = dialog.getByRole('button', { name: 'Edit New type appearance' })
  await trigger.click()
  const presets = dialog.getByRole('group', { name: 'New type colour presets' })
  const icons = dialog.getByRole('group', { name: 'New type icon' })
  await expect(presets.getByRole('button')).toHaveCount(18)
  await expect(icons.getByRole('button', { name: 'Default icon' })).toBeVisible()
  // A swatch has a name a person can hear, not only a colour a person can see.
  for (const name of ['Sky', 'Violet', 'Rose', 'Emerald', 'Red', 'Yellow', 'Green', 'Blue', 'Purple', 'Fuchsia']) {
    await expect(presets.getByRole('button', { name })).toBeVisible()
  }
  await presets.getByRole('button', { name: 'Purple' }).click()
  await expect(trigger).toHaveAttribute('data-color', '#a855f7')
  // The combined picker stays open after one choice so the icon can follow in the same visit.
  await expect(trigger).toHaveAttribute('aria-expanded', 'true')
  // Escape closes the picker, not the settings dialog it sits in.
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')

  // Initiative kinds and tags offer the same combined presets and icon choices.
  await dialog.getByRole('tab', { name: 'Initiatives', exact: true }).click()
  await dialog.getByRole('button', { name: 'New initiative kind' }).click()
  await dialog.getByRole('button', { name: 'Edit New kind appearance' }).click()
  await expect(dialog.getByRole('group', { name: 'New kind colour presets' }).getByRole('button')).toHaveCount(18)
  await expect(dialog.getByRole('group', { name: 'New kind icon' }).getByRole('button', { name: 'Default icon' })).toBeVisible()
  await page.keyboard.press('Escape')

  await dialog.getByRole('tab', { name: 'Tags', exact: true }).click()
  await dialog.getByRole('button', { name: 'New tag' }).click()
  await dialog.getByRole('button', { name: 'Edit New tag appearance' }).click()
  await expect(dialog.getByRole('group', { name: 'New tag colour presets' }).getByRole('button')).toHaveCount(18)
  await expect(dialog.getByRole('group', { name: 'New tag icon' }).getByRole('button', { name: 'No icon' })).toBeVisible()
  await page.keyboard.press('Escape')
})

test('a workflow can carry an optional sub-header, written in edit mode', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)

  const initiatives = page.getByRole('textbox', { name: 'Initiatives description' })
  const cards = page.getByRole('textbox', { name: 'Cards description' })
  await expect(initiatives).toHaveAttribute('placeholder', 'Describe this workflow (optional)')
  await initiatives.fill('Where the bets live.')
  await cards.fill('Delivery, from idea to done.')
  await saveBoard(page)

  // Read mode shows the board's own line, and nothing when it has none.
  await expect(page.getByText('Where the bets live.')).toBeVisible()
  await expect(page.getByText('Delivery, from idea to done.')).toBeVisible()

  // It is design, not view state: a reload still has it.
  await page.reload()
  await expect(page.getByText('Where the bets live.')).toBeVisible()

  // Clearing one line leaves the other, and leaves no empty line behind.
  await editBoard(page)
  await page.getByRole('button', { name: 'Clear Initiatives description' }).click()
  await saveBoard(page)
  await expect(page.getByText('Where the bets live.')).toHaveCount(0)
  await expect(page.getByText('Delivery, from idea to done.')).toBeVisible()
})

test('a board type is named, never offered as a setting', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await expect(dialog).toBeVisible()

  // The dialog's header names the board's type. General does not repeat it as a field, and there is
  // no chooser and no warning-and-proceed path either: a type fixed at creation is not a setting.
  await expect(dialog.getByText('Team', { exact: true })).toHaveCount(1)
  await expect(dialog).not.toContainText('Flight-level')
  await expect(dialog.getByRole('button', { name: 'Program', exact: true })).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: 'Portfolio', exact: true })).toHaveCount(0)
  await expect(dialog.locator('[data-board-band-fixed]')).toHaveCount(0)
})

test('a folded column at any depth is a strip, and its outline is not clipped', async ({ page }) => {
  await openBoard(page)

  const fold = (name: string) => laneRegion(page, name).getByTitle('Collapse column').click()
  const strip = (name: string) => page.locator('[role="treeitem"][aria-expanded="false"]').filter({ hasText: name })

  // A top-level column folds to a 36px rail. Its wrapper must not round or clip the rail's own
  // outline: the blue border of Not Started used to be cut at the corners.
  await fold('Not Started')
  const notStarted = strip('Not Started')
  await expect(notStarted).toBeVisible()
  const top = await notStarted.evaluate((el) => {
    const box = el.getBoundingClientRect()
    const wrapper = el.parentElement
    return {
      width: box.width,
      radius: wrapper ? getComputedStyle(wrapper).borderRadius : '',
      overflow: wrapper ? getComputedStyle(wrapper).overflow : '',
    }
  })
  expect(top.width).toBeLessThan(50)
  expect(top.radius).toBe('0px')
  expect(top.overflow).toBe('visible')

  // Dev is a cell of a columns-split inside In Progress, and it folds now too. The rail keeps its
  // 36px width but sits inset from the parent column, so the parent's rounded overflow cannot
  // shave its outline.
  await fold('Dev')
  const dev = strip('Dev')
  await expect(dev).toBeVisible()
  expect((await dev.boundingBox())!.width).toBeLessThan(50)
  const inside = await dev.evaluate((el) => {
    const parent = el.closest('[role="treeitem"][aria-expanded="true"]')
    if (!parent) return null
    const rail = el.getBoundingClientRect()
    const column = parent.getBoundingClientRect()
    return { left: rail.left - column.left, right: column.right - rail.right }
  })
  expect(inside).not.toBeNull()
  expect(inside!.left).toBeGreaterThanOrEqual(5)
  expect(inside!.right).toBeGreaterThanOrEqual(5)
  await expect(laneRegion(page, 'Dev')).toHaveCount(0)
})

test('a folded row is an inset rounded strip with its count on the right', async ({ page }) => {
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
      }>
      placements: Array<{ itemId: string; boardId: string; laneId: string }>
    }
    const flow = state.flows.find((f) => f.boardId === 'b-atlas' && f.name === 'Cards')!
    const doing = state.lanes.find((l) => l.flowId === flow.id && l.stage === 'inProgress')!
    const oldKids = state.lanes.filter((l) => l.parentId === doing.id).map((l) => l.id)
    state.lanes = state.lanes.filter((l) => !oldKids.includes(l.id))
    doing.orientation = 'rows'
    state.lanes.push({
      id: 'row-one',
      boardId: 'b-atlas',
      parentId: doing.id,
      order: 0,
      name: 'Row One',
      flowId: flow.id,
    })
    state.lanes.push({
      id: 'row-two',
      boardId: 'b-atlas',
      parentId: doing.id,
      order: 1,
      name: 'Row Two',
      flowId: flow.id,
    })
    let moved = 0
    for (const p of state.placements) {
      if (p.boardId !== 'b-atlas' || !oldKids.includes(p.laneId)) continue
      p.laneId = moved % 2 === 0 ? 'row-one' : 'row-two'
      moved += 1
    }
    localStorage.setItem(key, JSON.stringify(stored))
  }, STORE_KEY)
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  await expect(page.locator('[data-card-id]').first()).toBeVisible()

  // Fold the last row: the earlier row takes the remaining height, so the strip sits flush at
  // the bottom of its column instead of leaving a gap beneath it.
  await page.getByTitle('Collapse row').last().click()
  const strip = page.locator('[role="treeitem"][aria-expanded="false"]').filter({ hasText: 'Row Two' })
  await expect(strip).toBeVisible()
  const look = await strip.evaluate((el) => {
    const box = el.getBoundingClientRect()
    const wrapper = el.parentElement!.getBoundingClientRect()
    const column = el.closest('[role="treeitem"][aria-expanded="true"]')!.getBoundingClientRect()
    const style = getComputedStyle(el)
    return {
      width: box.width,
      height: box.height,
      radius: style.borderRadius,
      background: style.backgroundColor,
      top: style.borderTopColor,
      bottom: style.borderBottomColor,
      leftBorder: parseFloat(style.borderLeftWidth),
      rightBorder: parseFloat(style.borderRightWidth),
      topLeftRadius: parseFloat(style.borderTopLeftRadius),
      bottomLeftRadius: parseFloat(style.borderBottomLeftRadius),
      topRightRadius: parseFloat(style.borderTopRightRadius),
      bottomRightRadius: parseFloat(style.borderBottomRightRadius),
      leftGap: box.left - wrapper.left,
      rightGap: wrapper.right - box.right,
      bottomGap: column.bottom - box.bottom,
    }
  })
  expect(look.width, 'a folded row is a horizontal strip, not a 36px vertical rail').toBeGreaterThan(200)
  expect(look.height, 'the strip is one compact line').toBeLessThan(64)
  expect(look.leftBorder, 'the side borders stay visible').toBeGreaterThanOrEqual(1)
  expect(look.rightBorder, 'the side borders stay visible').toBeGreaterThanOrEqual(1)
  for (const radius of [look.topLeftRadius, look.topRightRadius, look.bottomLeftRadius, look.bottomRightRadius]) {
    expect(radius, 'like a folded column, the strip has rounded corners on every side').toBeGreaterThan(0)
  }
  expect(look.leftGap, 'the strip keeps space from the left side of the column').toBeGreaterThanOrEqual(4)
  expect(look.rightGap, 'the strip keeps space from the right side of the column').toBeGreaterThanOrEqual(4)
  expect(look.bottomGap, 'the strip keeps space from the bottom like a folded column').toBeGreaterThanOrEqual(4)
  expect(look.background, 'it wears the stage accent tint').not.toBe('rgba(0, 0, 0, 0)')
  expect(look.top).toBe(look.bottom)

  // The pattern puts the count on the right of the name.
  const name = (await strip.getByText('Row Two', { exact: true }).boundingBox())!
  const count = (await strip.locator('[data-lane-count]').boundingBox())!
  expect(count.x, 'the count sits to the right of the name').toBeGreaterThanOrEqual(name.x + name.width)
  await expect(strip.locator('[data-lane-count]')).toHaveAttribute('title', /^\d+ cards?/)
  await expect(strip.getByTitle('Expand').first()).toBeVisible()
  await expect(strip.locator('[data-card-id]')).toHaveCount(0)

  await strip.getByTitle('Expand').first().click()
  const rowTwo = page.locator('[data-lane-cell]').filter({ hasText: 'Row Two' })
  await expect(rowTwo).toBeVisible()
  await expect(rowTwo.locator('[data-card-id]').first()).toBeVisible()
})

test('a folded column keeps its stage header when it expands again', async ({ page }) => {
  await openBoard(page)
  const header = (locator: ReturnType<typeof page.locator>) => locator.locator('[data-lane-header]').first()

  // The initiatives flow: In Progress wears violet.
  const initiatives = page.locator('[data-workflow="initiatives"]')
  const initiativeColumn = () => initiatives.locator('[data-section-id]').filter({ hasText: 'IN PROGRESS' }).first()
  await expect(header(initiativeColumn())).toHaveClass(/bg-violet-200/)
  await initiativeColumn().getByTitle('Collapse column').first().click()
  await expect(initiatives.getByTitle('Expand').first()).toBeVisible()
  await initiatives.getByTitle('Expand').first().click()
  await expect(header(initiativeColumn())).toHaveClass(/bg-violet-200/)

  // The cards flow uses the same stage header on its top-level columns.
  const cards = page.locator('[data-flow-band]').first()
  const cardColumn = () =>
    cards
      .locator('[role="treeitem"][aria-level="2"]:not([data-lane-cell])')
      .filter({ hasText: 'IN PROGRESS' })
      .first()
  await expect(header(cardColumn())).toHaveClass(/bg-violet-200/)
  await cardColumn().getByTitle('Collapse column').first().click()
  await expect(cards.getByTitle('Expand').first()).toBeVisible()
  await cards.getByTitle('Expand').first().click()
  await expect(header(cardColumn())).toHaveClass(/bg-violet-200/)
})

test('lane info icons take a stage-offset ink colour', async ({ page }) => {
  await openBoard(page)
  // Give each top-level column a policy (and clear the demo WIP limit so Not Started is not white
  // on a breach header), then check its info icon wears its stage's offset ink.
  const changed = await page.evaluate((key) => {
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: {
        flows?: Array<{ id: string; boardId: string; name: string }>
        lanes?: Array<{
          id: string
          boardId: string
          parentId: string | null
          flowId: string
          name: string
          description?: string
          wipLimit?: number
        }>
      }
    }
    const state = parsed.state
    if (!state?.flows || !state.lanes) return false
    const flow = state.flows.find((entry) => entry.boardId === 'b-atlas' && entry.name === 'Cards')
    if (!flow) return false
    const root = state.lanes.find((lane) => lane.flowId === flow.id && lane.parentId === null)
    if (!root) return false
    for (const lane of state.lanes.filter((entry) => entry.flowId === flow!.id && entry.parentId === root.id)) {
      lane.description = `${lane.name} policy`
      lane.wipLimit = undefined
    }
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  }, STORE_KEY)
  expect(changed).toBe(true)
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()

  const cards = page.locator('[data-workflow="cards"]').first()
  const infoFor = (name: string) =>
    cards
      .locator('[data-lane-header]')
      .filter({ has: page.locator('[data-lane-name]', { hasText: new RegExp(`^${name}$`) }) })
      .first()
      .getByRole('button', { name: 'Lane info' })
  for (const [name, tone] of [
    ['Backlog', 'text-slate-600'],
    ['Not Started', 'text-blue-700'],
    ['In Progress', 'text-violet-700'],
    ['Done', 'text-emerald-700'],
  ] as const) {
    const info = infoFor(name)
    await expect(info, `${name} info control`).toBeVisible()
    await expect(info).toHaveClass(new RegExp(tone))
  }
  // A nested cell in a stage also takes that stage's offset ink.
  await expect(infoFor('Test')).toHaveClass(/text-violet-700/)
})

test('the fold and policy controls have usable hit targets', async ({ page }) => {
  await openBoard(page)
  const size = async (locator: ReturnType<typeof page.locator>) => {
    const box = await locator.first().boundingBox()
    expect(box, 'the control is on the board').not.toBeNull()
    return Math.min(box!.width, box!.height)
  }

  // A 16px chevron is a decoration, not a target: a column's fold, a workflow's fold and the
  // lane-info control all clear a 24px square, and its glyph carries the larger info mark.
  expect(await size(page.getByTitle('Collapse column'))).toBeGreaterThanOrEqual(24)
  expect(await size(page.getByRole('button', { name: /^Collapse Cards/ }))).toBeGreaterThanOrEqual(24)
  const laneInfo = page.getByRole('button', { name: 'Lane info' }).first()
  expect(await size(laneInfo)).toBeGreaterThanOrEqual(24)
  const glyph = (await laneInfo.locator('svg').boundingBox())!
  expect(Math.min(glyph.width, glyph.height)).toBeGreaterThanOrEqual(15)

  // The folded rail's expand control is the only way back, so it is a real target too.
  await page.getByTitle('Collapse column').first().click()
  expect(await size(page.getByTitle('Expand'))).toBeGreaterThanOrEqual(24)
})
