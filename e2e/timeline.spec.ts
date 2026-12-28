import { readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { openOverviewDetails } from './support'

/**
 * The timeline: who is on a block, and how wide a day is drawn.
 *
 * The assertions cover what a reader can see, how the reading is addressed — the people are on
 * the block and the scale is in the link — and how a writable bar edits its dates without
 * leaving the chart.
 */

const openTimeline = async (page: Page, query = '') => {
  await page.goto(`/app?board=b-atlas&view=timeline${query}`)
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
}

/** The width of one day, in whole pixels — the axis's own promise about the scale. */
const dayWidth = async (page: Page): Promise<number> =>
  Math.round(Number(await page.locator('[data-timeline-scroll]').getAttribute('data-timeline-day-px')))

test('the label column carries the dates, and its focus control snaps the timeline to the bar', async ({ page }) => {
  await page.goto('/app?board=b-strategy&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()

  // The frozen column names the window, so a row whose bar is out of view is not a blank mystery.
  const revenue = page.locator('[data-timeline-label-id="init-revenue"]')
  await expect(revenue).toContainText('Oct 1, 2026 – Mar 31, 2027')
  const margin = page.locator('[data-timeline-label-id="init-margin"]')
  await expect(margin).toContainText('Jun 30')
  await expect(page.locator('[data-timeline-edge-hint]')).toHaveCount(0)

  // This milestone is months to the right of the opening view. The row's subtle focus control
  // brings it into the middle of the chart without a floating edge indicator.
  const focus = margin.locator('[data-timeline-focus-bar="init-margin"]')
  await expect(focus).toBeVisible()
  await focus.click()
  await expect(page.locator('[data-timeline-milestone-id="init-margin"]')).toBeInViewport()
  await expect(page.locator('[data-timeline-edge-hint]')).toHaveCount(0)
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

test('the axis scales from semantic steps, Fit fits the plan, and the scale is part of the link', async ({ page }) => {
  await openTimeline(page)
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Day')
  expect(await dayWidth(page)).toBe(28)

  // Every scale is visible at once and the selected one says so.
  const scales = page.getByRole('group', { name: 'Timeline scale' })
  await expect(scales.getByRole('button', { name: /^(Day|Week|Month|Quarter|Year)$/ })).toHaveCount(5)
  await expect(scales.getByRole('button', { name: 'Day', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(scales.getByRole('button', { name: 'Fit', exact: true })).toBeVisible()

  // Scaling keeps the day under the axis's left edge where it was: 10 days in at 28px is 280px,
  // and at 14px that same day is 140px in.
  const scroller = page.locator('[data-timeline-scroll]')
  await scroller.evaluate((el) => {
    el.scrollLeft = 280
  })
  await scales.getByRole('button', { name: 'Week', exact: true }).click()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Week')
  await expect(scales.getByRole('button', { name: 'Week', exact: true })).toHaveAttribute('aria-pressed', 'true')
  expect(await dayWidth(page)).toBe(14)
  await expect.poll(() => scroller.evaluate((el) => Math.round(el.scrollLeft))).toBe(140)
  await expect(page).toHaveURL(/board=b-atlas&view=timeline&scale=week$/)

  // A reload — or the link somebody was sent — lands on the same scale.
  await page.reload()
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Week')
  expect(await dayWidth(page)).toBe(14)
  await expect(page.getByRole('group', { name: 'Timeline scale' }).getByRole('button', { name: 'Week', exact: true })).toHaveAttribute('aria-pressed', 'true')

  // Coarser scales give a month and a quarter their own labels and narrower columns.
  await page.getByRole('group', { name: 'Timeline scale' }).getByRole('button', { name: 'Month', exact: true }).click()
  expect(await dayWidth(page)).toBe(5)
  await expect(page.locator('[data-timeline-year]')).toHaveCount(2)
  await expect(page.locator('[data-timeline-tick]').first()).toContainText(/Oct|Nov|Dec|Jan/)

  // Fit fits the whole work span and marks itself pressed; choosing a scale leaves Fit.
  await page.getByRole('group', { name: 'Timeline scale' }).getByRole('button', { name: 'Fit', exact: true }).click()
  await expect(page.getByRole('group', { name: 'Timeline scale' }).getByRole('button', { name: 'Fit', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-timeline-zoom]')).toHaveText(/^Fit at /)
  await page.getByRole('group', { name: 'Timeline scale' }).getByRole('button', { name: 'Day', exact: true }).click()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Day')
  await expect(page).not.toHaveURL(/scale=/)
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
  await page.getByRole('group', { name: 'Timeline scale' }).getByRole('button', { name: 'Week', exact: true }).click()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Week')
  await expect(panel).toBeVisible()

  await page.getByRole('button', { name: 'Go to today' }).click()
  await expect(panel).toBeVisible()
})

test('a shared link opens the scale it names, legacy zoom links land, and an unknown scale is dropped', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline&scale=quarter')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Quarter')
  expect(await dayWidth(page)).toBe(2)

  // Old links written before semantic scales still open a real reading.
  await page.goto('/app?board=b-atlas&view=timeline&zoom=compact')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Week')
  await expect(page).toHaveURL(/scale=week/)

  // A scale from another build is not a reading this one can give: the chart opens at the default
  // and the link is normalised, exactly as an unknown view or window is.
  await page.goto('/app?board=b-atlas&view=timeline&scale=decade')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Day')
  await expect(page).not.toHaveURL(/scale=/)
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
  // The card lives on the board being read, so its row does not repeat that board's name.
  await expect(child).not.toContainText('Team Atlas')
  await expect(child).toContainText('User Story')
  await expect(page.locator('[data-timeline-bar-id="st-invoice-numbering"]')).toBeVisible()

  // A child row opens its existing panel, where its target dates can be adjusted.
  await child.getByRole('button', { name: /^Migrate invoice numbering/ }).click()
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

  // The frozen side panel carries the heading's load and undated work, not just a title. A
  // heading on the board being read does not repeat that board's name; the child range stays in
  // the tooltip rather than crowding the row.
  const revenue = page.locator('[data-timeline-group-id="init-revenue"]')
  await expect(revenue).not.toContainText('Digital line of business')
  await expect(revenue).toContainText(/\d+ dated/)
  await expect(revenue).toContainText(/\d+ undated/)
  await expect(revenue).not.toContainText(/children /)
  await expect(revenue).toHaveAttribute('title', /Digital line of business/)
  await expect(revenue).toHaveAttribute('title', /children /)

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
  // Progress belongs to an initiative; a card row carries no 0% noise.
  await expect(invoice).not.toContainText('%')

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
  await selfserve.getByRole('button', { name: /^Self-serve growth/ }).click()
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
  await page.goto('/app?board=b-delivery&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()

  const days = page.locator('[data-timeline-day]')
  await expect(days.first()).toHaveAttribute('data-timeline-day', '2026-09-25')
  await expect(days.last()).toHaveAttribute('data-timeline-day', '2027-04-30')

  // September is the six days that carry work, not a whole blank month before the plan.
  const september = page.locator('[data-timeline-month="2026-9"]')
  await expect(september).toHaveCount(1)
  expect(Math.round((await september.boundingBox())!.width)).toBe(6 * 28)

  const milestone = page.locator('[data-timeline-milestone-id="init-data"]')
  const marker = milestone.locator('[data-timeline-milestone-from]')
  const label = milestone.locator('[data-timeline-milestone-label]')
  const [markerBox, labelBox] = await Promise.all([marker.boundingBox(), label.boundingBox()])
  expect(markerBox, 'the marker is drawn').not.toBeNull()
  expect(labelBox, 'the label is drawn').not.toBeNull()
  // The label names the final day from inside the axis, to the left of its marker.
  expect(labelBox!.x + labelBox!.width).toBeLessThanOrEqual(markerBox!.x + 1)
})


test('the timeline filters by search and facets without changing the work', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(page.locator('[data-timeline-label-id="st-invoice-numbering"]')).toBeVisible()

  const search = page.locator('[data-timeline-search]')
  await search.fill('invoice numbering')
  await expect(page.locator('[data-timeline-label-id="st-invoice-numbering"]')).toBeVisible()
  await expect(page.locator('[data-timeline-label-id="st-payment-retries"]')).toHaveCount(0)
  await expect(page.locator('[data-timeline-filter-status]')).toContainText('of')
  await expect(page).toHaveURL(/tlq=invoice\+numbering/)
  await page.reload()
  await expect(page.locator('[data-timeline-search]')).toHaveValue('invoice numbering')
  await expect(page.locator('[data-timeline-label-id="st-payment-retries"]')).toHaveCount(0)

  // No match says so above the chart instead of pretending the work is undated.
  await search.fill('nothing matches this')
  await expect(page.locator('[data-timeline-empty]')).toContainText('No work matches these filters')
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await expect(search).toHaveValue('')
  await expect(page.locator('[data-timeline-label-id="st-invoice-numbering"]')).toBeVisible()

  // The facet panel carries the common planning filters.
  await page.locator('[data-timeline-filters-toggle]').click()
  const panel = page.locator('[data-timeline-filter-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Filter timeline by board')).toBeVisible()
  await expect(panel.getByLabel('Filter timeline by owner')).toBeVisible()
  await expect(panel.getByLabel('Filter timeline by stage')).toBeVisible()
  await expect(panel.getByLabel('Filter timeline by priority')).toBeVisible()
  await panel.getByLabel('Hide done').check()
  await expect(page.locator('[data-timeline-filter-status]')).toContainText('of')

  // Grouping, sorting and label columns are reading choices and stay in the link.
  await panel.getByLabel('Group timeline by').selectOption('stage')
  await expect(page.locator('[data-timeline-group-id^="group:stage:"]').first()).toBeVisible()
  await expect(page).toHaveURL(/tlgroup=stage/)
  await panel.getByLabel('Sort timeline').selectOption('title')
  await expect(page).toHaveURL(/tlsort=title/)
  await panel.locator('[data-timeline-column="progress"]').uncheck()
  await expect(page.locator('[data-timeline-labels]')).not.toContainText('%')
  await expect(page).toHaveURL(/tlcols=/)
  await page.reload()
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(page.locator('[data-timeline-group-id^="group:stage:"]').first()).toBeVisible()
  await expect(page.locator('[data-timeline-labels]')).not.toContainText('%')
  await page.locator('[data-timeline-filters-toggle]').click()
  await expect(page.locator('[data-timeline-filter-panel]')).toBeVisible()
  await page.locator('[data-timeline-column="progress"]').check()
})

test('dependencies draw on the timeline, flag date overlap, and explain their state', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  // The toggle and its legend sit together in the filter toolbar, not beside the date scale.
  const dependencyControl = page.locator('[data-timeline-dependency-control]')
  const dependencyToggle = dependencyControl.locator('[data-timeline-dependencies-toggle]')
  const dependencyCount = dependencyControl.locator('[data-timeline-dependency-count]')
  await expect(dependencyToggle).toBeVisible()
  await expect(dependencyControl.locator('[data-timeline-dependency-legend]')).toBeVisible()
  await expect(page.locator('[data-timeline-controls] [data-timeline-dependencies-toggle]')).toHaveCount(0)
  const lineCount = await page.locator('[data-timeline-dependency]').count()
  expect(lineCount, 'the demo timeline draws a dependency').toBeGreaterThan(0)
  await expect(dependencyCount).toHaveText(String(lineCount))
  const toggleBoxOn = (await dependencyToggle.boundingBox())!
  const dependency = page.locator('[data-timeline-dependency="lnk-2"]')
  await expect(dependency).toBeVisible()
  await expect(dependency).toHaveAttribute('data-timeline-dependency-conflict', 'false')
  await dependencyToggle.click()
  await expect(page.locator('[data-timeline-dependencies]')).toHaveCount(0)
  const toggleBoxOff = (await dependencyToggle.boundingBox())!
  // Showing or hiding the legend must not move the toggle itself.
  expect(Math.abs(toggleBoxOff.x - toggleBoxOn.x)).toBeLessThanOrEqual(0.5)
  expect(Math.abs(toggleBoxOff.y - toggleBoxOn.y)).toBeLessThanOrEqual(0.5)
  await dependencyToggle.click()
  await expect(page.locator('[data-timeline-dependencies]')).toBeVisible()
  const toggleBoxBackOn = (await dependencyToggle.boundingBox())!
  expect(Math.abs(toggleBoxBackOn.x - toggleBoxOn.x)).toBeLessThanOrEqual(0.5)
  expect(Math.abs(toggleBoxBackOn.y - toggleBoxOn.y)).toBeLessThanOrEqual(0.5)

  // Make the blocker overlap its dependent; the line turns to the conflict reading and the
  // reader can select it for the explanation.
  await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) throw new Error('The workspace did not seed.')
    const stored = JSON.parse(raw) as { state?: { items?: Array<{ id: string; targetStartDate?: string; targetEndDate?: string }> } }
    const blocker = stored.state?.items?.find((item) => item.id === 'st-lakehouse-ingest')
    if (!blocker) throw new Error('The blocker is missing.')
    blocker.targetStartDate = '2026-12-01'
    blocker.targetEndDate = '2026-12-20'
    localStorage.setItem(key, JSON.stringify(stored))
  })
  await page.reload()
  const conflicted = page.locator('[data-timeline-dependency="lnk-2"]')
  await expect(conflicted).toHaveAttribute('data-timeline-dependency-conflict', 'true')
  await conflicted.locator('path').last().dispatchEvent('click')
  await expect(page.locator('[data-timeline-dependency-detail]')).toContainText('target dates overlap')
  await expect(page.locator('[data-timeline-dependency-detail]')).toContainText('Lakehouse ingest pipeline')
  await expect(page.locator('[data-timeline-dependency-detail]')).toContainText('Cost attribution per tenant')
})

test('undated descendants are listed in the tray and can be given dates there', async ({ page }) => {
  await page.goto('/app?board=b-nova&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const identity = page.locator('[data-timeline-group-id="init-identity"]')
  const jump = identity.locator('[data-timeline-undated-jump="init-identity"]')
  // With a drawer showing something else, the lane's multi-item undated link dismisses it.
  await page.locator('[data-timeline-label-id="init-audit"] [data-timeline-label-dates]').click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  await expect(jump).toHaveText('2 undated')
  await jump.click()
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)

  const tray = page.locator('[data-timeline-undated-tray]')
  await expect(tray).toBeVisible()
  await expect(tray).toContainText('Items with no dates')
  await expect(tray).not.toContainText('These items have no target')
  const contractCard = tray.locator('[data-timeline-unscheduled="st-identity-contract-v1"]')
  const scimCard = tray.locator('[data-timeline-unscheduled="st-scim"]')
  await expect(contractCard).toBeVisible()
  await expect(scimCard).toBeVisible()
  await expect(scimCard.locator('[data-timeline-undated-type]')).toContainText('Spike')
  await expect(scimCard.locator('[data-timeline-undated-parent]')).toContainText('Identity platform')
  await expect(scimCard.locator('[data-timeline-undated-status]')).toHaveText('In Progress')
  await expect(tray.locator('[data-timeline-unscheduled-schedule="st-scim"]')).toBeVisible()
  // The lane's undated work is highlighted and its first Schedule control takes focus.
  await expect(tray.locator('[data-timeline-undated-highlight="true"]')).toHaveCount(2)
  await expect(tray.locator('[data-timeline-unscheduled-schedule="st-identity-contract-v1"]')).toBeFocused()

  // Selecting one card moves the outline to that item alone, not the lane's link choice.
  await contractCard.getByRole('button', { name: 'Identity contract v1', exact: true }).click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()
  await expect(tray.locator('[data-timeline-undated-highlight="true"]')).toHaveCount(1)
  await expect(contractCard).toHaveAttribute('data-timeline-undated-highlight', 'true')
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await jump.click()
  await expect(tray.locator('[data-timeline-undated-highlight="true"]')).toHaveCount(2)

  // Clicking Schedule opens that card's drawer, and clicking another Schedule switches the
  // drawer straight to that card.
  const panel = page.locator('[data-item-panel]')
  await tray.locator('[data-timeline-unscheduled-schedule="st-identity-contract-v1"]').click()
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Identity contract v1')
  await expect(page.locator('[data-timeline-schedule-editor]')).toHaveCount(0)
  await tray.locator('[data-timeline-unscheduled-schedule="st-scim"]').click()
  await expect(panel.getByLabel('Title')).toHaveValue('SCIM provisioning spike')
  await expect(tray.locator('[data-timeline-undated-highlight="true"]')).toHaveCount(1)
  await expect(scimCard).toHaveAttribute('data-timeline-undated-highlight', 'true')

  // Scheduling an undated child in its drawer gives it real dates, removes it from the tray and
  // adds its row.
  await panel.getByLabel('Target end').fill('2027-01-08')
  await panel.getByLabel('Target start').fill('2027-01-04')
  await expect
    .poll(async () => storedItemDates(page, 'st-scim'))
    .toMatchObject({ start: '2027-01-04', end: '2027-01-08' })
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await expect(tray.locator('[data-timeline-unscheduled="st-scim"]')).toHaveCount(0)
  await expect(identity).toContainText('1 undated')
  // One remaining undated item means the link selects it and opens that card's drawer.
  await jump.click()
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Identity contract v1')
  await expect(tray.locator('[data-timeline-undated-highlight="true"]')).toHaveCount(1)
  await expect(contractCard).toHaveAttribute('data-timeline-undated-highlight', 'true')
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
  await page.locator('[data-timeline-group-toggle="init-identity"]').click()
  await expect(page.locator('[data-timeline-label-id="st-scim"]')).toBeVisible()
})

test('timeline date and link actions open the side drawer instead of popovers', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-group-toggle="init-billing"]').click()
  const bar = page.locator('[data-timeline-bar-id="st-invoice-numbering"]')
  await expect(bar).toBeVisible()
  await bar.scrollIntoViewIfNeeded()
  const panel = page.locator('[data-item-panel]')

  // The calendar action opens the item's drawer on Overview, where its dates live.
  await bar.hover({ position: { x: 12, y: 18 } })
  await page.locator('[data-timeline-edit-dates="st-invoice-numbering"]').click()
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Migrate invoice numbering')
  await expect(panel.getByLabel('Target start')).toBeVisible()
  await expect(page.locator('[data-timeline-schedule-editor]')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)

  // Clicking the resize handle is the same date door.
  await bar.hover({ position: { x: 12, y: 18 } })
  await page.locator('[data-timeline-resize-handle="end"][data-timeline-handle-id="st-invoice-numbering"]').click()
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Migrate invoice numbering')
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)

  // The link action opens the same drawer on Relationships, where dependencies live.
  await bar.hover({ position: { x: 12, y: 18 } })
  const linkHandle = page.locator('[data-timeline-link-handle="st-invoice-numbering"]')
  await linkHandle.focus()
  await page.keyboard.press('Enter')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Migrate invoice numbering')
  await expect(panel.getByRole('button', { name: 'Relationships' })).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.getByRole('button', { name: /Add a dependency/ })).toBeVisible()
  await expect(page.locator('[data-timeline-link-picker]')).toHaveCount(0)
})

