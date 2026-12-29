import { expect, test } from '@playwright/test'
import { cardsIn, dropAtEnd, lane, laneRegion, openBoard } from './support'

test('a cell can list exit criteria, blocks a move while one is open, and a card ticks it', async ({ page }) => {
  await openBoard(page)
  const backlog = laneRegion(page, 'Committed')
  const [cardId] = await cardsIn(page, 'Committed')
  const card = page.locator(`[data-card-id="${cardId}"]`)

  // The cell lists none, so the card drawer offers no section.
  await card.click({ position: { x: 40, y: 30 } })
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByText('Exit criteria', { exact: true })).toHaveCount(0)
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)

  // Add a criterion in the cell's lane settings and save the design.
  await page.getByRole('button', { name: 'Edit layout' }).click()
  await backlog.getByRole('button', { name: 'Column properties' }).click()
  const settings = page.locator('[data-lane-settings]')
  await expect(settings.getByText('Items must complete these steps before moving forward.')).toBeVisible()
  // The cell menu keeps Policy before Exit criteria, without the removed helper lines.
  await expect(settings.getByText(/Committed defaults to Queue/)).toHaveCount(0)
  await expect(settings.getByText(/Flow efficiency counts/)).toHaveCount(0)
  await expect(settings.getByText(/Shown to the board via the lane's info icon/)).toHaveCount(0)
  const policyBox = (await settings.locator('label[for="lane-policy"]').boundingBox())!
  const exitBox = (await settings.getByText('Exit criteria', { exact: true }).boundingBox())!
  expect(policyBox.y).toBeLessThan(exitBox.y)
  await settings.getByLabel('New exit criterion').fill('Ready for review')
  await settings.getByRole('button', { name: 'Add exit criterion' }).click()
  await expect(settings.getByRole('textbox', { name: 'Exit criterion 1', exact: true })).toHaveValue('Ready for review')
  await settings.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Save' }).click()

  // The cell's info tooltip carries the criteria too, even when it has no policy of its own.
  await backlog.getByRole('button', { name: 'Lane info' }).hover()
  const infoTip = page.getByRole('tooltip')
  await expect(infoTip).toBeVisible()
  await expect(infoTip).toContainText('Exit criteria')
  await expect(infoTip).toContainText('Ready for review')
  await page.mouse.move(0, 0)

  // The Full card wears the checklist below its footer: the criterion is visible and unticked.
  const checklist = card.locator('[data-card-exit-criteria-list]')
  await expect(card).toHaveAttribute('data-card-exit-criteria', 'open')
  await expect(checklist).toBeVisible()
  await expect(checklist).toContainText('Exit criteria')
  await expect(checklist).toContainText('0/1')
  await expect(checklist).toHaveAttribute('title', /0 of 1 ticked.*1 remaining before this card can move forward/)
  const criterion = checklist.getByRole('button', { name: 'Ready for review' })
  await expect(criterion).toHaveAttribute('aria-pressed', 'false')
  const checklistStyle = await checklist.evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      top: style.paddingTop,
      bottom: style.paddingBottom,
      left: style.paddingLeft,
      right: style.paddingRight,
    }
  })
  expect(checklistStyle).toEqual({ top: '4px', bottom: '4px', left: '6px', right: '6px' })
  const criterionStyle = await criterion.evaluate((el) => {
    const style = getComputedStyle(el)
    return { top: style.paddingTop, bottom: style.paddingBottom }
  })
  expect(criterionStyle).toEqual({ top: '1px', bottom: '1px' })

  // With the criterion still open the card cannot move forward out of Committed. While it is dragged over
  // Done the drop preview itself refuses — amber/rose blocked gap, no-drop lane and cursor —
  // and the drop springs back with the visible warning.
  const title = (await card.getAttribute('aria-label'))!
  const cardBox = (await card.boundingBox())!
  const doneBox = (await lane(page, 'Done').boundingBox())!
  await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 18)
  await page.mouse.down()
  await page.mouse.move(doneBox.x + doneBox.width / 2, doneBox.y + doneBox.height - 10, { steps: 12 })
  const doneLane = lane(page, 'Done')
  await expect(doneLane).toHaveAttribute('data-drop-refusal', '')
  const blockedGap = doneLane.locator('[data-drop-placeholder][data-drop-blocked]')
  await expect(blockedGap).toBeVisible()
  await expect(blockedGap).not.toContainText('Exit criteria open')
  // The explanation is on the drag layer, in front of the dragged card rather than under it.
  const refusalHint = page.locator('[data-drag-layer] [data-drag-refusal]')
  await expect(refusalHint).toBeVisible()
  await expect(refusalHint).toContainText('Exit criteria open')
  await expect(refusalHint).toContainText('Committed has 1 unticked exit criterion.')
  await expect(page.locator('[data-workflow="cards"]').first()).toHaveAttribute('data-drop-refusal', '')
  await expect(doneLane).toHaveCSS('cursor', 'not-allowed')
  // The refusal is the rose gap and the hint: no ring around the whole target column.
  expect(await doneLane.evaluate((el) => getComputedStyle(el).boxShadow)).toBe('none')
  await page.mouse.up()
  await expect(page.locator('[data-announcer]')).toContainText('was not moved')
  await expect(page.locator('[data-announcer]')).toContainText('Committed has 1 unticked exit criterion.')
  await expect.poll(() => cardsIn(page, 'Committed')).toContain(cardId)
  await expect.poll(() => cardsIn(page, 'Done')).not.toContain(cardId)

  const notice = page.locator('[data-move-blocked]')
  await expect(notice).toBeVisible()
  await expect(notice).toContainText(`${title} was not moved`)
  await expect(notice).toContainText('Committed has 1 unticked exit criterion.')
  await expect(notice).toContainText('Still unticked:')
  await expect(notice).toContainText('Ready for review')
  await expect(notice.getByRole('button', { name: 'Review exit criteria' })).toHaveCount(0)

  // It dismisses manually…
  await notice.getByRole('button', { name: 'Dismiss', exact: true }).click()
  await expect(notice).toHaveCount(0)

  // …and on its own timer after another refused attempt.
  await dropAtEnd(page, cardId, 'Done')
  await expect(notice).toBeVisible()
  await expect(notice).toHaveCount(0, { timeout: 12_000 })

  // Tick the criterion straight on the card face: it does not open the drawer, the checklist turns
  // emerald, and the drawer agrees when the card is opened.
  await criterion.click()
  await expect(criterion).toHaveAttribute('aria-pressed', 'true')
  await expect(panel).toHaveCount(0)
  const moved = page.locator(`[data-card-id="${cardId}"]`)
  await expect(moved).toHaveAttribute('data-card-exit-criteria', 'done')
  await expect(checklist).toHaveAttribute('data-exit-criteria', 'done')
  await expect(checklist).toContainText('1/1')

  await card.click({ position: { x: 40, y: 30 } })
  await expect(panel.getByText('1 of 1 done', { exact: true })).toBeVisible()
  await expect(panel.getByRole('button', { name: 'Ready for review' })).toHaveAttribute('aria-pressed', 'true')
  await panel.getByRole('button', { name: 'Flow & History' }).click()
  await expect(panel).toContainText('Ticked exit criterion “Ready for review”')
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)

  await page.reload()
  await expect(laneRegion(page, 'Committed')).toBeVisible()
  await expect(moved).toHaveAttribute('data-card-exit-criteria', 'done')
  await expect(moved.locator('[data-card-exit-criteria-list]')).toContainText('1/1')
  await expect(moved.locator('[data-card-exit-criteria-list]').getByRole('button', { name: 'Ready for review' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )

  // The indicator adapts to every detail level. Summary shows the chip; Compact and Mini draw
  // no exit-criteria marker, keeping the counts in their accessible name and hover reading.
  await page.getByRole('radio', { name: 'Summary' }).click()
  await expect(moved).toHaveAttribute('data-card-detail', 'summary')
  await expect(moved.locator('[data-card-footer] [data-exit-criteria]')).toContainText('Exit criteria')
  await page.getByRole('radio', { name: 'Compact' }).click()
  await expect(moved).toHaveAttribute('data-card-detail', 'compact')
  await expect(moved.locator('[data-exit-criteria]')).toHaveCount(0)
  await expect(moved).toHaveAttribute('aria-label', /Exit criteria 1 of 1 ticked/)
  await moved.hover()
  await expect(page.locator('[data-mini-hover-card]')).toContainText('Exit criteria')
  await page.mouse.move(2, 2)
  await page.getByRole('radio', { name: 'Mini' }).click()
  await expect(moved).toHaveAttribute('data-card-detail', 'mini')
  await expect(moved.locator('[data-card-marker="exit-criteria"]')).toHaveCount(0)
  await expect(moved).toHaveAttribute('aria-label', /Exit criteria 1 of 1 ticked/)
  await moved.hover()
  await expect(page.locator('[data-mini-hover-card]')).toContainText('Exit criteria')
  await page.mouse.move(2, 2)
  await page.getByRole('radio', { name: 'Full' }).click()
  await expect(moved).toHaveAttribute('data-card-detail', 'full')
  await expect(moved.locator('[data-card-exit-criteria-list]')).toBeVisible()
  await expect(moved.locator('[data-card-exit-criteria-list]')).toContainText('1/1')

  // All criteria are ticked, so the card is free to move forward out of the cell.
  await dropAtEnd(page, cardId, 'Done')
  await expect.poll(() => cardsIn(page, 'Done')).toContain(cardId)
  await expect.poll(() => cardsIn(page, 'Committed')).not.toContain(cardId)
  // Done lists no criteria for that cell, so the moved card wears no such indicator there.
  expect(await page.locator(`[data-card-id="${cardId}"]`).getAttribute('data-card-exit-criteria')).toBeNull()
  await expect(page.locator(`[data-card-id="${cardId}"] [data-card-exit-criteria-list]`)).toHaveCount(0)
})

