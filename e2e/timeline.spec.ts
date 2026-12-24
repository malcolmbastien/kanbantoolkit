import { expect, test, type Page } from '@playwright/test'
import { openOverviewDetails } from './support'

/**
 * The timeline: who is on a block, and how wide a day is drawn.
 *
 * The chart is read-only, so every assertion here is about what a reader can see and how the
 * reading is addressed — the people are on the block, and the zoom is in the link.
 */

const openTimeline = async (page: Page, query = '') => {
  await page.goto(`/app?board=b-atlas&view=timeline${query}`)
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
}

/** The width of one day column, in whole pixels — the axis's own promise about the zoom. */
const dayWidth = async (page: Page): Promise<number> => {
  const box = await page.locator('[data-timeline-day]').first().boundingBox()
  expect(box, 'the axis has day columns').not.toBeNull()
  return Math.round(box!.width)
}

test('the label column carries the dates, and off-screen work says which way it lies', async ({ page }) => {
  await page.goto('/app?board=b-strategy&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()

  // The frozen column names the window, so a row whose bar is out of view is not a blank mystery.
  const revenue = page.locator('[data-timeline-label-id="init-revenue"]')
  await expect(revenue).toContainText('Oct 1, 2026 – Mar 31, 2027')
  const margin = page.locator('[data-timeline-label-id="init-margin"]')
  await expect(margin).toContainText('Jun 30')

  // This milestone is months to the right of the opening view. Its row says so, and the pill is a
  // way to it rather than a second label.
  const hint = page.locator('[data-timeline-edge-hint-id="init-margin"]')
  await expect(hint).toBeVisible()
  await expect(hint).toContainText('Jun 2027')
  await hint.click()
  await expect(page.locator('[data-timeline-milestone-id="init-margin"]')).toBeInViewport()
  await expect(hint).toHaveCount(0)
})

test('a block names its people, and the frozen column keeps to the name', async ({ page }) => {
  await openTimeline(page)

  // The column is the initiative's name and its share of the work — the people belong on the block
  // itself, where the work is drawn. The names still travel in the row's title.
  const row = page.locator('[data-timeline-label-id="init-signup-redesign"]')
  await expect(row).toHaveAttribute('title', /Maya Blake, Riley Kim/)
  await expect(row.locator('[data-timeline-people]')).toHaveCount(0)

  // A milestone has no interior to put a face in, so they follow its title, and the marker's
  // accessible name says them in words rather than leaving a screen reader with initials.
  const marker = page.locator('[data-timeline-milestone-id="init-signup-redesign"]')
  const faces = marker.locator('[data-timeline-people]')
  await expect(faces).toHaveAttribute('aria-label', 'Maya Blake, Riley Kim')
  await expect(marker).toHaveAccessibleName(/Maya Blake, Riley Kim/)

  // The chart has room for a row of faces, so they sit beside each other: an overlap would read as
  // one muddled face at this size, and the two here are two people.
  const [first, second] = await Promise.all([
    faces.locator('> *').nth(0).boundingBox(),
    faces.locator('> *').nth(1).boundingBox(),
  ])
  expect(first, 'the first face is drawn').not.toBeNull()
  expect(second, 'the second face is drawn').not.toBeNull()
  expect(first!.x + first!.width).toBeLessThanOrEqual(second!.x)
})

test('a long block draws its people inside the bar', async ({ page }) => {
  await page.goto('/app?board=b-strategy&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()

  // Recurring revenue engine runs October to March: a bar with room for a title and a face.
  const bar = page.locator('[data-timeline-bar-id="init-revenue"]')
  await expect(bar).toBeVisible()
  await expect(bar.locator('[data-timeline-people]')).toHaveAttribute('aria-label', 'Maya Blake')
  await expect(bar).toHaveAccessibleName(/Maya Blake/)
})

test('the axis zooms from a control that shows every step, and the zoom is part of the link', async ({ page }) => {
  await openTimeline(page)
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Normal')
  expect(await dayWidth(page)).toBe(28)

  // Every step is visible at once, and the selected one says so.
  const zoom = page.getByRole('group', { name: 'Zoom' })
  await expect(zoom.getByRole('button')).toHaveCount(3)
  await expect(zoom.getByRole('button', { name: 'Normal', exact: true })).toHaveAttribute('aria-pressed', 'true')

  // Zooming keeps the day under the axis's left edge where it was: 10 days in at 28px is 280px,
  // and at 56px that same day is 560px in.
  const scroller = page.locator('[data-timeline-scroll]')
  await scroller.evaluate((el) => {
    el.scrollLeft = 280
  })

  await zoom.getByRole('button', { name: 'Wide', exact: true }).click()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Wide')
  await expect(zoom.getByRole('button', { name: 'Wide', exact: true })).toHaveAttribute('aria-pressed', 'true')
  expect(await dayWidth(page)).toBe(56)
  await expect.poll(() => scroller.evaluate((el) => Math.round(el.scrollLeft))).toBe(560)
  await expect(page).toHaveURL(/board=b-atlas&view=timeline&zoom=wide$/)

  // A reload — or the link somebody was sent — lands on the same width.
  await page.reload()
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Wide')
  expect(await dayWidth(page)).toBe(56)
  await expect(page.getByRole('group', { name: 'Zoom' }).getByRole('button', { name: 'Wide', exact: true })).toHaveAttribute('aria-pressed', 'true')

  // The narrowest step still prints its days.
  await page.getByRole('group', { name: 'Zoom' }).getByRole('button', { name: 'Compact', exact: true }).click()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Compact')
  expect(await dayWidth(page)).toBe(20)
  await expect(page).toHaveURL(/zoom=compact$/)

  // Back to the default, and the parameter leaves the link: the shortest true thing to say.
  await page.getByRole('group', { name: 'Zoom' }).getByRole('button', { name: 'Normal', exact: true }).click()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Normal')
  await expect(page).not.toHaveURL(/zoom=/)
})

test('the timeline opens on today, and the Today action returns to it', async ({ page }) => {
  await openTimeline(page)
  const marker = page.locator('[data-timeline-today]')
  // Visible means in the axis's own slice, beside the frozen column rather than under it.
  const markerIsVisible = () =>
    marker.evaluate((el) => {
      const scroller = el.closest('[data-timeline-scroll]')!.getBoundingClientRect()
      const labels = el.closest('[data-timeline-scroll]')!.querySelector('[data-timeline-labels]')!.getBoundingClientRect()
      const box = el.getBoundingClientRect()
      return box.right >= labels.right && box.left <= scroller.right
    })
  await expect.poll(markerIsVisible).toBe(true)

  const scroller = page.locator('[data-timeline-scroll]')
  await scroller.evaluate((el) => {
    el.scrollLeft = el.scrollWidth
  })
  await expect.poll(markerIsVisible).toBe(false)

  await page.getByRole('button', { name: 'Go to today' }).click()
  await expect.poll(markerIsVisible).toBe(true)
})

test('the timeline controls act without dismissing an open item panel', async ({ page }) => {
  await openTimeline(page)
  await page
    .locator('[data-timeline-label-id="init-signup-redesign"]')
    .getByRole('button', { name: /^Signup redesign/ })
    .click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()

  // The mousedown that precedes these clicks must not be read as a click on empty space.
  await page.getByRole('group', { name: 'Zoom' }).getByRole('button', { name: 'Wide', exact: true }).click()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Wide')
  await expect(panel).toBeVisible()

  await page.getByRole('button', { name: 'Go to today' }).click()
  await expect(panel).toBeVisible()
})

test('a shared link opens the reading it names, and a width it does not know is dropped', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline&zoom=compact')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Compact')
  expect(await dayWidth(page)).toBe(20)

  // A step from another build is not a reading this one can give: the chart opens at the default
  // and the link is normalised, exactly as an unknown view or window is.
  await page.goto('/app?board=b-atlas&view=timeline&zoom=year')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Normal')
  await expect(page).not.toHaveURL(/zoom=/)
})