test('clicking any part of a Timeline label cell opens the drawer', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  // The date line of the swimlane cell, not its title button, opens Billing migration.
  const row = page.locator('[data-timeline-label-id="init-billing"]')
  await row.locator('[data-timeline-label-dates]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Billing migration')

  // Pressing down on another label cell keeps the current drawer until the click switches it.
  const other = page.locator('[data-timeline-label-id="init-trial"] [data-timeline-label-dates]')
  const box = (await other.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Billing migration')
  await page.mouse.up()
  await expect(panel.getByLabel('Title')).toHaveValue('Trial experience')
})

test('every writable Timeline entry shows link and date actions, and they hide under the label column', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-group-toggle="init-billing"]').click()
  // A span carries both actions too, not only a single-day target.
  await expect(page.locator('[data-timeline-link-handle="st-invoice-numbering"]')).toHaveCount(1)
  await expect(page.locator('[data-timeline-edit-dates="st-invoice-numbering"]')).toHaveCount(1)

  // Scroll the span under the frozen initiative column: the hidden actions are covered by the
  // label column and no longer receive the pointer.
  await page.locator('[data-timeline-scroll]').evaluate((element) => {
    element.scrollLeft = 240
  })
  const calendar = page.locator('[data-timeline-edit-dates="st-invoice-numbering"]')
  const box = (await calendar.boundingBox())!
  const underneath = await page.evaluate(
    ({ x, y }) =>
      document
        .elementFromPoint(x, y)
        ?.closest('[data-timeline-link-handle], [data-timeline-edit-dates]')
        ?.getAttribute('data-timeline-edit-dates') ?? null,
    { x: box.x + box.width / 2, y: box.y + box.height / 2 },
  )
  expect(underneath).toBeNull()

  // A derived single-day initiative also gets the actions, though its bar still cannot be dragged.
  await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const stored = JSON.parse(localStorage.getItem(key)!) as {
      state: { items: Array<{ id: string; targetStartDate?: string; targetEndDate?: string; dueDate?: string }> }
    }
    const identity = stored.state.items.find((item) => item.id === 'init-identity')!
    identity.targetStartDate = undefined
    identity.targetEndDate = undefined
    identity.dueDate = undefined
    localStorage.setItem(key, JSON.stringify(stored))
  })
  await page.goto('/app?board=b-nova&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const derived = page.locator('[data-timeline-milestone-id="init-identity"]')
  await expect(derived).toHaveAttribute('data-timeline-derived', 'true')
  await expect(page.locator('[data-timeline-link-handle="init-identity"]')).toHaveCount(1)
  await expect(page.locator('[data-timeline-edit-dates="init-identity"]')).toHaveCount(1)
})

