import { expect, test } from '@playwright/test'
import { laneRegion, openBoard } from './support'

/**
 * The card face reads top-down: what the card *is* — its type and title, then the work it rolls up
 * to — then what it is asking a reader to look at, and finally, on one quiet rule at the foot, its
 * measurements: its sub-tasks, how long it has sat in the lane, and who has it.
 *
 * The roll-up is a decoration, not a door. It has spent releases in the foot row, where it crowded
 * exactly the facts that row is reserved for, and as a link, where pressing a card's own face opened
 * a different card in the drawer. These pin both halves: where it sits, and that it does nothing.
 */

/** The face's geometry, in one measurement: what is where, and on whose row. */
async function face(page: import('@playwright/test').Page, id: string) {
  return page.locator(`[data-card-id="${id}"]`).evaluate((card) => {
    const box = (node: Element | null) => {
      if (!node) return null
      const rect = node.getBoundingClientRect()
      return { top: Math.round(rect.top), bottom: Math.round(rect.bottom) }
    }
    return {
      rollup: box(card.querySelector('[title^="Rolls up to"]')),
      // The title is the card's own words, found by its text rather than by a class.
      title: box([...card.querySelectorAll('div')].find((d) => d.textContent?.trim() === 'Rebuild the signup form') ?? null),
      subtasks: box(card.querySelector('[title^="Sub-tasks"]')),
      age: box(card.querySelector('[title$="days in this lane"]')),
      people: box(card.querySelector('[class*="-space-x-"]')),
      // Anything a reader could press *on the roll-up itself*: there must be nothing, and the line
      // itself must not be the control.
      control:
        card.querySelector('button[title^="Rolls up to"], a[title^="Rolls up to"]') ??
        card.querySelector('[title^="Rolls up to"] button, [title^="Rolls up to"] a'),
    }
  })
}

test('the roll-up sits under the title, and the foot keeps its measurements', async ({ page }) => {
  await openBoard(page)

  // The seeded card that has all of them: a parent, sub-tasks, a lane age and an assignee.
  const shape = await face(page, 'st-signup-rebuild')
  expect(shape.rollup, 'the roll-up is on the face').not.toBeNull()
  expect(shape.title, 'the card has a title').not.toBeNull()
  expect(shape.subtasks, 'the card has sub-tasks').not.toBeNull()
  expect(shape.age, 'the card has a lane age').not.toBeNull()
  expect(shape.people, 'the card has an assignee').not.toBeNull()

  // Under the title: the card's own words first, then the parent it sits under.
  expect(shape.rollup!.top, 'the roll-up sits under the title').toBeGreaterThanOrEqual(shape.title!.bottom)
  // …and nothing on it is a control.
  expect(shape.control, 'the roll-up holds nothing to press').toBeNull()

  // The foot is one row: the three measurements line up with each other, and keep to themselves.
  const tops = [shape.subtasks!.top, shape.age!.top, shape.people!.top]
  expect(Math.max(...tops) - Math.min(...tops), 'the foot is one row of measurements').toBeLessThanOrEqual(8)
  expect(shape.rollup!.bottom, 'the roll-up stays out of the foot row').toBeLessThanOrEqual(Math.min(...tops))
})

test('a card title is the largest text on the card face at every detail level', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  const title = () => card.getByText('Rebuild the signup form', { exact: true })
  await expect(title()).toHaveCSS('font-size', '15px')
  // The type chip and marks stay at the smaller label step.
  await expect(card.getByText('User Story', { exact: true })).toHaveCSS('font-size', '11px')

  await page.getByRole('radio', { name: 'Summary' }).click()
  await expect(title()).toHaveCSS('font-size', '13px')
  await page.getByRole('radio', { name: 'Compact' }).click()
  await expect(title()).toHaveCSS('font-size', '13px')
})

test('tags sit at the left of the Full card footer', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-enterprise-sso"]')
  const footer = card.locator('[data-card-footer]')
  const tags = footer.locator('[title^="Tag:"]')
  await expect(tags).toHaveCount(2)
  await expect(card.locator('[title^="Tag:"]')).toHaveCount(2)
  const footerBox = (await footer.boundingBox())!
  const firstTag = (await tags.first().boundingBox())!
  expect(firstTag.x, 'the first tag sits at the footer’s left edge').toBeGreaterThanOrEqual(footerBox.x)
  expect(firstTag.x - footerBox.x).toBeLessThanOrEqual(16)
  expect(firstTag.y).toBeGreaterThanOrEqual(footerBox.y)
  expect(firstTag.y + firstTag.height).toBeLessThanOrEqual(footerBox.y + footerBox.height)

  // The wide initiative card puts its tags in the same left-foot slot.
  await page.goto('/app?board=b-nova')
  const initiative = page.locator('[data-workflow="initiatives"] [data-card-id="init-identity"]')
  await expect(initiative.locator('[data-card-footer] [title="Tag: security"]')).toBeVisible()
  await expect(initiative.locator('[title="Tag: security"]')).toHaveCount(1)
})