test('shift-clicking an exit criterion selects its card instead of ticking it', async ({ page }) => {
  await openBoard(page)
  const backlog = laneRegion(page, 'Committed')
  await page.getByRole('button', { name: 'Edit layout' }).click()
  await backlog.getByRole('button', { name: 'Column properties' }).click()
  const settings = page.locator('[data-lane-settings]')
  await settings.getByLabel('New exit criterion').fill('Ready for review')
  await settings.getByRole('button', { name: 'Add exit criterion' }).click()
  await settings.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Save' }).click()

  const [cardId] = await cardsIn(page, 'Committed')
  const card = page.locator(`[data-card-id="${cardId}"]`)
  const criterion = card.locator('[data-card-exit-criteria-list]').getByRole('button', { name: 'Ready for review' })
  await criterion.click({ modifiers: ['Shift'] })
  await expect(criterion).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-bulk-actions]')).toContainText('1 selected')
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)

  // A plain click still ticks the criterion.
  await criterion.click()
  await expect(criterion).toHaveAttribute('aria-pressed', 'true')
})

test("a cell's info tooltip shows its exit criteria below its policy", async ({ page }) => {
  await openBoard(page)
  const notStarted = laneRegion(page, 'Committed')
  await page.getByRole('button', { name: 'Edit layout' }).click()
  await notStarted.getByRole('button', { name: 'Column properties' }).click()
  const settings = page.locator('[data-lane-settings]')
  await settings.getByLabel('New exit criterion').fill('Owner confirmed')
  await settings.getByRole('button', { name: 'Add exit criterion' }).click()
  await settings.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Save' }).click()

  await notStarted.getByRole('button', { name: 'Lane info' }).hover()
  const tooltip = page.getByRole('tooltip')
  await expect(tooltip).toBeVisible()
  await expect(tooltip.locator('[data-lane-info-section="policy"]')).toContainText('Pull one card at a time.')
  const criteria = tooltip.locator('[data-lane-info-section="exit-criteria"]')
  await expect(criteria).toContainText('Exit criteria')
  await expect(criteria).toContainText('Owner confirmed')
  const order = await tooltip.evaluate((el) => {
    const policy = el.querySelector('[data-lane-info-section="policy"]')!.getBoundingClientRect()
    const exit = el.querySelector('[data-lane-info-section="exit-criteria"]')!.getBoundingClientRect()
    return { policyBottom: policy.bottom, exitTop: exit.top }
  })
  expect(order.exitTop).toBeGreaterThanOrEqual(order.policyBottom)
})