test('a single-day target reads as its date in the row and tooltip', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const row = page.locator('[data-timeline-label-id="st-cost-attribution"]')
  await expect(row).toContainText(/Team Nova · [A-Z][a-z]{2} \d+/)
  await expect(row).not.toContainText('Milestone')
  // The tooltip names the same day without jargon either.
  const marker = page.locator('[data-timeline-milestone-id="st-cost-attribution"]')
  await expect(marker).toHaveAttribute('title', /· [A-Z][a-z]{2} \d+ ·/)
  await expect(marker).not.toHaveAttribute('title', /Milestone/)
})

test('a swimlane heading counts dated, undated and archived work below it', async ({ page }) => {
  await page.goto('/app?board=b-nova&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const identity = page.locator('[data-timeline-group-id="init-identity"]')
  // Folded: one dated child is hidden, two children have no dates to place.
  await expect(identity).toContainText('1 hidden')
  await expect(identity).toContainText('2 undated')
  await page.locator('[data-timeline-group-toggle="init-identity"]').click()
  await expect(identity).toContainText('1 dated')
  await expect(identity).toContainText('2 undated')
  // Only the dated child gets a row; the two undated cards stay counted, not invented onto a day.
  await expect(page.locator('[data-timeline-label-id="st-identity-contract"]')).toBeVisible()
  await expect(page.locator('[data-timeline-label-id="st-identity-contract-v1"]')).toHaveCount(0)
  await expect(page.locator('[data-timeline-label-id="st-scim"]')).toHaveCount(0)

  // Filing the done child away leaves two live children and names the archived one, so the
  // heading reconciles with the drawer's three-child breakdown.
  await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const stored = JSON.parse(localStorage.getItem(key)!) as {
      state: { items: Array<{ id: string; archived?: boolean; archivedAt?: number }> }
    }
    const done = stored.state.items.find((item) => item.id === 'st-identity-contract-v1')!
    done.archived = true
    done.archivedAt = Date.now()
    localStorage.setItem(key, JSON.stringify(stored))
  })
  await page.goto('/app?board=b-nova&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const reloaded = page.locator('[data-timeline-group-id="init-identity"]')
  await expect(reloaded).toContainText('1 hidden')
  await expect(reloaded).toContainText('1 undated')
  await expect(reloaded).toContainText('1 archived')
  await page.locator('[data-timeline-group-toggle="init-identity"]').click()
  await expect(reloaded).toContainText('1 dated')
  await expect(reloaded).toContainText('1 undated')
  await expect(reloaded).toContainText('1 archived')
})