test('sub-tasks are the first fact in the card footer', async ({ page }) => {
  await openBoard(page)
  const footer = page.locator('[data-card-id="st-payment-retries"] [data-card-footer]')
  const order = await footer.evaluate((el) => {
    const row = el.firstElementChild
    return row ? [...row.children].map((child) => child.getAttribute('title') ?? child.textContent?.trim() ?? '') : []
  })
  expect(order[0]).toMatch(/^Sub-tasks/)
})

test('pressing the roll-up opens the card it sits on, not the card it names', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  const rollup = card.locator('[title^="Rolls up to"]')
  // The visible title, without the "Rolls up to" the screen reader is given.
  const parent = (await rollup.locator('span').last().innerText()).trim()
  expect(parent).not.toBe('')

  // It is not offered as a button or a link: a card has one gesture, and it opens this card.
  await expect(card.getByRole('button', { name: parent, exact: true })).toHaveCount(0)
  await expect(card.getByRole('link', { name: parent, exact: true })).toHaveCount(0)

  await rollup.click()
  await expect(page.locator('[data-item-panel]')).toHaveAttribute(
    'aria-label',
    'Card details: Rebuild the signup form',
  )
})

test('priority keeps the top-right corner when the card has no type', async ({ page }) => {
  await openBoard(page)

  // The seeded card in Backlog, given a type of None and a priority: the card is a card without
  // its leading chip, and the weight a reader scans for must not move to where the chip was.
  await page.locator('[data-card-id="st-usage-billing"]').click()
  const panel = page.locator('[data-item-panel]')
  await panel.getByRole('button', { name: /^Type:/ }).click()
  await panel.getByRole('option', { name: 'None' }).click()
  await panel.locator('label', { hasText: 'Priority' }).locator('button').first().click()
  await panel.getByRole('button', { name: 'High', exact: true }).click()
  await page.getByRole('button', { name: 'Close' }).click()

  const mark = page.locator('[data-card-id="st-usage-billing"] [role="img"][aria-label^="Priority"]')
  await expect(mark).toBeVisible()
  const gap = await page.locator('[data-card-id="st-usage-billing"]').evaluate((card) => {
    const badge = card.querySelector('[role="img"][aria-label^="Priority"]')!
    return Math.round(card.getBoundingClientRect().right - badge.getBoundingClientRect().right)
  })
  // The card's own padding and rail, not a mark sitting at the leading edge.
  expect(gap, 'the priority mark is in the top-right corner').toBeLessThan(24)
})

test('a Done card keeps no lane-age warning', async ({ page }) => {
  await openBoard(page)
  // The seeded Done card has an arrival stamp old enough to age in any other column. Done is
  // finished, so the age cue has nothing left to ask a reader to do.
  const done = page.locator('[data-workflow="cards"] [data-card-id="st-signup-screens"]')
  await expect(done).toBeVisible()
  await expect(done.locator('[title$="days in this lane"]')).toHaveCount(0)
  await expect(done.getByText(/in lane/)).toHaveCount(0)
})

test('a planned start that slipped is a watch on a card that has not begun', async ({ page }) => {
  await openBoard(page)

  // Not Started, with a planned start eight days ago: the plan says it should have begun.
  const late = page.locator('[data-card-id="st-invoice-numbering"]')
  await expect(late).toContainText('Late start')
  const badge = late.getByTitle(/planned start .* passed and it has not started/)
  await expect(badge).toBeVisible()
  // The badge sits with Blocked in the header, above the parent line it used to follow.
  const [cardBox, badgeBox, parentBox] = await Promise.all([
    late.boundingBox(),
    badge.boundingBox(),
    late.locator('[title^="Rolls up to"]').boundingBox(),
  ])
  expect(badgeBox!.y).toBeLessThan(parentBox!.y)
  expect(cardBox!.x + cardBox!.width - (badgeBox!.x + badgeBox!.width)).toBeLessThan(24)

  // In Progress with a past start is not late: the stage says the work has begun.
  const started = page.locator('[data-card-id="st-payment-retries"]')
  await expect(started).not.toContainText('Late start')
})

test('waiting is a warning; being waited on is not', async ({ page }) => {
  // Team Nova's identity contract blocks SSO on Team Atlas, so one card waits on it. The card
  // that is waited on wears no badge for it: the relationship is read from the card that waits,
  // in its Waiting-on chips and in the drawer.
  await openBoard(page, '/app?board=b-nova')
  const blocker = page.locator('[data-workflow="cards"] [data-card-id="st-identity-contract"]')
  await expect(blocker).toBeVisible()
  await expect(blocker).not.toContainText('depend on it')
  await expect(blocker).not.toContainText('depends on it')
})