test('a Team board timeline expands an initiative to its child cards, where their dates can be edited', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()

  // A Team board keeps its initiative rows; the children are folded under the initiative until
  // it is expanded.
  const toggle = page.locator('[data-timeline-group-toggle="init-billing"]')
  await expect(toggle).toBeVisible()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  const child = page.locator('[data-timeline-label-id="st-invoice-numbering"]')
  await expect(child).toHaveCount(0)

  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await expect(child).toBeVisible()
  await expect(child).toHaveAttribute('data-timeline-child', 'card')
  await expect(child).toContainText('Team Atlas')
  await expect(child).toContainText('User Story')
  await expect(page.locator('[data-timeline-bar-id="st-invoice-numbering"]')).toBeVisible()

  // A child row opens its existing panel, where its target dates can be adjusted.
  await child.getByRole('button', { name: /Migrate invoice numbering/ }).click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Migrate invoice numbering')
  await openOverviewDetails(panel)
  // Widen the plan before moving its start forward; both valid edits reach the row.
  await panel.getByLabel('Target end').fill('2026-12-15')
  await expect(child).toContainText('Dec 15')
  await panel.getByLabel('Target start').fill('2026-12-01')
  await expect(child).toContainText('Dec 1')

  // Closing the panel and collapsing the initiative hides the child rows again.
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(child).toHaveCount(0)
})