test('timeline filter choices carry counts and saved timeline views restore the reading', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-filters-toggle]').click()
  const panel = page.locator('[data-timeline-filter-panel]')
  const stage = panel.getByLabel('Filter timeline by stage')
  await expect(stage.locator('option').first()).toContainText(/All stages \(\d+\)/)
  await expect(stage.locator('option[value="notStarted"]')).toContainText(/Not Started \(\d+\)/)
  await stage.selectOption('notStarted')
  await page.locator('[data-timeline-search]').fill('invoice numbering')
  await expect(page.locator('[data-timeline-label-id="st-invoice-numbering"]')).toBeVisible()

  // Save the reading, clear it, then apply it from the local views menu.
  await page.locator('[data-timeline-views-toggle]').click()
  await page.locator('[data-timeline-save-view]').click()
  await page.getByLabel('Timeline view name').fill('Invoice in progress')
  await page.locator('[data-timeline-views-panel]').getByRole('button', { name: 'Save', exact: true }).click()
  const saved = page.locator('[data-timeline-saved-view]').filter({ hasText: 'Invoice in progress' })
  await expect(saved).toBeVisible()
  await expect(saved).toContainText('Active')
  await page.keyboard.press('Escape')

  await searchClear(page)
  await page.locator('[data-timeline-views-toggle]').click()
  await saved.getByRole('button', { name: 'Invoice in progress', exact: true }).click()
  await expect(page.locator('[data-timeline-search]')).toHaveValue('invoice numbering')
  await expect(page.locator('[data-timeline-label-id="st-invoice-numbering"]')).toBeVisible()

  // Saved views are this browser's own and survive a reload.
  await page.reload()
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-views-toggle]').click()
  const reloaded = page.locator('[data-timeline-saved-view]').filter({ hasText: 'Invoice in progress' })
  await expect(reloaded).toBeVisible()
  await reloaded.getByRole('button', { name: 'Delete Invoice in progress' }).click()
  await expect(page.locator('[data-timeline-saved-view]').filter({ hasText: 'Invoice in progress' })).toHaveCount(0)
})

async function searchClear(page: Page): Promise<void> {
  await page.locator('[data-timeline-search]').fill('')
  await page.locator('[data-timeline-filters-toggle]').click()
  const panel = page.locator('[data-timeline-filter-panel]')
  if (await panel.isVisible()) await panel.getByLabel('Filter timeline by stage').selectOption('')
  const closeButton = page.locator('[data-timeline-views-toggle]')
  if (await closeButton.getAttribute('aria-expanded') === 'true') await page.keyboard.press('Escape')
}


test('timeline stage colours match the board columns', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const expected = await page.evaluate(() => {
    const probe = document.createElement('div')
    document.body.append(probe)
    const classes = {
      backlog: 'bg-slate-300',
      notStarted: 'bg-blue-200',
      inProgress: 'bg-violet-200',
      done: 'bg-emerald-200',
    } as const
    const out: Record<string, string> = {}
    for (const [stage, cls] of Object.entries(classes)) {
      probe.className = cls
      out[stage] = getComputedStyle(probe).backgroundColor
    }
    probe.remove()
    return out
  })
  const swatches = await page
    .locator('[data-timeline-colour-legend] [data-timeline-legend-item]')
    .evaluateAll((items) =>
      Object.fromEntries(
        items.map((item) => [
          item.getAttribute('data-timeline-legend-item'),
          getComputedStyle(item.firstElementChild as Element).backgroundColor,
        ]),
      ),
    )
  expect(swatches).toEqual(expected)
  // The initiative list reads the same stage colour and border as the legend swatch.
  const dotStyles = await page
    .locator('[data-timeline-labels] [data-timeline-label-dot]')
    .evaluateAll((dots) => {
      const seen = new Map<string, { background: string; border: string }>()
      for (const dot of dots) {
        const bucket = dot.getAttribute('data-timeline-label-bucket')!
        if (!seen.has(bucket)) {
          const style = getComputedStyle(dot)
          seen.set(bucket, { background: style.backgroundColor, border: style.borderColor })
        }
      }
      return Object.fromEntries(seen)
    })
  const legendSwatches = await page
    .locator('[data-timeline-colour-legend] [data-timeline-legend-item]')
    .evaluateAll((items) =>
      Object.fromEntries(
        items.map((item) => {
          const style = getComputedStyle(item.firstElementChild as Element)
          return [item.getAttribute('data-timeline-legend-item'), { background: style.backgroundColor, border: style.borderTopColor }]
        }),
      ),
    )
  expect(Object.keys(dotStyles).length).toBeGreaterThan(0)
  for (const [bucket, dot] of Object.entries(dotStyles)) {
    expect(dotStyles[bucket].background).toBe(expected[bucket])
    expect(dot).toEqual(legendSwatches[bucket])
  }
  const bar = page.locator('[data-timeline-bar-id="st-payment-retries"]')
  await expect(bar).toHaveAttribute('data-timeline-bucket', 'inProgress')
  expect(await bar.evaluate((element) => getComputedStyle(element).backgroundColor)).toBe(expected.inProgress)
})

test('timeline colour lenses carry a legend and stay in the link', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const legend = page.locator('[data-timeline-colour-legend]')
  await expect(legend).toContainText('Stage')
  await page.locator('[data-timeline-filters-toggle]').click()
  const panel = page.locator('[data-timeline-filter-panel]')
  await panel.getByLabel('Colour timeline by').selectOption('health')
  await expect(page).toHaveURL(/tlcolor=health/)
  await expect(legend).toContainText('Health')
  await expect(legend).toContainText('At risk')
  await expect(page.locator('[data-timeline-bar-colour]').first()).toHaveAttribute(
    'data-timeline-bar-colour',
    /At risk|Watch|Clear/,
  )
  await panel.getByLabel('Colour timeline by').selectOption('owner')
  await expect(page).toHaveURL(/tlcolor=owner/)
  await expect(legend).toContainText('Owner')
  await expect(legend.locator('[data-timeline-legend-item]').first()).toBeVisible()
  await page.reload()
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-filters-toggle]').click()
  await expect(page.locator('[data-timeline-filter-panel]').getByLabel('Colour timeline by')).toHaveValue('owner')
})