test('a new card is offered only in the Backlog column', async ({ page }) => {
  await openBoard(page)
  const cards = page.locator('[data-workflow="cards"]').first()
  // The offer is a Backlog affordance: one per backlog cell, and nowhere downstream.
  await expect(cards.getByRole('button', { name: /^Add card to / })).toHaveCount(1)
  for (const name of ['Not Started', 'In Progress', 'Done']) {
    await expect(laneRegion(page, name).getByRole('button', { name: /^Add card to / })).toHaveCount(0)
  }
})

test('a column header wears its stage colour', async ({ page }) => {
  await openBoard(page)
  // A soft tint of the stage's hue with dark ink: identifiable, but not shouting over the cards.
  const done = page.locator('[data-workflow="cards"] [data-lane-header]').filter({ hasText: 'Done' }).first()
  await expect(done).toHaveClass(/bg-emerald-200/)
  await expect(done.locator('[data-lane-count]')).toHaveClass(/bg-surface/)

  // A sub-column header is a white shelf with a thin outline, not a second dark column.
  const dev = page.locator('[data-workflow="cards"] [data-lane-header]').filter({ hasText: 'Dev' }).first()
  expect(await dev.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('1px')
})

test('a Done card wears a thin green edge, a quiet ground and a footer band', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-signup-screens"]')
  await expect(card).toHaveClass(/border-emerald-200/)
  const background = (part: string) =>
    card.locator(part).evaluate((el) => getComputedStyle(el).backgroundColor)
  // The type is the top stripe; the header keeps the card's ground, and the foot is its own band.
  expect(await background('[data-card-header]')).toBe('rgba(0, 0, 0, 0)')
  const foot = await background('[data-card-footer]')
  expect(foot).not.toBe('rgba(0, 0, 0, 0)')
  expect(foot).not.toBe(await card.evaluate((el) => getComputedStyle(el).backgroundColor))
  await expect(card.locator('[data-card-type-stripe]')).toBeVisible()
})

test('the selected card outline sits inside the card, so a column edge cannot cut it', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-usage-billing"]')
  await card.click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()

  const outline = await card.evaluate((el) => {
    const style = getComputedStyle(el)
    return { style: style.outlineStyle, width: style.outlineWidth, offset: style.outlineOffset }
  })
  expect(outline).toEqual({ style: 'solid', width: '3px', offset: '-3px' })
})

test('a card of type None puts its warning badges on one row, not two', async ({ page }) => {
  await openBoard(page)
  // No seeded card is typeless, unowned and late all at once, so make the signup rebuild card
  // all three in the persisted slice (the dashboard spec's pattern), then reload to re-derive.
  // The due day sits before the demo's frozen today as well as the real one.
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return false
      const parsed = JSON.parse(raw) as { state?: { items?: Array<{ id: string; checklist?: unknown[] }> } }
      return Boolean(parsed.state?.items?.find((i) => i.id === 'st-signup-rebuild')?.checklist?.length)
    } catch {
      return false
    }
  })
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: {
        items?: Array<{ id: string; typeId: string; assignees?: string[]; checklist?: Array<{ done: boolean; dueDate?: string }> }>
      }
    }
    const item = parsed.state?.items?.find((i) => i.id === 'st-signup-rebuild')
    const entry = item?.checklist?.find((e) => !e.done)
    if (!item || !entry) return false
    item.typeId = 't-none'
    item.assignees = []
    entry.dueDate = '2026-09-01'
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()
  await expect(laneRegion(page, 'Dev')).toBeVisible()

  // With no type chip to protect, the header's marks may use the whole row: the Unowned and
  // late-sub-task badges sit side by side instead of wrapping into the empty left space.
  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  const header = card.locator('[data-card-header]')
  const unowned = header.getByText('Unowned')
  const late = header.getByText(/late sub-task/)
  await expect(unowned).toBeVisible()
  await expect(late).toBeVisible()
  const a = (await unowned.boundingBox())!
  const b = (await late.boundingBox())!
  expect(Math.abs(a.y - b.y)).toBeLessThanOrEqual(2)
  // And the priority mark is the extreme top-right mark, after the warning badges — not
  // wedged between the connections count and them, where badges push it left as they arrive.
  const priority = header.locator('[aria-label^="Priority"]')
  await expect(priority).toBeVisible()
  const p = (await priority.boundingBox())!
  expect(p.x).toBeGreaterThan(b.x + b.width)
})

test('a new card is selected, with its title ready to type', async ({ page }) => {
  await openBoard(page)
  const before = await page.locator('[data-workflow="cards"] [data-card-id]').count()

  await page.getByRole('button', { name: 'Add card to Backlog' }).first().click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  const title = panel.getByLabel('Title')
  await expect(title).toBeFocused()
  await expect(title).toHaveValue('New card')

  // The placeholder is selected, so typing replaces it rather than appending to it.
  await page.keyboard.type('A fresh card')
  await expect(title).toHaveValue('A fresh card')

  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)
  await expect(page.locator('[data-workflow="cards"] [data-card-id]').filter({ hasText: 'A fresh card' })).toHaveCount(1)
  await expect(page.locator('[data-workflow="cards"] [data-card-id]')).toHaveCount(before + 1)
})