test('a Program board groups the plan below its top-level initiatives', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()

  // Two top-level outcomes head the board's own work; a nested initiative is a row inside one,
  // never a swimlane of its own.
  await expect(page.locator('[data-timeline-group-id="init-revenue"]')).toBeVisible()
  await expect(page.locator('[data-timeline-group-id="init-margin"]')).toBeVisible()
  await expect(page.locator('[data-timeline-group-id="init-selfserve"]')).toHaveCount(0)

  const selfserve = page.locator('[data-timeline-label-id="init-selfserve"]')
  await expect(selfserve).toBeVisible()
  await expect(selfserve).toHaveAttribute('data-timeline-child', 'initiative')

  // The heading is the leftmost label in its lane; the first child is indented to its right.
  const [parentTitle, childTitle] = await Promise.all([
    page.locator('[data-timeline-label-id="init-revenue"]').getByRole('button', { name: /^Recurring revenue engine/ }).boundingBox(),
    selfserve.getByRole('button', { name: /^Self-serve growth/ }).boundingBox(),
  ])
  expect(parentTitle, 'the heading is drawn').not.toBeNull()
  expect(childTitle, 'the child is drawn').not.toBeNull()
  expect(parentTitle!.x).toBeLessThan(childTitle!.x)

  // The frozen side panel carries the heading's board, load and undated work, not just a title.
  const revenue = page.locator('[data-timeline-group-id="init-revenue"]')
  await expect(revenue).toContainText('Digital line of business')
  await expect(revenue).toContainText('below')
  await expect(revenue).toContainText('undated')
  await expect(revenue).toContainText(/children /)

  // Guides tie a child to its parent, and a dashed rail marks the window the work below covers.
  await expect(page.locator('[data-timeline-connector="branch"]').first()).toBeVisible()
  await expect(page.locator('[data-timeline-connector="trunk"]').first()).toBeVisible()
  await expect(page.locator('[data-timeline-rollup-id="init-revenue"]')).toHaveCount(1)

  // A team board's card below the nested initiative is part of the plan, and says whose it is.
  const invoice = page.locator('[data-timeline-label-id="st-invoice-numbering"]')
  await expect(invoice).toBeVisible()
  await expect(invoice).toHaveAttribute('data-timeline-child', 'card')
  await expect(invoice).toContainText('Team Atlas')
  await expect(invoice).toContainText('User Story')

  // A due date is a promise beside the target window: it is written in the row and marked on
  // the axis, even though the task's target end is a later day. A promise before that target is
  // called out; a promise on the target end is not.
  const redesign = page.locator('[data-timeline-label-id="init-signup-redesign"]')
  await expect(redesign).toContainText(/due Nov 4/)
  await expect(redesign).toContainText('due before target')
  await expect(page.locator('[data-timeline-due-id="init-signup-redesign"]')).toHaveAttribute(
    'data-timeline-due-before-target',
    'true',
  )
  await expect(page.locator('[data-timeline-milestone-id="init-signup-redesign"]')).toHaveAttribute(
    'data-timeline-milestone-due-before-target',
    'true',
  )
  await expect(page.locator('[data-timeline-due-id="st-payment-retries"]')).toHaveAttribute(
    'data-timeline-due-before-target',
    'false',
  )

  // A span whose promise undercuts its plan wears the warning accent on the block itself, names
  // the reading in its tooltip, and tints the row's dates. A promise on the planned finish keeps
  // the ordinary block.
  const earlySpan = page.locator('[data-timeline-bar-id="st-signup-validation"]')
  await expect(earlySpan).toHaveAttribute('data-timeline-bar-due-before-target', 'true')
  await expect(earlySpan).toHaveClass(/ring-amber-400/)
  await expect(earlySpan).toHaveAttribute('title', /due before target/)
  const onTimeSpan = page.locator('[data-timeline-bar-id="st-invoice-numbering"]')
  await expect(onTimeSpan).toHaveAttribute('data-timeline-bar-due-before-target', 'false')
  await expect(onTimeSpan).not.toHaveClass(/ring-amber-400/)

  // Collapsing closes the child rows and keeps the heading and the other swimlane.
  await page.locator('[data-timeline-group-toggle="init-revenue"]').click()
  await expect(page.locator('[data-timeline-group-toggle="init-revenue"]')).toHaveAttribute('aria-expanded', 'false')
  await expect(selfserve).toHaveCount(0)
  await expect(page.locator('[data-timeline-group-id="init-margin"]')).toBeVisible()
  await page.locator('[data-timeline-group-toggle="init-revenue"]').click()
  await expect(selfserve).toBeVisible()

  // A child row is a way into the item, not a reschedule.
  await selfserve.getByRole('button', { name: /Self-serve growth/ }).click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
})