test('initiative rows align in the label column with or without child rows', async ({ page }) => {
  await page.goto('/app?board=b-nova&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const withChildren = page.locator('[data-timeline-label-id="init-identity"]')
  const withoutChildren = page.locator('[data-timeline-label-id="init-data-quality"]')
  await expect(withChildren).toBeVisible()
  await expect(withoutChildren).toBeVisible()
  await expect(withChildren.locator('[data-timeline-group-toggle]')).toHaveCount(1)
  await expect(withoutChildren.locator('[data-timeline-group-toggle]')).toHaveCount(0)
  const [expandableTitle, childlessTitle] = await Promise.all([
    withChildren.getByRole('button', { name: 'Identity platform', exact: true }).boundingBox(),
    withoutChildren.getByRole('button', { name: 'Data quality guardrails', exact: true }).boundingBox(),
  ])
  expect(expandableTitle, 'the expandable initiative title is drawn').not.toBeNull()
  expect(childlessTitle, 'the childless initiative title is drawn').not.toBeNull()
  expect(Math.abs(expandableTitle!.x - childlessTitle!.x)).toBeLessThanOrEqual(0.5)
})

test('timeline conflicts-only filters dependency lines and collapsing hides them with no hidden-dependency control', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const dependency = page.locator('[data-timeline-dependency="lnk-2"]')
  await expect(dependency).toBeVisible()

  await page.locator('[data-timeline-filters-toggle]').click()
  const panel = page.locator('[data-timeline-filter-panel]')
  await panel.getByLabel('Conflicts only').check()
  await expect(page).toHaveURL(/tlconflict=1/)
  await expect(dependency).toHaveCount(0)
  await panel.getByLabel('Conflicts only').uncheck()
  await expect(dependency).toBeVisible()
  await page.locator('[data-timeline-filters-toggle]').click()
  await expect(page.locator('[data-timeline-dependency-notices]')).toHaveCount(0)

  // Collapsing the lane that holds both ends hides the line with no hidden-dependency control.
  // With nothing left to show, the toggle says so and cannot be pressed blindly.
  const dependencyControl = page.locator('[data-timeline-dependency-control]')
  const dependencyToggle = dependencyControl.locator('[data-timeline-dependencies-toggle]')
  const dependencyCount = dependencyControl.locator('[data-timeline-dependency-count]')
  await page.locator('[data-timeline-group-toggle="init-margin"]').click()
  await expect(dependency).toHaveCount(0)
  await expect(page.locator('[data-timeline-dependency-notices]')).toHaveCount(0)
  await expect(page.locator('[data-timeline-dependency-notices-toggle]')).toHaveCount(0)
  await expect(dependencyCount).toHaveText('0')
  await expect(dependencyToggle).toBeDisabled()
  await expect(dependencyToggle).toHaveAttribute('title', 'No dependencies to show in this view')
  await expect(dependencyControl.locator('[data-timeline-dependency-legend]')).toHaveCount(0)
  await page.locator('[data-timeline-group-toggle="init-margin"]').click()
  await expect(dependency).toBeVisible()
  await expect(dependencyCount).not.toHaveText('0')
  await expect(dependencyToggle).toBeEnabled()
})


const KANBAN_KEY = 'kanbantoolkit-state-v3'

function addIsoDays(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number)
  const date = new Date(y, m - 1, d + days)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

async function storedItemDates(page: Page, id: string): Promise<{ start?: string; end?: string; due?: string; rev?: number }> {
  return page.evaluate(
    ({ key, itemId }) => {
      const stored = JSON.parse(localStorage.getItem(key)!) as {
        state: { items: Array<{ id: string; targetStartDate?: string; targetEndDate?: string; dueDate?: string; rev?: number }> }
      }
      const item = stored.state.items.find((entry) => entry.id === itemId)!
      return { start: item.targetStartDate, end: item.targetEndDate, due: item.dueDate, rev: item.rev }
    },
    { key: KANBAN_KEY, itemId: id },
  )
}

async function dragBy(page: Page, locator: Locator, dx: number, dy = 0): Promise<void> {
  const box = (await locator.boundingBox())!
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  await page.mouse.move(x, y)
  await page.mouse.down()
  await page.mouse.move(x + dx, y + dy, { steps: 5 })
  await page.mouse.up()
}

test('a writable bar moves, resizes, edits its dates, clears and undoes', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-group-toggle="init-billing"]').click()
  const bar = page.locator('[data-timeline-bar-id="st-invoice-numbering"]')
  await expect(bar).toBeVisible()
  await bar.scrollIntoViewIfNeeded()
  const scroller = page.locator('[data-timeline-scroll]')
  await scroller.evaluate((el) => {
    el.scrollLeft = 0
  })
  const dayPx = Number(await scroller.getAttribute('data-timeline-day-px'))
  const initial = await storedItemDates(page, 'st-invoice-numbering')

  // Move the span body two days later: both target dates move, the due promise stays put.
  await dragBy(page, bar, dayPx * 2)
  await expect
    .poll(async () => storedItemDates(page, 'st-invoice-numbering'))
    .toMatchObject({ start: addIsoDays(initial.start!, 2), end: addIsoDays(initial.end!, 2), due: initial.due })

  // Resize the end by one day from the hover handle.
  await scroller.evaluate((el) => {
    el.scrollLeft = 0
  })
  await bar.hover({ position: { x: 12, y: 18 } })
  const endHandle = page.locator('[data-timeline-resize-handle="end"][data-timeline-handle-id="st-invoice-numbering"]')
  await dragBy(page, endHandle, dayPx)
  await expect
    .poll(async () => storedItemDates(page, 'st-invoice-numbering'))
    .toMatchObject({ start: addIsoDays(initial.start!, 2), end: addIsoDays(initial.end!, 3), due: initial.due })

  // Undo and redo walk the timeline's drag and resize changes without touching the promise.
  await page.locator('[data-timeline-undo]').click()
  await expect
    .poll(async () => storedItemDates(page, 'st-invoice-numbering'))
    .toMatchObject({ start: addIsoDays(initial.start!, 2), end: addIsoDays(initial.end!, 2), due: initial.due })
  await page.locator('[data-timeline-redo]').click()
  await expect
    .poll(async () => storedItemDates(page, 'st-invoice-numbering'))
    .toMatchObject({ start: addIsoDays(initial.start!, 2), end: addIsoDays(initial.end!, 3), due: initial.due })

  // Clicking the handle opens the side drawer, where its dates edit directly.
  await scroller.evaluate((el) => {
    el.scrollLeft = 0
  })
  await endHandle.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Migrate invoice numbering')
  await expect(page.locator('[data-timeline-schedule-editor]')).toHaveCount(0)
  const typedStart = addIsoDays(initial.start!, 5)
  const typedEnd = addIsoDays(initial.end!, 6)
  await panel.getByLabel('Target end').fill(typedEnd)
  await panel.getByLabel('Target start').fill(typedStart)
  await expect
    .poll(async () => storedItemDates(page, 'st-invoice-numbering'))
    .toMatchObject({ start: typedStart, end: typedEnd, due: initial.due })

  // Clearing each date is explicit in the drawer, never a side effect of a drag.
  await panel.getByLabel('Target end').fill('')
  await panel.getByLabel('Target start').fill('')
  await panel.getByLabel('Due date').fill('')
  await expect
    .poll(async () => storedItemDates(page, 'st-invoice-numbering'))
    .toMatchObject({ start: undefined, end: undefined, due: undefined })
  await page.keyboard.press('Escape')
  await expect(panel).toHaveCount(0)
})

