import { expect, test, type Page } from '@playwright/test'
import { cardsIn, dropAtEnd, lane, laneRegion, openBoard } from './support'

/**
 * Board design: the work is done in edit mode, and the draft only becomes the board on Save. So
 * each test saves before it asserts — the claim is about the board, not about the draft.
 */

const editBoard = (page: Page) => page.getByRole('button', { name: 'Edit layout' }).click()
const saveBoard = (page: Page) => page.getByRole('button', { name: 'Save' }).click()
const splitIntoColumns = (page: Page, name: string) =>
  laneRegion(page, name).getByRole('button', { name: 'Split this cell into columns' }).click()
/**
 * The Add control belongs to the *container*, and only a cell is a named region — so this is
 * found by its own title, and takes the first one, which is the Backlog split.
 */
const addColumn = (page: Page) =>
  page.getByRole('button', { name: 'Add a column to this split' }).first().click()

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
  await laneRegion(page, 'Column 3')
    .getByRole('button', { name: /Name, WIP limit and policy/ })
    .click()
  await expect(page.getByRole('button', { name: 'Remove lane' })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Remove lane' })).toHaveAttribute('title', /holds cards/)
  await page.keyboard.press('Escape')

  // The empty cell may go — and because Column 1 still holds cards, the split is not folded over
  // them: the cards stay exactly where they were.
  await laneRegion(page, 'Column 2')
    .getByRole('button', { name: /Name, WIP limit and policy/ })
    .click()
  await page.getByRole('button', { name: 'Remove lane' }).click()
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
    .getByRole('button', { name: /Name, WIP limit and policy/ })
    .click()
  const settings = page.locator('[data-lane-settings]')
  await expect(settings.getByLabel('Kind')).toHaveValue('queue')
  await settings.getByLabel('Kind').selectOption('active')
  await page.keyboard.press('Escape')
  await saveBoard(page)

  await expect(laneRegion(page, 'Not Started').getByRole('img', { name: 'Queue' })).toHaveCount(0)
})

test('a split In Progress column does not starve Backlog, and narrow chips truncate instead of overlapping', async ({ page }) => {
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
  // 280px floor (Backlog alone; In Progress as two of them plus the gap).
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
  const overlap = await card.locator('[data-card-header]').evaluate((header) => {
    const [chip, cluster] = [header.children[0], header.children[header.children.length - 1]]
    return chip.getBoundingClientRect().right - cluster.getBoundingClientRect().left
  })
  expect(overlap, 'the type chip does not overprint the badges').toBeLessThanOrEqual(2)
})

test('both workflows put the column editor controls on the header row', async ({ page }) => {
  await openBoard(page)
  await editBoard(page)

  const splitButton = page.getByRole('button', { name: 'Split this cell into columns' })
  const cardsHead = page.locator('[data-workflow="cards"] [data-lane-header]').filter({ has: splitButton }).first()
  const initiativesHead = page.locator('[data-workflow="initiatives"] [data-lane-header]').filter({ has: splitButton }).first()
  for (const [name, head] of [['cards', cardsHead], ['initiatives', initiativesHead]] as const) {
    const control = await head.getByRole('button', { name: 'Split this cell into columns' }).boundingBox()
    const count = await head.locator('[data-lane-count]').first().boundingBox()
    expect(control && count, `${name}: controls and count are on the header`).toBeTruthy()
    expect(
      Math.abs((control!.y + control!.height / 2) - (count!.y + count!.height / 2)),
      `${name}: the editor controls sit on the header row`,
    ).toBeLessThan(3)
  }
  const cardsBox = (await cardsHead.boundingBox())!
  const initiativesBox = (await initiativesHead.boundingBox())!
  expect(Math.abs(cardsBox.height - initiativesBox.height), 'both workflows draw the header the same height').toBeLessThan(3)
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
  const split = page.getByRole('button', { name: 'Split this cell into columns' })

  await expect(split).toHaveCount(0)
  await editBoard(page)
  expect(await split.count()).toBeGreaterThan(0)
  // Nothing changed, so Save has nothing to do: Cancel is the way out.
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(split).toHaveCount(0)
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

  const typeColour = (title: string) => dialog.getByTitle(title).getAttribute('data-color')
  await dialog.getByRole('button', { name: 'New card type' }).click()
  const newType = await typeColour('New type colour')
  expect(palette.types).not.toContain(newType)

  // Once a colour is spent, the next new type starts from the next free one.
  await dialog.getByPlaceholder('Define a new card type…').fill('Colour probe')
  await dialog.getByRole('button', { name: 'Add type' }).click()
  await expect(dialog.getByText('Colour probe').first()).toBeVisible()
  await dialog.getByRole('button', { name: 'New card type' }).click()
  await expect.poll(() => typeColour('New type colour')).not.toBe(newType)
  const nextType = await typeColour('New type colour')
  expect(palette.types).not.toContain(nextType)
  await page.keyboard.press('Escape')

  // Kinds are per board: the Growth value stream defines Workstream and Enabler.
  await page.goto('/app?board=b-portfolio')
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const kinds = page.locator('[data-board-settings]')
  await kinds.getByRole('tab', { name: 'Initiatives', exact: true }).click()
  await kinds.getByRole('button', { name: 'New initiative kind' }).click()
  expect(palette.kinds).not.toContain(await kinds.getByTitle('New kind colour').getAttribute('data-color'))
})

test('a vocabulary colour is a preset, named for the reader', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Board settings', exact: true }).click()
  const dialog = page.locator('[data-board-settings]')
  await dialog.getByRole('tab', { name: 'Cards', exact: true }).click()
  await dialog.getByRole('button', { name: 'New card type' }).click()

  const trigger = dialog.getByTitle('New type colour')
  await trigger.click()
  const presets = dialog.getByRole('group', { name: 'New type colour presets' })
  await expect(presets.getByRole('button')).toHaveCount(18)
  // A swatch has a name a person can hear, not only a colour a person can see.
  for (const name of ['Sky', 'Violet', 'Rose', 'Emerald', 'Red', 'Yellow', 'Green', 'Blue', 'Purple', 'Fuchsia']) {
    await expect(presets.getByRole('button', { name })).toBeVisible()
  }
  await presets.getByRole('button', { name: 'Purple' }).click()
  await expect(trigger).toHaveAttribute('data-color', '#a855f7')
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')
  // Escape closes the picker, not the settings dialog it sits in.
  await trigger.click()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeVisible()
  await expect(trigger).toHaveAttribute('aria-expanded', 'false')

  // Initiative kinds and tags offer the same presets from their own pickers.
  await dialog.getByRole('tab', { name: 'Initiatives', exact: true }).click()
  await dialog.getByRole('button', { name: 'New initiative kind' }).click()
  await dialog.getByTitle('New kind colour').click()
  await expect(dialog.getByRole('group', { name: 'New kind colour presets' }).getByRole('button')).toHaveCount(18)
  await page.keyboard.press('Escape')

  await dialog.getByRole('tab', { name: 'Tags', exact: true }).click()
  await dialog.getByRole('button', { name: 'New tag' }).click()
  await dialog.getByTitle('New tag colour').click()
  await expect(dialog.getByRole('group', { name: 'New tag colour presets' }).getByRole('button')).toHaveCount(18)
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