test("a parent lane's exit criteria are inherited by its child cells", async ({ page }) => {
  await openBoard(page)
  const cards = page.locator('[data-workflow="cards"]').first()
  await page.getByRole('button', { name: 'Edit layout' }).click()
  const parentHeader = cards.locator('[data-lane-header]').filter({ hasText: 'In Progress' }).first()
  await parentHeader.getByRole('button', { name: 'Column properties' }).click()
  const settings = page.locator('[data-lane-settings]')
  await settings.getByLabel('New exit criterion').fill('Parent gate')
  await settings.getByRole('button', { name: 'Add exit criterion' }).click()
  await settings.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Save' }).click()

  // The parent's own info control still names the gate it owns.
  await parentHeader.getByRole('button', { name: 'Lane info' }).hover()
  await expect(page.getByRole('tooltip')).toContainText('Parent gate')
  await page.mouse.move(0, 0)

  // Cards in the child cells read the inherited gate.
  for (const cardTitle of ['Rebuild the signup form', 'Signup validation on retry']) {
    const card = page.locator('[data-workflow="cards"] [data-card-id]').filter({ hasText: cardTitle }).first()
    await expect(card).toHaveAttribute('data-card-exit-criteria', 'open')
    await expect(card.locator('[data-card-exit-criteria-list]')).toContainText('Parent gate')
  }

  // Inherited criteria do not give the children an info control of their own. Dev has no own
  // policy or criteria, so it has none; Test's own policy still has its own icon, whose tooltip
  // must not pretend the inherited parent gate belongs to Test.
  await expect(laneRegion(page, 'Dev').getByRole('button', { name: 'Lane info' })).toHaveCount(0)
  await laneRegion(page, 'Test').getByRole('button', { name: 'Lane info' }).hover()
  const testTip = page.getByRole('tooltip')
  await expect(testTip).toContainText('Definition of done')
  await expect(testTip.locator('[data-lane-info-section="exit-criteria"]')).toHaveCount(0)
  await expect(testTip).not.toContainText('Parent gate')
  await page.mouse.move(0, 0)
})