test('a dependency is created by dragging a bar link handle and removed from its detail', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const dependency = page.locator('[data-timeline-dependency="lnk-2"]')
  await expect(dependency).toBeVisible()
  await dependency.locator('path').last().dispatchEvent('click')
  const detail = page.locator('[data-timeline-dependency-detail]')
  await expect(detail).toBeVisible()
  await detail.locator('[data-timeline-dependency-remove]').click()
  await expect(page.locator('[data-timeline-dependency="lnk-2"]')).toHaveCount(0)
  await expect
    .poll(() =>
      page.evaluate((key) => {
        const stored = JSON.parse(localStorage.getItem(key)!) as { state: { links: Array<{ from: string; to: string }> } }
        return stored.state.links.some((link) => link.from === 'st-lakehouse-ingest' && link.to === 'st-cost-attribution')
      }, KANBAN_KEY),
    )
    .toBe(false)

  await page.locator('[data-timeline-fit]').click()
  const source = page.locator('[data-timeline-bar-id="st-lakehouse-ingest"]')
  const target = page.locator('[data-timeline-milestone-id="st-cost-attribution"]')
  await source.scrollIntoViewIfNeeded()
  await target.scrollIntoViewIfNeeded()
  await source.hover()
  const handle = page.locator('[data-timeline-link-handle="st-lakehouse-ingest"]')
  const handleBox = (await handle.boundingBox())!
  const targetBox = (await target.boundingBox())!
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 6 })
  await page.mouse.up()
  await expect
    .poll(() =>
      page.evaluate((key) => {
        const stored = JSON.parse(localStorage.getItem(key)!) as { state: { links: Array<{ from: string; to: string }> } }
        return stored.state.links.find((link) => link.from === 'st-lakehouse-ingest' && link.to === 'st-cost-attribution')
      }, KANBAN_KEY),
    )
    .toBeTruthy()
  await expect(page.locator('[data-timeline-dependencies]')).toBeVisible()
})


test('a dependency link drag can drop on the initiative label on the left', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-group-toggle="init-billing"]').click()
  const source = page.locator('[data-timeline-bar-id="st-invoice-numbering"]')
  const targetLabel = page.locator('[data-timeline-label-id="st-payment-retries"]')
  await expect(source).toBeVisible()
  await expect(targetLabel).toBeVisible()
  await source.scrollIntoViewIfNeeded()
  await source.hover()
  const handle = page.locator('[data-timeline-link-handle="st-invoice-numbering"]')
  const handleBox = (await handle.boundingBox())!
  await targetLabel.scrollIntoViewIfNeeded()
  const targetBox = (await targetLabel.boundingBox())!
  await page.mouse.move(handleBox.x + handleBox.width / 2, handleBox.y + handleBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 6 })
  await expect(targetLabel).toHaveAttribute('data-timeline-link-target', 'true')
  await page.mouse.up()
  await expect
    .poll(() =>
      page.evaluate((key) => {
        const stored = JSON.parse(localStorage.getItem(key)!) as { state: { links: Array<{ from: string; to: string }> } }
        return stored.state.links.some((link) => link.from === 'st-invoice-numbering' && link.to === 'st-payment-retries')
      }, KANBAN_KEY),
    )
    .toBe(true)
})


test('a milestone and a due marker drag their own dates, and an unscheduled item drops onto a day', async ({ page }) => {
  // A due-only milestone on the Program timeline moves both target dates together.
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const milestone = page.locator('[data-timeline-milestone-id="init-margin"]')
  await expect(milestone).toBeVisible()
  const initialMargin = await storedItemDates(page, 'init-margin')
  await milestone.scrollIntoViewIfNeeded()
  const dayPx = Number(await page.locator('[data-timeline-scroll]').getAttribute('data-timeline-day-px'))
  const marker = milestone.locator('[data-timeline-milestone-from]')
  const markerBox = (await marker.boundingBox())!
  await page.mouse.move(markerBox.x + markerBox.width / 2, markerBox.y + markerBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(markerBox.x + markerBox.width / 2 + dayPx, markerBox.y + markerBox.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect
    .poll(async () => storedItemDates(page, 'init-margin'))
    .toMatchObject({ end: addIsoDays(initialMargin.end!, 1), start: initialMargin.start })

  // A due marker on a span moves only the promise, leaving the target window alone.
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const due = page.locator('[data-timeline-due-id="init-signup-redesign"]')
  await expect(due).toBeVisible()
  await due.scrollIntoViewIfNeeded()
  const before = await storedItemDates(page, 'init-signup-redesign')
  const dueBox = (await due.boundingBox())!
  await page.mouse.move(dueBox.x + dueBox.width / 2, dueBox.y + dueBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(dueBox.x + dueBox.width / 2 + dayPx, dueBox.y + dueBox.height / 2, { steps: 5 })
  await page.mouse.up()
  await expect
    .poll(async () => storedItemDates(page, 'init-signup-redesign'))
    .toMatchObject({ due: addIsoDays(before.due!, 1), start: before.start, end: before.end })

  // The unscheduled tray's Schedule control drags onto a day and makes it a one-day target.
  const schedule = page.locator('[data-timeline-unscheduled-schedule="init-slo"]')
  await expect(schedule).toBeVisible()
  await schedule.scrollIntoViewIfNeeded()
  const body = page.locator('[data-timeline-body]')
  const bodyBox = (await body.boundingBox())!
  const viewport = page.viewportSize()!
  const dropY = Math.max(40, Math.min(viewport.height - 40, bodyBox.y + Math.min(60, bodyBox.height / 2)))
  const dropX = Math.min(viewport.width - 80, bodyBox.x + 40)
  const scheduleBox = (await schedule.boundingBox())!
  await page.mouse.move(scheduleBox.x + scheduleBox.width / 2, scheduleBox.y + scheduleBox.height / 2)
  await page.mouse.down()
  await page.mouse.move(dropX, dropY, { steps: 8 })
  await page.mouse.up()
  await expect
    .poll(async () => storedItemDates(page, 'init-slo'))
    .toMatchObject({ start: expect.any(String), end: expect.any(String) })
  const dropped = await storedItemDates(page, 'init-slo')
  expect(dropped.start).toBe(dropped.end)
})


test('shift-click selects bars and dragging one moves the whole selection atomically', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-group-toggle="init-billing"]').click()
  const barA = page.locator('[data-timeline-bar-id="st-invoice-numbering"]')
  const barB = page.locator('[data-timeline-bar-id="st-payment-retries"]')
  await expect(barA).toBeVisible()
  await expect(barB).toBeVisible()
  const scroller = page.locator('[data-timeline-scroll]')
  await scroller.evaluate((el) => {
    el.scrollLeft = 0
  })
  await barA.scrollIntoViewIfNeeded()
  await barB.scrollIntoViewIfNeeded()
  const dayPx = Number(await scroller.getAttribute('data-timeline-day-px'))
  const beforeA = await storedItemDates(page, 'st-invoice-numbering')
  const beforeB = await storedItemDates(page, 'st-payment-retries')

  await barA.click({ modifiers: ['Shift'], position: { x: 10, y: 18 } })
  await barB.click({ modifiers: ['Shift'], position: { x: 10, y: 18 } })
  await expect(page.locator('[data-timeline-selection]')).toContainText('2 selected')
  await expect(page.locator('[data-timeline-bar-id][data-timeline-selected="true"]')).toHaveCount(2)

  const boxB = (await barB.boundingBox())!
  await page.mouse.move(boxB.x + 10, boxB.y + 18)
  await page.mouse.down()
  await page.mouse.move(boxB.x + 10 + dayPx, boxB.y + 18, { steps: 5 })
  await page.mouse.up()
  await expect
    .poll(async () => storedItemDates(page, 'st-invoice-numbering'))
    .toMatchObject({
      start: addIsoDays(beforeA.start!, 1),
      end: addIsoDays(beforeA.end!, 1),
      due: beforeA.due,
    })
  await expect
    .poll(async () => storedItemDates(page, 'st-payment-retries'))
    .toMatchObject({
      start: addIsoDays(beforeB.start!, 1),
      end: addIsoDays(beforeB.end!, 1),
      due: beforeB.due,
    })

  // One Undo reverses the whole batch.
  await page.locator('[data-timeline-undo]').click()
  await expect
    .poll(async () => storedItemDates(page, 'st-invoice-numbering'))
    .toMatchObject({ start: beforeA.start, end: beforeA.end })
  await expect
    .poll(async () => storedItemDates(page, 'st-payment-retries'))
    .toMatchObject({ start: beforeB.start, end: beforeB.end })

  await page.locator('[data-timeline-clear-selection]').click()
  await expect(page.locator('[data-timeline-selection]')).toHaveCount(0)
})


test('the critical-path lens marks the chain, draws float and survives the link', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key)!) as {
      state: { items: Array<{ id: string; targetStartDate?: string; targetEndDate?: string }> }
    }
    const set = (id: string, start: string, end: string) => {
      const item = stored.state.items.find((entry) => entry.id === id)!
      item.targetStartDate = start
      item.targetEndDate = end
    }
    set('st-lakehouse-ingest', '2027-12-01', '2027-12-10')
    set('st-cost-attribution', '2027-12-11', '2027-12-15')
    localStorage.setItem(key, JSON.stringify(stored))
  }, KANBAN_KEY)
  await page.reload()
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-filters-toggle]').click()
  await page.locator('[data-timeline-filter-critical]').check()
  await expect(page).toHaveURL(/tlcritical=1/)
  await expect(page.locator('[data-timeline-critical-legend]')).toContainText('critical path')
  await expect(page.locator('[data-timeline-bar-id="st-lakehouse-ingest"]')).toHaveAttribute('data-timeline-critical', 'true')
  await expect(page.locator('[data-timeline-bar-id="st-cost-attribution"]')).toHaveAttribute('data-timeline-critical', 'true')
  await expect(page.locator('[data-timeline-dependency="lnk-2"]')).toHaveAttribute('data-timeline-dependency-critical', 'true')
  await expect(page.locator('[data-timeline-bar-id="init-revenue"]')).not.toHaveAttribute('data-timeline-critical', 'true')
  await expect(page.locator('[data-timeline-slack-id="init-revenue"]')).toHaveAttribute('data-timeline-slack-days', /\d+/)
  await page.locator('[data-timeline-filter-weekdays]').check()
  await expect(page).toHaveURL(/tlweekdays=1/)
  await expect(page.locator('[data-timeline-critical-legend]')).toContainText('working days')
})