test('an empty timeline paints its message above the weekend columns', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()

  // Remove every date so the board keeps its initiatives but lays none on the axis.
  const changed = await page.evaluate(() => {
    const raw = localStorage.getItem('kanbantoolkit-state-v3')
    if (!raw) return false
    const parsed = JSON.parse(raw) as { state?: { items?: Array<Record<string, unknown>> } }
    const items = parsed.state?.items
    if (!Array.isArray(items)) return false
    for (const item of items) {
      delete item.targetStartDate
      delete item.targetEndDate
      delete item.dueDate
    }
    localStorage.setItem('kanbantoolkit-state-v3', JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)

  await page.goto('/app?board=b-atlas&view=timeline')
  const empty = page.locator('[data-timeline-empty]')
  await expect(empty).toBeVisible()
  await expect(empty).toContainText('Nothing is dated yet')

  // Where a weekend column runs behind the message, the message is still the top element there.
  const painted = await page.evaluate(() => {
    const message = document.querySelector<HTMLElement>('[data-timeline-empty]')
    const text = message?.querySelector('p')
    if (!message || !text) return { tested: false, above: false }
    const box = text.getBoundingClientRect()
    const weekend = [...document.querySelectorAll<HTMLElement>('[data-timeline-body] > .bg-slate-50')].find((column) => {
      const rect = column.getBoundingClientRect()
      return rect.right > box.left && rect.left < box.right
    })
    if (!weekend) return { tested: false, above: false }
    const rect = weekend.getBoundingClientRect()
    weekend.style.pointerEvents = 'auto'
    const top = document.elementFromPoint(Math.max(rect.left, box.left) + 4, box.top + box.height / 2)
    return { tested: true, above: Boolean(top && message.contains(top)) }
  })
  expect(painted.tested).toBe(true)
  expect(painted.above).toBe(true)
})

test('the axis begins and ends on the work, and the last milestone labels inward', async ({ page }) => {
  await page.goto('/app?board=b-delivery&view=timeline&zoom=wide')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()

  const days = page.locator('[data-timeline-day]')
  await expect(days.first()).toHaveAttribute('data-timeline-day', '2026-09-25')
  await expect(days.last()).toHaveAttribute('data-timeline-day', '2027-04-30')

  // September is the six days that carry work, not a whole blank month before the plan.
  const september = page.locator('[data-timeline-month="2026-9"]')
  await expect(september).toHaveCount(1)
  expect(Math.round((await september.boundingBox())!.width)).toBe(6 * 56)

  const milestone = page.locator('[data-timeline-milestone-id="init-data"]')
  const marker = milestone.locator('[data-timeline-milestone-from]')
  const label = milestone.locator('[data-timeline-milestone-label]')
  const [markerBox, labelBox] = await Promise.all([marker.boundingBox(), label.boundingBox()])
  expect(markerBox, 'the marker is drawn').not.toBeNull()
  expect(labelBox, 'the label is drawn').not.toBeNull()
  // The label names the final day from inside the axis, to the left of its marker.
  expect(labelBox!.x + labelBox!.width).toBeLessThanOrEqual(markerBox!.x + 1)
})