test('unticked exit criteria do not block moving a card backwards', async ({ page }) => {
  await openBoard(page)
  await page.getByRole('button', { name: 'Edit layout' }).click()
  const inProgress = page
    .locator('[data-workflow="cards"] [data-lane-header]')
    .filter({ hasText: 'In Progress' })
    .first()
  await inProgress.getByRole('button', { name: 'Column properties' }).click()
  const settings = page.locator('[data-lane-settings]')
  await settings.getByLabel('New exit criterion').fill('Ready to advance')
  await settings.getByRole('button', { name: 'Add exit criterion' }).click()
  await settings.getByRole('button', { name: 'Done' }).click()
  await page.getByRole('button', { name: 'Save' }).click()

  const [cardId] = await cardsIn(page, 'Dev')
  expect(cardId).toBeTruthy()
  const card = page.locator(`[data-card-id="${cardId}"]`)
  const cardBox = (await card.boundingBox())!
  const committedBox = (await lane(page, 'Committed').boundingBox())!
  await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 18)
  await page.mouse.down()
  await page.mouse.move(committedBox.x + committedBox.width / 2, committedBox.y + committedBox.height - 10, { steps: 12 })
  // The backwards destination offers the ordinary gap and no refusal hint.
  await expect(lane(page, 'Committed')).not.toHaveAttribute('data-drop-refusal')
  await expect(lane(page, 'Committed').locator('[data-drop-blocked]')).toHaveCount(0)
  await expect(page.locator('[data-drag-refusal]')).toHaveCount(0)
  await page.mouse.up()
  await expect.poll(() => cardsIn(page, 'Committed')).toContain(cardId)
  await expect(page.locator('[data-move-blocked]')).toHaveCount(0)
})