test('reschedule dependents previews, commits an atomic cascade, and Alt bypasses it', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.evaluate((key) => {
    const stored = JSON.parse(localStorage.getItem(key)!) as {
      state: { items: Array<{ id: string; targetStartDate?: string; targetEndDate?: string }> }
    }
    const lakehouse = stored.state.items.find((entry) => entry.id === 'st-lakehouse-ingest')!
    lakehouse.targetStartDate = '2026-10-01'
    lakehouse.targetEndDate = '2026-10-10'
    const cost = stored.state.items.find((entry) => entry.id === 'st-cost-attribution')!
    cost.targetStartDate = undefined
    cost.targetEndDate = '2026-10-11'
    localStorage.setItem(key, JSON.stringify(stored))
  }, KANBAN_KEY)
  await page.reload()
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-filters-toggle]').click()
  await page.locator('[data-timeline-filter-cascade]').check()
  await expect(page).toHaveURL(/tlcascade=1/)
  await page.locator('[data-timeline-filters-toggle]').click()

  const scroller = page.locator('[data-timeline-scroll]')
  await scroller.evaluate((el) => {
    el.scrollLeft = 0
  })
  const bar = page.locator('[data-timeline-bar-id="st-lakehouse-ingest"]')
  await bar.scrollIntoViewIfNeeded()
  const dayPx = Number(await scroller.getAttribute('data-timeline-day-px'))
  const box = (await bar.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + dayPx * 2, box.y + box.height / 2, { steps: 6 })
  await expect(page.locator('[data-timeline-cascade-preview]')).toContainText(/1 dependent item will move/)
  const ghost = page.locator('[data-timeline-ghost-id="st-cost-attribution"]')
  await expect(ghost).toHaveAttribute('data-timeline-ghost-start', '2026-10-13')
  await page.mouse.up()

  await expect
    .poll(async () => storedItemDates(page, 'st-lakehouse-ingest'))
    .toMatchObject({ start: '2026-10-03', end: '2026-10-12' })
  await expect
    .poll(async () => storedItemDates(page, 'st-cost-attribution'))
    .toMatchObject({ start: undefined, end: '2026-10-13' })

  // Undo restores both the dragged blocker and the cascaded dependent.
  await page.locator('[data-timeline-undo]').click()
  await expect
    .poll(async () => storedItemDates(page, 'st-lakehouse-ingest'))
    .toMatchObject({ start: '2026-10-01', end: '2026-10-10' })
  await expect
    .poll(async () => storedItemDates(page, 'st-cost-attribution'))
    .toMatchObject({ start: undefined, end: '2026-10-11' })

  // Holding Alt moves only the dragged item.
  await scroller.evaluate((el) => {
    el.scrollLeft = 0
  })
  await page.keyboard.down('Alt')
  const boxAgain = (await bar.boundingBox())!
  await page.mouse.move(boxAgain.x + boxAgain.width / 2, boxAgain.y + boxAgain.height / 2)
  await page.mouse.down()
  await page.mouse.move(boxAgain.x + boxAgain.width / 2 + dayPx * 2, boxAgain.y + boxAgain.height / 2, { steps: 6 })
  await page.mouse.up()
  await page.keyboard.up('Alt')
  await expect
    .poll(async () => storedItemDates(page, 'st-lakehouse-ingest'))
    .toMatchObject({ start: '2026-10-03', end: '2026-10-12' })
  await expect
    .poll(async () => storedItemDates(page, 'st-cost-attribution'))
    .toMatchObject({ start: undefined, end: '2026-10-11' })
})


test('a focused bar and resize handle move dates by keyboard', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-group-toggle="init-billing"]').click()
  const bar = page.locator('[data-timeline-bar-id="st-invoice-numbering"]')
  await expect(bar).toBeVisible()
  const before = await storedItemDates(page, 'st-invoice-numbering')
  await bar.focus()
  await page.keyboard.press('ArrowRight')
  await expect
    .poll(async () => storedItemDates(page, 'st-invoice-numbering'))
    .toMatchObject({ start: addIsoDays(before.start!, 1), end: addIsoDays(before.end!, 1), due: before.due })
  await page.locator('[data-timeline-undo]').click()
  await expect
    .poll(async () => storedItemDates(page, 'st-invoice-numbering'))
    .toMatchObject({ start: before.start, end: before.end })

  const handle = page.locator('[data-timeline-resize-handle="end"][data-timeline-handle-id="st-invoice-numbering"]')
  await handle.focus()
  await page.keyboard.press('ArrowRight')
  await expect
    .poll(async () => storedItemDates(page, 'st-invoice-numbering'))
    .toMatchObject({ start: before.start, end: addIsoDays(before.end!, 1), due: before.due })
})


test('timeline exports the filtered visible columns and copies the complete reading link', async ({ page, context }) => {
  const origin = 'http://localhost:4173'
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin })
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-group-toggle="init-billing"]').click()
  await page.locator('[data-timeline-search]').fill('Migrate invoice numbering')
  await expect(page.locator('[data-timeline-label-id="st-invoice-numbering"]')).toBeVisible()

  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('[data-timeline-export]').click()])
  expect(download.suggestedFilename()).toMatch(/^timeline-.*\.csv$/)
  const csv = readFileSync((await download.path())!, 'utf8')
  expect(csv.split('\r\n')[0]).toContain('Title,Target start,Target end,Due,Board,Type / kind,Status,Progress %')
  expect(csv).toContain('Migrate invoice numbering')
  expect(csv).not.toContain('Lakehouse ingest pipeline')

  // Copy link carries the scale, filter, columns and critical-path lens, and the link restores them.
  await page.getByRole('group', { name: 'Timeline scale' }).getByRole('button', { name: 'Week', exact: true }).click()
  await page.locator('[data-timeline-filters-toggle]').click()
  await page.locator('[data-timeline-filter-critical]').check()
  await page.locator('[data-timeline-copy-link]').click()
  await expect(page.locator('[data-timeline-copy-link]')).toContainText('Link copied')
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toContain(`${origin}/app?`)
  expect(link).toContain('board=b-atlas')
  expect(link).toContain('view=timeline')
  expect(link).toContain('scale=week')
  expect(link).toContain('tlq=Migrate+invoice+numbering')
  expect(link).toContain('tlcritical=1')
  await page.goto(link)
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(page.locator('[data-timeline-zoom]')).toHaveText('Week')
  await expect(page.locator('[data-timeline-search]')).toHaveValue('Migrate invoice numbering')
  await page.locator('[data-timeline-filters-toggle]').click()
  await expect(page.locator('[data-timeline-filter-critical]')).toBeChecked()
})


test('Expand all and Collapse all drive every initiative chevron', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const expand = page.locator('[data-timeline-expand-all]')
  const collapse = page.locator('[data-timeline-collapse-all]')
  const child = page.locator('[data-timeline-label-id="st-invoice-numbering"]')
  const header = (await page.locator('[data-timeline-label-header]').boundingBox())!
  const actions = (await page.locator('[data-timeline-group-actions]').boundingBox())!
  const firstRow = (await page.locator('[data-timeline-label-id]').first().boundingBox())!
  expect(actions.y, 'actions sit below the initiative header').toBeGreaterThanOrEqual(header.y + header.height - 1)
  expect(actions.y + actions.height, 'actions sit above the initiative rows').toBeLessThanOrEqual(firstRow.y + 1)
  await expect(page.locator('[data-timeline-controls] [data-timeline-expand-all]')).toHaveCount(0)
  await expect(expand).toBeEnabled()
  await expect(collapse).toBeDisabled()
  await expect(child).toHaveCount(0)
  await expand.click()
  await expect(child).toBeVisible()
  await expect(page.locator('[data-timeline-group-toggle="init-billing"]')).toHaveAttribute('aria-expanded', 'true')
  await expect(expand).toBeDisabled()
  await expect(collapse).toBeEnabled()
  await expect(page).toHaveURL(/tlopen=init-billing/)
  await page.reload()
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(child).toBeVisible()
  await expect(expand).toBeDisabled()
  await expect(collapse).toBeEnabled()
  await collapse.click()
  await expect(child).toHaveCount(0)
  await expect(page.locator('[data-timeline-group-toggle="init-billing"]')).toHaveAttribute('aria-expanded', 'false')
  await expect(expand).toBeEnabled()
  await expect(collapse).toBeDisabled()
  await expect(page).toHaveURL(/tlclosed=init-billing/)
  await page.reload()
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(child).toHaveCount(0)
  await expect(expand).toBeEnabled()
  await expect(collapse).toBeDisabled()

  // A Program board opens with its swimlanes expanded, so Collapse all folds them all at once.
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect(page.locator('[data-timeline-label-id="init-consolidation"]')).toBeVisible()
  await expect(expand).toBeDisabled()
  await expect(collapse).toBeEnabled()
  await collapse.click()
  await expect(page.locator('[data-timeline-label-id="init-consolidation"]')).toHaveCount(0)
  await expect(expand).toBeEnabled()
  await expand.click()
  await expect(page.locator('[data-timeline-label-id="init-consolidation"]')).toBeVisible()
})


test('the link handle opens the item drawer on Relationships', async ({ page }) => {
  await page.goto('/app?board=b-lob&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  const handle = page.locator('[data-timeline-link-handle="st-lakehouse-ingest"]')
  await handle.focus()
  await page.keyboard.press('Enter')
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('Lakehouse ingest pipeline')
  await expect(panel.getByRole('button', { name: 'Relationships' })).toHaveAttribute('aria-pressed', 'true')
  await expect(panel.getByRole('button', { name: /Add a dependency/ })).toBeVisible()
  await expect(page.locator('[data-timeline-link-picker]')).toHaveCount(0)
})


test('manual sort reorders rows inside a group by buttons, keyboard and drag, and stays in the link', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline')
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await page.locator('[data-timeline-group-toggle="init-billing"]').click()
  const row = page.locator('[data-timeline-label-id="st-invoice-numbering"]')
  await expect(row).toBeVisible()
  await page.locator('[data-timeline-filters-toggle]').click()
  await page.getByLabel('Sort timeline').selectOption('manual')
  await page.locator('[data-timeline-filters-toggle]').click()
  await expect(page).toHaveURL(/tlsort=manual/)

  const order = () =>
    page.locator('[data-timeline-label-id]').evaluateAll((elements) =>
      elements.map((element) => element.getAttribute('data-timeline-label-id')),
    )
  const before = await order()
  const index = before.indexOf('st-invoice-numbering')
  const next = before[index + 1]
  expect(next, 'a sibling follows in the billing group').toBeTruthy()
  const swapped = [...before]
  swapped[index] = next
  swapped[index + 1] = 'st-invoice-numbering'

  await row.getByRole('button', { name: 'Move Migrate invoice numbering down' }).click()
  await expect.poll(order).toEqual(swapped)
  await expect(page).toHaveURL(/tlorder=/)

  // The order is part of the link and survives a reload.
  await page.reload()
  await expect(page.locator('[data-timeline-body]')).toBeVisible()
  await expect.poll(order).toEqual(swapped)

  // A focused row moves with Alt+ArrowUp, and the drag grip moves it back down.
  const title = row.getByRole('button', { name: /^Migrate invoice numbering/ }).first()
  await title.focus()
  await page.keyboard.press('Alt+ArrowUp')
  await expect.poll(order).toEqual(before)

  const grip = row.getByRole('button', { name: 'Drag Migrate invoice numbering to reorder' })
  const box = (await grip.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + 56, { steps: 5 })
  await page.mouse.up()
  await expect.poll(order).toEqual(swapped)
})