test('a sub-column parent’s gate allows moves between its own subcolumns but not out of it', async ({ page }) => {
  await openBoard(page)
  await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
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
        exitCriteria?: Array<{ id: string; text: string }>
      }>
      placements: Array<{ itemId: string; boardId: string; laneId: string }>
    }
    const flow = state.flows.find((entry) => entry.boardId === 'b-atlas' && entry.name === 'Cards')!
    const doing = state.lanes.find((lane) => lane.flowId === flow.id && lane.stage === 'inProgress')!
    const dev = state.lanes.find((lane) => lane.parentId === doing.id && lane.name === 'Dev')!
    const test = state.lanes.find((lane) => lane.parentId === doing.id && lane.name === 'Test')!
    doing.orientation = 'rows'
    dev.orientation = 'columns'
    dev.exitCriteria = [{ id: 'dev-accepted', text: 'Dev accepted' }]
    const oldKids = state.lanes.filter((lane) => lane.parentId === dev.id).map((lane) => lane.id)
    state.lanes = state.lanes.filter((lane) => !oldKids.includes(lane.id))
    state.lanes.push(
      { id: 'dev-col-1', boardId: 'b-atlas', parentId: dev.id, order: 0, name: 'Column 1', flowId: flow.id },
      { id: 'dev-col-2', boardId: 'b-atlas', parentId: dev.id, order: 1, name: 'Column 2', flowId: flow.id },
    )
    for (const placement of state.placements) {
      if (placement.boardId !== 'b-atlas') continue
      if ([doing.id, dev.id, test.id, ...oldKids].includes(placement.laneId)) placement.laneId = 'dev-col-1'
    }
    localStorage.setItem(key, JSON.stringify(stored))
  })
  await page.reload()
  await expect(page.locator('[data-board-toolbar]')).toBeVisible()
  const cardId = 'st-signup-rebuild'
  await expect.poll(() => cardsIn(page, 'Column 1')).toContain(cardId)

  // Dev owns the gate, so its info control shows it; its child columns inherit it for their
  // cards without gaining an info icon that claims the parent's criteria as their own.
  for (const child of ['Column 1', 'Column 2']) {
    await expect(laneRegion(page, child).getByRole('button', { name: 'Lane info' })).toHaveCount(0)
  }
  const devHeader = page.locator('[data-workflow="cards"] [data-lane-header]').filter({ hasText: 'Dev' }).first()
  await devHeader.getByRole('button', { name: 'Lane info' }).hover()
  const devTip = page.getByRole('tooltip')
  await expect(devTip.locator('[data-lane-info-section="exit-criteria"]')).toContainText('Dev accepted')
  await page.mouse.move(0, 0)

  // Both the Full card face and the drawer name Dev as the column applying the inherited gate.
  const card = page.locator(`[data-card-id="${cardId}"]`)
  const checklist = card.locator('[data-card-exit-criteria-list]')
  await expect(checklist.locator('[data-criterion-source]')).toContainText('via Dev')
  await expect(checklist.locator('[data-criterion-source]')).toHaveAttribute('title', 'Applied by Dev')
  await card.click({ position: { x: 40, y: 30 } })
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.locator('[data-criterion-source]')).toContainText('via Dev')
  await expect(panel.locator('[data-criterion-source]')).toHaveAttribute('title', 'Applied by Dev')
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)

  // Moving inside Dev — Column 1 to Column 2 — keeps Dev's gate out of the preview and the move.
  const cardBox = (await card.boundingBox())!
  const colTwo = lane(page, 'Column 2')
  const colTwoBox = (await colTwo.boundingBox())!
  await page.mouse.move(cardBox.x + cardBox.width / 2, cardBox.y + 18)
  await page.mouse.down()
  await page.mouse.move(colTwoBox.x + colTwoBox.width / 2, colTwoBox.y + 80, { steps: 12 })
  await expect(colTwo).not.toHaveAttribute('data-drop-refusal')
  await expect(page.locator('[data-drag-refusal]')).toHaveCount(0)
  await page.mouse.up()
  await expect.poll(() => cardsIn(page, 'Column 2')).toContain(cardId)

  // Leaving Dev for Done still asks for Dev's unticked criterion.
  const moved = page.locator(`[data-card-id="${cardId}"]`)
  await expect(moved).toHaveAttribute('data-card-exit-criteria', 'open')
  const movedBox = (await moved.boundingBox())!
  const doneLane = lane(page, 'Done')
  const doneBox = (await doneLane.boundingBox())!
  await page.mouse.move(movedBox.x + movedBox.width / 2, movedBox.y + 18)
  await page.mouse.down()
  await page.mouse.move(doneBox.x + doneBox.width / 2, doneBox.y + 80, { steps: 12 })
  await expect(doneLane).toHaveAttribute('data-drop-refusal', '')
  await expect(page.locator('[data-drag-refusal]')).toContainText('Exit criteria open')
  await page.mouse.up()
  await expect(page.locator('[data-move-blocked]')).toBeVisible()
  await expect.poll(() => cardsIn(page, 'Column 2')).toContain(cardId)
  await expect.poll(() => cardsIn(page, 'Done')).not.toContain(cardId)
})
