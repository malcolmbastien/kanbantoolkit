import { expect, test } from '@playwright/test'
import { chooseBoardView, openBoardViews } from './support'
import { readFile } from 'node:fs/promises'

/**
 * The Flow view's reading: a window, a cards flow and a card type, all part of the place.
 *
 * The numbers themselves are unit-tested; this spec is about the reading being real in a browser —
 * the controls change it, and a link keeps it. The heavier chart coverage arrives with the panels
 * that need it.
 */

const FLOW = '/app?board=b-atlas&view=flow'

test('a program board offers Flow across its linked workflows, and a portfolio has none', async ({ page }) => {
  // A program links workflows from other boards, so its Flow compares them at a high level. A
  // portfolio has only its strategy map and no Flow tab.
  await page.goto('/app?board=b-lob')
  await expect(page.getByRole('button', { name: 'Delivery', exact: true })).toBeVisible()
  await chooseBoardView(page, 'Flow')
  const overview = page.locator('[data-program-flow-view]')
  await expect(overview).toBeVisible()
  await expect(overview.getByRole('heading', { name: 'Initiatives workflows' })).toBeVisible()
  await expect(overview.locator('[data-program-flow-workflow="flow-b-portfolio-initiatives"]')).toBeVisible()

  await page.goto('/app?board=b-strategy')
  await expect(page.getByRole('button', { name: 'Delivery', exact: true })).toHaveCount(0)
  await expect(page.locator('[data-board-views-trigger]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Flow', exact: true })).toHaveCount(0)

  // A team board still reads its own flow from the Views menu.
  await page.goto('/app?board=b-atlas')
  const views = await openBoardViews(page)
  await expect(views.getByRole('menuitemradio', { name: /^Flow/ })).toBeVisible()
  await page.keyboard.press('Escape')

  // A Flow link on a portfolio is not an empty report: it lands on the strategy map and the URL is
  // normalised to the place actually shown.
  await page.goto('/app?board=b-strategy&view=flow')
  await expect(page.locator('[data-portfolio-inspector]')).toBeVisible()
  await expect(page.locator('[data-flow-view]')).toHaveCount(0)
  await expect(page).not.toHaveURL(/view=flow/)
})

test('the Flow view opens on a quarter of every cards flow, in the Cycle time section', async ({ page }) => {
  await page.goto(FLOW)

  const view = page.locator('[data-flow-view]')
  await expect(view).toBeVisible()
  // The demo has two cards flows, so the filter is offered and starts on all of them.
  await expect(view.getByLabel('Range')).toHaveValue('12')
  await expect(view.getByLabel('Cards flow')).toHaveValue('')
  await expect(view.getByLabel('Card type')).toHaveValue('')
  await expect(view.locator('[data-flow-section-tab="cycle"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(view.locator('[data-flow-scatter]')).toBeVisible()
  await expect(view.locator('[data-stage-cycle-time]')).toBeVisible()

  // Twelve weekly buckets in the cumulative flow, and twelve in throughput, on their sections.
  await view.locator('[data-flow-section-tab="wip"]').click()
  await expect(view.locator('[data-flow-bucket]')).toHaveCount(12)
  await view.locator('[data-flow-section-tab="delivery"]').click()
  await expect(view.locator('[data-flow-week]')).toHaveCount(12)
})

test('Flow sections are part of the link and an unknown section falls back to Cycle time', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')

  await view.locator('[data-flow-section-tab="wip"]').click()
  await expect(page).toHaveURL(/section=wip/)
  await expect(view.locator('[data-aging-wip]')).toBeVisible()
  await expect(view.locator('[data-stage-cycle-time]')).toHaveCount(0)
  await page.reload()
  await expect(page.locator('[data-flow-section-tab="wip"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-aging-wip]')).toBeVisible()

  await page.locator('[data-flow-section-tab="delivery"]').click()
  await expect(page).toHaveURL(/section=delivery/)
  await expect(page.locator('[data-forecast]')).toBeVisible()
  await page.reload()
  await expect(page.locator('[data-flow-section-tab="delivery"]')).toHaveAttribute('aria-pressed', 'true')

  await page.goto(`${FLOW}&section=nonsense`)
  await expect(page.locator('[data-flow-section-tab="cycle"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page).not.toHaveURL(/section=/)
})

test('two-column Flow panels share their row height', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  const sameHeight = async (left: string, right: string) => {
    const [a, b] = await Promise.all([
      view.locator(`[data-panel="${left}"]`).boundingBox(),
      view.locator(`[data-panel="${right}"]`).boundingBox(),
    ])
    expect(a, left).not.toBeNull()
    expect(b, right).not.toBeNull()
    expect(Math.abs(a!.height - b!.height), `${left} and ${right}`).toBeLessThanOrEqual(1)
    expect(Math.abs(a!.y - b!.y), `${left} and ${right} top edge`).toBeLessThanOrEqual(1)
  }
  await sameHeight('Stage cycle time', 'Cycle time distribution')
  await view.locator('[data-flow-section-tab="wip"]').click()
  await sameHeight('Cards in flight', 'WIP and age')
  await view.locator('[data-flow-section-tab="delivery"]').click()
  await sameHeight('Throughput', 'Flow stability')
})

test('stage cycle time reports typical and tail time for Committed and In Progress', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  const panel = view.locator('[data-stage-cycle-time]')
  await expect(panel).toBeVisible()
  for (const stage of ['committed', 'inProgress']) {
    const row = panel.locator(`[data-stage-cycle-row="${stage}"]`)
    await expect(row).toBeVisible()
    await expect(row).toContainText(/median \d/)
    await expect(row).toContainText(/p85 \d/)
    await expect(row).toContainText(/p95 \d/)
  }
  await expect(panel.locator('[data-stage-cycle-row="committed"]')).toContainText(/cards/)
  await expect(panel.locator('[data-stage-cycle-row="inProgress"]')).toContainText(/cards/)
  // The panel explains its sample on demand, not as a sentence above the chart.
  await view.locator('[data-panel-info="Stage cycle time"]').click()
  await expect(view.locator('[data-panel-note="Stage cycle time"]')).toContainText('A card that never entered a stage')
})

test('a window and a flow are part of the link', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')

  await view.getByLabel('Range').selectOption('4')
  await expect(page).toHaveURL(/range=4/)
  await view.locator('[data-flow-section-tab="wip"]').click()
  await expect(view.locator('[data-flow-bucket]')).toHaveCount(4)
  await view.locator('[data-flow-section-tab="delivery"]').click()
  await expect(view.locator('[data-flow-week]')).toHaveCount(4)
  await view.locator('[data-flow-section-tab="cycle"]').click()

  // The support queue on the demo board holds one waiting and one under way, and one answered.
  const flow = view.getByLabel('Cards flow')
  const support = await flow.locator('option', { hasText: 'Support' }).getAttribute('value')
  expect(support).toBeTruthy()
  await flow.selectOption(support!)
  await expect(page).toHaveURL(new RegExp(`flow=${support}`))
  await expect(view.locator('[data-flow-stat="In flight"] [data-flow-stat-value]')).toHaveText('2')
  await expect(view.locator('[data-flow-stat="Delivered"] [data-flow-stat-value]')).toHaveText('1')
  await expect(view.locator('[data-flow-stat="Flow efficiency"] [data-flow-stat-value]')).toHaveText(/\d+%/)

  // The reading is the account's, not the browser's: a reload opens the same one.
  await page.reload()
  await expect(page.getByLabel('Range')).toHaveValue('4')
  await expect(page.getByLabel('Cards flow')).toHaveValue(support!)
  await expect(page.locator('[data-flow-stat="In flight"] [data-flow-stat-value]')).toHaveText('2')

  // Back to every flow, and the URL stops naming one.
  await page.getByLabel('Cards flow').selectOption('')
  await expect(page).not.toHaveURL(/flow=/)
})

test('a card type is part of the link', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')

  // The Support queue's delivered card is a User Story; the cards in flight there are a Task and a
  // Bug. Narrowing to the story keeps the delivery and drops both of those.
  const flow = view.getByLabel('Cards flow')
  const support = await flow.locator('option', { hasText: 'Support' }).getAttribute('value')
  await flow.selectOption(support!)
  const type = view.getByLabel('Card type')
  const story = await type.locator('option', { hasText: 'User Story' }).getAttribute('value')
  await type.selectOption(story!)

  await expect(page).toHaveURL(new RegExp(`type=${story}`))
  await expect(view.locator('[data-flow-stat="In flight"] [data-flow-stat-value]')).toHaveText('0')
  await expect(view.locator('[data-flow-stat="Delivered"] [data-flow-stat-value]')).toHaveText('1')

  // The reading is the account's, not the browser's. Scoped to the view: the board behind it also
  // has labelled flow bands, and a page-wide label lookup would find those too.
  await page.reload()
  const after = page.locator('[data-flow-view]')
  await expect(after.getByLabel('Cards flow')).toHaveValue(support!)
  await expect(after.getByLabel('Card type')).toHaveValue(story!)
  await expect(after.locator('[data-flow-stat="Delivered"] [data-flow-stat-value]')).toHaveText('1')

  // Back to every type, and the URL stops naming one.
  await after.getByLabel('Card type').selectOption('')
  await expect(page).not.toHaveURL(/type=/)
})

test('the summary figures keep their columns when a number grows', async ({ page }) => {
  await page.goto(FLOW)
  const strip = page.locator('[data-flow-stat="In flight"]').locator('..')
  const stats = strip.locator('[data-flow-stat]')
  await expect(stats).toHaveCount(5)

  const cells = async () =>
    stats.evaluateAll((els) =>
      els.map((el) => {
        const box = el.getBoundingClientRect()
        return { left: Math.round(box.left), right: Math.round(box.right), top: Math.round(box.top), width: Math.round(box.width) }
      }),
    )

  // Five readings, five equal columns on one row — the shape is the card's, not the data's.
  const before = await cells()
  expect(before).toHaveLength(5)
  expect(new Set(before.map((c) => c.top)).size, 'the five readings sit on one row').toBe(1)
  for (const cell of before) expect(Math.abs(cell.width - before[0].width)).toBeLessThanOrEqual(1)

  // A value and a note that both grow by two digits must change nothing about the columns.
  await stats.evaluateAll((els) => {
    const values = ['1,234', '12,345', '1,234d', '1,234d', '100%']
    els.forEach((el, i) => {
      const value = el.querySelector('[data-flow-stat-value]')
      if (value) value.textContent = values[i]
      const note = el.lastElementChild
      if (note && note !== value) note.textContent = 'p85 1,234d · p95 1,234d · 12,345 cards · thin sample'
    })
  })
  const after = await cells()
  expect(after.map((c) => c.left)).toEqual(before.map((c) => c.left))
  expect(after.map((c) => c.width)).toEqual(before.map((c) => c.width))
})

test('a dot in the scatter is the card it stands for', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')

  const dot = view.locator('[data-flow-scatter-point]').first()
  await expect(dot).toBeVisible()
  const label = (await dot.getAttribute('aria-label')) ?? ''
  const title = label.split(' (')[0]
  expect(title.length).toBeGreaterThan(0)

  // Hovering is a rich read, not the browser's title: the card, its type, dates and both times.
  // The chart is the reading; the per-card rows live in the CSV export, not under the plot.
  await expect(view.locator('[data-flow-scatter-table]')).toHaveCount(0)

  await dot.hover()
  const tip = view.locator('[data-flow-scatter-tip]')
  await expect(tip).toBeVisible()
  await expect(tip).toContainText(title)
  await expect(tip.locator('[data-scatter-stage]').first()).toBeVisible()

  await dot.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  // The title is an editable field, not text: the panel's own name is what says which card opened.
  expect(await panel.getAttribute('aria-label')).toContain(title)
})

test('cycle time by week shows each week’s shape, and a week picks itself out on the scatter', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  const weeks = view.locator('[data-cycle-week]')

  await expect(weeks.first()).toBeVisible()
  expect(await weeks.count()).toBe(12)
  await expect(view.locator('[data-cycle-week-box]').first()).toBeVisible()
  await expect(view.locator('[data-cycle-week-cap]').first()).toBeVisible()
  await expect(view.locator('[data-cycle-week-overall]')).toBeVisible()
  await expect(view.getByText(/Faint weeks have fewer/)).toHaveCount(0)

  const withCards = weeks.filter({ has: page.locator('[data-cycle-week-box]') })
  const week = withCards.last()
  await week.click()
  await expect(view.locator('[data-scatter-focus]')).toBeVisible()
  await expect(week).toHaveAttribute('aria-pressed', 'true')
  // The rest of the window stays as context rather than disappearing.
  expect(await view.locator('[data-flow-scatter-point].opacity-20').count()).toBeGreaterThan(0)

  await view.getByRole('button', { name: 'Clear week' }).click()
  await expect(view.locator('[data-scatter-focus]')).toHaveCount(0)

  // Every week's numbers are available, including the empty ones.
  await view.locator('[data-cycle-week-details] summary').click()
  await expect(view.locator('[data-cycle-week-table] tbody tr')).toHaveCount(12)
})

test('aging work lists what is old, and a row opens the card', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  await view.locator('[data-flow-section-tab="wip"]').click()

  const rows = view.locator('[data-flow-aging-row]')
  await expect(rows.first()).toBeVisible()
  expect(await rows.count()).toBeGreaterThan(0)
  const title = (await rows.first().locator('[data-flow-aging-title]').textContent())?.trim() ?? ''
  expect(title.length).toBeGreaterThan(0)
  // A type pill and a status pill, so the row reads without a separate column.
  expect(await rows.first().textContent()).toMatch(/Committed|In Progress|Done/)
  // The cycle-time reference line is a real line, not a hairline.
  expect(await view.locator('[data-aging-p85]').first().evaluate((el) => getComputedStyle(el).width)).toBe('2px')

  await rows.first().click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  expect(await panel.getAttribute('aria-label')).toContain(title)
})

test('cards in flight is a compact oldest-first list with a scrollbar by default', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 })
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  await view.locator('[data-flow-section-tab="wip"]').click()
  const cards = view.locator('[data-flow-aging]')
  const rows = cards.locator('[data-flow-aging-row]')
  const list = cards.locator('[data-flow-aging-list]')

  await expect(cards).toContainText('Committed')
  await expect(cards).toContainText('In Progress')
  // No dense filter strip or view-all toggle: all cards live in the scrollable list from the start.
  await expect(view.getByRole('checkbox')).toHaveCount(0)
  await expect(cards.locator('[data-flow-aging-more]')).toHaveCount(0)
  expect(await rows.count()).toBeGreaterThan(5)
  await expect(list).toHaveCSS('overflow-y', 'scroll')
  const scrollable = await list.evaluate((el) => el.scrollHeight > el.clientHeight + 1)
  expect(scrollable, 'the list scrolls through more than five cards by default').toBe(true)
  await expect(cards).toContainText(/\d+ in flight/)
  // The list is capped at its five-row height, so the paired chart keeps its height and position.
  const [cardsBox, chartBox] = await Promise.all([
    view.locator('[data-panel="Cards in flight"]').boundingBox(),
    view.locator('[data-panel="WIP and age"]').boundingBox(),
  ])
  expect(Math.abs(cardsBox!.height - chartBox!.height)).toBeLessThanOrEqual(1)
  expect(Math.abs(cardsBox!.y - chartBox!.y)).toBeLessThanOrEqual(1)
})

test('aging WIP by stage plots open work and opens a card', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  await view.locator('[data-flow-section-tab="wip"]').click()
  const chart = view.locator('[data-aging-wip]')
  await expect(chart).toBeVisible()
  await expect(chart.locator('[data-aging-wip-plot="committed"]')).toBeVisible()
  await expect(chart.locator('[data-aging-wip-plot="inProgress"]')).toBeVisible()
  await expect(chart.locator('[data-aging-wip-p85="committed"]')).toBeVisible()
  await expect(chart.locator('[data-aging-wip-p85="inProgress"]')).toBeVisible()
  const card = chart.locator('[data-aging-wip-card]').first()
  await expect(card).toBeVisible()
  // Highest and lowest dots keep their full ring inside the plot instead of clipping at the edge.
  for (const stage of ['committed', 'inProgress']) {
    const plot = chart.locator(`[data-aging-wip-plot="${stage}"]`)
    const plotBox = (await plot.boundingBox())!
    const boxes = await plot.locator('[data-aging-wip-card]').evaluateAll((els) =>
      els.map((el) => {
        const box = el.getBoundingClientRect()
        return { top: box.top, bottom: box.bottom }
      }),
    )
    for (const box of boxes) {
      expect(box.top).toBeGreaterThanOrEqual(plotBox.y - 0.5)
      expect(box.bottom).toBeLessThanOrEqual(plotBox.y + plotBox.height + 0.5)
    }
  }
  const title = ((await card.getAttribute('aria-label')) ?? '').split(' (')[0]
  await card.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  expect(await panel.getAttribute('aria-label')).toContain(title)
})

test('WIP and age is a weekly chart with a summary, legend and folded table', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  await view.locator('[data-flow-section-tab="wip"]').click()
  const chart = view.locator('[data-wip-age]')

  await expect(chart).toBeVisible()
  await expect(chart).toHaveAttribute('data-wip-age-grain', 'week')
  await expect(chart.locator('[data-wip-age-summary]')).toContainText('in flight')
  await expect(chart.locator('[data-wip-age-summary]')).toContainText('avg age')
  await expect(chart.locator('[data-wip-age-old]')).toBeVisible()
  for (const label of ['≤1d', '2–7d', '8–14d', '>14d']) {
    await expect(chart.getByText(label, { exact: true })).toBeVisible()
  }
  await expect(view.locator('[data-wip-age-bucket]').first()).toBeVisible()
  await expect(view.locator('[data-wip-age-average]')).toBeVisible()
  // Weekly columns for the default window; every week's numbers stay folded away.
  await expect(view.locator('[data-wip-age-column]')).toHaveCount(12)
  await expect(view.locator('[data-wip-age-table]')).toHaveCount(1)
  // The chart is descriptive: no warning marker or score.
  await expect(view.locator('[data-wip-age-warning]')).toHaveCount(0)

  // A longer window stays weekly, and the table keeps every week.
  await view.getByLabel('Range').selectOption('26')
  await expect(view.locator('[data-wip-age]')).toHaveAttribute('data-wip-age-grain', 'week')
  await expect(view.locator('[data-wip-age-column]')).toHaveCount(26)
  const summary = view.locator('[data-wip-age-details] summary')
  await expect(summary).toBeVisible()
  await summary.click()
  await expect(view.locator('[data-wip-age-table] tbody tr')).toHaveCount(26)
})

test('flow stability sits beside the throughput, not in place of it', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  await view.locator('[data-flow-section-tab="delivery"]').click()
  const stability = view.locator('[data-flow-stability]')

  // The throughput bars are still the throughput reading.
  await expect(view.locator('[data-flow-week]').first()).toBeVisible()
  expect(await view.locator('[data-flow-week]').count()).toBe(12)

  await expect(stability).toBeVisible()
  const net = stability.locator('[data-stability-net]')
  expect(await net.count()).toBe(12)
  const netValues = await net.evaluateAll((nodes) =>
    nodes.map((node) => Number(node.getAttribute('data-stability-net'))),
  )
  // Both directions are real: work left the system some weeks and accumulated in others.
  expect(netValues.some((value) => value > 0)).toBe(true)
  expect(netValues.some((value) => value < 0)).toBe(true)
  await expect(stability.locator('[data-flow-net]')).toBeVisible()
  await expect(stability.locator('[data-stability-summary]')).toHaveCount(0)
  await expect(stability.getByText(/with movement finished at least as much/)).toHaveCount(0)
  await expect(stability.getByText(/Net flow over the window:/)).toHaveCount(0)
})

test('the cycle time distribution is drawn, with the shape said in words', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')

  await expect(view.locator('[data-cycle-histogram]')).toBeVisible()
  await expect(view.getByText('Calendar days', { exact: true })).toBeVisible()
  expect(await view.locator('[data-cycle-histogram-bar]').count()).toBeGreaterThan(0)
  // The long chart explanation is available on demand, not printed in the panel header.
  await expect(view.locator('[data-cycle-histogram-details] p')).toBeHidden()
  await view.locator('[data-panel-info="Cycle time distribution"]').click()
  await expect(view.locator('[data-panel-note="Cycle time distribution"]')).toContainText('Most finished in')
  await page.keyboard.press('Escape')
  // The numbers live behind a compact Details disclosure so the panel stays balanced beside
  // Stage cycle time; opening it shows the table without a duplicate "The numbers" heading.
  await expect(view.locator('[data-cycle-histogram-table]')).toBeHidden()
  await view.locator('[data-cycle-histogram-details] summary').click()
  await expect(view.locator('[data-cycle-histogram-table]')).toBeVisible()
  await expect(view.locator('[data-cycle-histogram-details]')).toContainText('Most finished in')
  await expect(view.getByText('The numbers')).toHaveCount(0)

  // The indicator lines are strong enough to read over a bar, and belong to the plot: they stop
  // at the axis rather than running through the labels below it.
  for (const marker of ['p50', 'p85']) {
    const line = view.locator(`[data-cycle-marker="${marker}"]`)
    await expect(line).toBeVisible()
    expect(await line.evaluate((el) => getComputedStyle(el).width)).toBe('2px')
  }
})

test('both charts colour by card type, and name the colours', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')

  // Scatter: the dots carry the card type's own colour, and the legend names every type present.
  const dots = view.locator('[data-flow-scatter-point]')
  await expect(dots.first()).toBeVisible()
  const fills = await dots.evaluateAll((dots) =>
    [...new Set(dots.map((dot) => (dot as SVGElement).style.fill))],
  )
  expect(fills.length, 'more than one type among the dots').toBeGreaterThan(1)
  const scatterLegend = view.locator('[data-flow-type-legend]').first()
  await expect(scatterLegend).toContainText(/Bug|Task|User Story/)
  const scatterLegendText = await scatterLegend.innerText()

  // Throughput: each week's bar is split into type segments, in the same colours and legend order.
  await view.locator('[data-flow-section-tab="delivery"]').click()
  const segments = view.locator('[data-throughput-type]')
  expect(await segments.count()).toBeGreaterThan(1)
  const segmentColours = await segments.evaluateAll((els) => [...new Set(els.map((el) => (el as HTMLElement).style.backgroundColor))])
  expect(segmentColours.length).toBeGreaterThan(1)
  const throughputLegend = view.locator('[data-flow-type-legend]').first()
  await expect(throughputLegend).toContainText(/Bug|Task|User Story/)
  // The two legends agree about who owns which colour and in what order.
  expect(scatterLegendText).toBe(await throughputLegend.innerText())
})

test('the delivered cards export as CSV, and the screen keeps only the reading', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  await expect(view.locator('[data-flow-scatter]')).toBeVisible()

  // Export sits at the top-right corner of the top card, above the readings it exports.
  const top = view.locator('[data-flow-top]')
  const exportButton = top.getByRole('button', { name: 'Export CSV' })
  const [topBox, exportBox, statBox] = await Promise.all([
    top.boundingBox(),
    exportButton.boundingBox(),
    top.locator('[data-flow-stat]').first().boundingBox(),
  ])
  expect(exportBox!.y).toBeLessThan(statBox!.y)
  expect(topBox!.x + topBox!.width - (exportBox!.x + exportBox!.width)).toBeLessThan(40)

  // Every card delivered in the window, not the most recent screenful: the scatter draws the
  // shape, and the file carries the rows the removed table used to hold.
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    view.getByRole('button', { name: 'Export CSV' }).click(),
  ])
  expect(download.suggestedFilename()).toMatch(/-flow\.csv$/)
  const file = await readFile((await download.path())!, 'utf8')
  const lines = file.split('\r\n').filter(Boolean)
  expect(lines[0]).toBe('Card,Type,Created,Committed,Done,Lead (days),Cycle (days)')
  expect(lines.length, 'a header and at least one delivered card').toBeGreaterThan(1)
  // The demo's delivered history reaches the file, with the type a reader would recognise.
  expect(file).toContain('User Story')
})

test('the demo forecast answers with a range and the assumptions behind it', async ({ page }) => {
  // The demo carries ten archived deliveries over ten weeks, so a first visit sees the answer a
  // real team would get rather than the thin-history refusal.
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  await view.locator('[data-flow-section-tab="delivery"]').click()
  await expect(view.locator('[data-forecast]')).toBeVisible()
  await expect(view.locator('[data-forecast-refusal]')).toHaveCount(0)
  for (const share of ['p50', 'p85', 'p95']) {
    await expect(view.locator(`[data-forecast-date="${share}"]`)).not.toHaveText('—')
    await expect(view.locator(`[data-forecast-date="${share}"]`)).toContainText(/\d{4}/)
  }

  // The assumptions are available on demand, with the size of the sample behind them, rather
  // than printed as long always-visible notes under both forecast questions.
  await expect(view.getByText(/5,000 trials over \d+ weeks/)).toHaveCount(0)
  await view.locator('[data-forecast-info]').click()
  const forecastNote = view.locator('[data-forecast-note]')
  await expect(forecastNote).toContainText(/5,000 trials over \d+ weeks/)
  await expect(forecastNote).toContainText('Throughput is assumed weekly')
  await page.keyboard.press('Escape')
  await view.locator('[data-forecast-by-info]').click()
  await expect(view.locator('[data-forecast-by-note]')).toContainText('dependencies are not modelled')
  await page.keyboard.press('Escape')

  // The service level's usage explanation is tucked behind its info control too.
  await expect(view.getByText(/Type a duration to read the share/)).toHaveCount(0)
  await view.locator('[data-sle-info]').click()
  await expect(view.locator('[data-sle-note]')).toContainText('Type a duration to read the share')
  await page.keyboard.press('Escape')

  // The other reading of the same trials: how much lands by a date, and for how many. With no
  // number asked for, the question is the whole open scope; a smaller N names its share of it.
  await expect(view.locator('[data-forecast-by]')).toContainText('chance all')
  await view.getByLabel('At least cards').fill('1')
  await expect(view.locator('[data-forecast-by]')).toContainText('at least 1 of')
  await expect(view.locator('[data-forecast-by]')).toContainText('open cards by then')
})

test('the service level expectation follows the share chosen', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  await view.locator('[data-flow-section-tab="delivery"]').click()

  const line = view.locator('[data-sle-line]')
  await expect(line).toContainText('85% of the')
  await view.getByLabel('Service level share').selectOption('50')
  await expect(line).toContainText('50% of the')
  await view.getByLabel('Service level share').selectOption('95')
  await expect(line).toContainText('95% of the')
})

test('the service level reads a duration as well as a confidence, on either clock', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  await view.locator('[data-flow-section-tab="delivery"]').click()
  const line = view.locator('[data-sle-line]')
  const day = view.getByLabel('Service level days')

  // The day-first direction: a duration gives back the share of the same sample.
  await day.fill('8')
  await day.press('Enter')
  await expect(line).toContainText('% of the')
  await expect(line).toContainText('from entering In Progress')
  // The chosen line is drawn on the cycle-time charts, not just stated in the panel.
  await view.locator('[data-flow-section-tab="cycle"]').click()
  await expect(view.locator('[data-scatter-line="service"]')).toBeVisible()

  // The other clock: lead time counts from commitment, and the URL carries the reading.
  await view.locator('[data-flow-section-tab="delivery"]').click()
  await view.getByRole('group', { name: 'Service level basis' }).getByRole('button', { name: 'Lead' }).click()
  await expect(line).toContainText('from commitment')
  await expect(page).toHaveURL(/sle=lead/)
  await expect(page).toHaveURL(/sle-share=/)
  // A lead-time reading has no line on the cycle-time charts.
  await view.locator('[data-flow-section-tab="cycle"]').click()
  await expect(view.locator('[data-scatter-line="service"]')).toHaveCount(0)

  const shared = page.url()
  await page.goto(shared)
  await page.locator('[data-flow-section-tab="delivery"]').click()
  const reloaded = page.locator('[data-flow-view] [data-sle-line]')
  await expect(reloaded).toContainText('from commitment')
  await expect(reloaded).toContainText('% of the')
})

test('calls a thin sample thin without header filler copy', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')

  await expect(view.getByText(/Read from the cards/)).toHaveCount(0)
  await expect(view.locator('[data-flow-history]')).toHaveCount(0)
  await expect(view.getByText('In flight and delivered are as of now.')).toHaveCount(0)

  // The support queue has one delivered card: enough for a chart, not enough for a confident line.
  await view.getByLabel('Cards flow').selectOption({ label: 'Support' })
  await view.getByLabel('Range').selectOption('4')
  await view.locator('[data-panel-info="Cycle time by delivery"]').click()
  await expect(view.locator('[data-panel-note="Cycle time by delivery"]')).toContainText('Only 1 delivered card')
  await page.keyboard.press('Escape')
  await expect(view.getByText(/thin sample/).first()).toBeVisible()
  // And the forecast refuses with what it would need, rather than guessing from one card.
  await view.locator('[data-flow-section-tab="delivery"]').click()
  await expect(view.locator('[data-forecast-refusal]')).toContainText('Not enough history')
  await expect(view.locator('[data-forecast-by-refusal]')).toContainText('Not enough history')
  // The refusal names what would make it answer, rather than only that it will not.
  await expect(view.locator('[data-forecast-refusal]')).toContainText('Needs 4 weeks and 8 cards')
})

test('a reading this build does not know falls back to the default, not to a blank screen', async ({ page }) => {
  await page.goto(`${FLOW}&range=7&flow=f-missing`)

  const view = page.locator('[data-flow-view]')
  await expect(view).toBeVisible()
  await expect(view.getByLabel('Range')).toHaveValue('12')
  await expect(view.getByLabel('Cards flow')).toHaveValue('')
  // The URL is normalised to the reading actually shown: one place, one link.
  await expect(page).not.toHaveURL(/range=7/)
  await expect(page).not.toHaveURL(/flow=/)
})

test('the planning cards say what they answer and what they count', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  await view.locator('[data-flow-section-tab="delivery"]').click()

  // The service level names its sample and what the time is measured from.
  await expect(view.locator('[data-sle-line]')).toContainText('finished here')
  await expect(view.locator('[data-sle-line]')).toContainText('from entering In Progress')

  // The bottom panel is a forecast now that Planning is a board view of its own.
  await expect(view.getByText('Forecast', { exact: true })).toBeVisible()
  await expect(view.getByText('Planning', { exact: true })).toHaveCount(0)

  // Each question is stated as the thing it answers, and the open count says where it comes from.
  await expect(view.getByText('When all open cards are done', { exact: true })).toBeVisible()
  await expect(view.getByText('Chance all open cards are done by a date', { exact: true })).toBeVisible()
  const openLine = view.locator('[data-forecast]').getByText(/open cards? in /)
  await expect(openLine).toContainText('weeks of history')

  // The forecast scope reads delivery work only and offers no Backlog control.
  await expect(view.locator('[data-forecast-scope]').getByRole('checkbox')).toHaveCount(0)
  await expect(view.locator('[data-forecast-scope]')).toContainText('Forecast scope')
})

test('the forecast scope sits above both delivery questions, with no Backlog checkbox', async ({ page }) => {
  await page.goto(FLOW)
  await page.locator('[data-flow-section-tab="delivery"]').click()
  const scope = page.locator('[data-forecast-scope]')
  await expect(scope.getByRole('checkbox')).toHaveCount(0)
  await expect(page.locator('[data-forecast] input[type="checkbox"]')).toHaveCount(0)
  await expect(page.locator('[data-forecast-by] input[type="checkbox"]')).toHaveCount(0)

  const box = async (locator: ReturnType<typeof page.locator>) => (await locator.boundingBox())!
  const scopeBox = await box(scope)
  for (const card of ['[data-forecast]', '[data-forecast-by]']) {
    const cardBox = await box(page.locator(card))
    expect(cardBox.y, `${card} is below the shared scope`).toBeGreaterThanOrEqual(scopeBox.y + scopeBox.height - 1)
  }
  expect((await box(page.locator('[data-sle]'))).y, 'service level is beside the scope, not under it').toBeLessThan(scopeBox.y + 2)
  await expect(page.locator('[data-forecast-scope-line]')).toContainText('open cards in')
})

test('the glossary defines the clocks the charts use', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  const glossary = view.locator('[data-flow-glossary]')
  // The definitions no longer take a permanent panel at the top of the screen.
  await expect(glossary).toHaveCount(0)
  await expect(view.locator('[data-flow-scatter]')).toBeVisible()
  // The custom tooltip is the only one: no native title bubble on the same trigger.
  await expect(view.locator('[data-flow-definitions]')).not.toHaveAttribute('title', /.*/)
  await expect(view.locator('[data-panel-info="Cycle time by delivery"]')).not.toHaveAttribute('title', /.*/)
  await view.locator('[data-flow-definitions]').click()
  await expect(glossary).toBeVisible()

  for (const term of ['Created', 'Committed', 'Lead time', 'Cycle time', 'Flow efficiency', 'Time in stage', 'Aging WIP']) {
    await expect(glossary.getByText(term, { exact: true })).toBeVisible()
  }
  // The distinctions a reader most often gets wrong: commitment enters a delivery flow's
  // Committed stage, time before commitment is not counted, and cycle starts at In Progress.
  await expect(glossary).toContainText("first time it enters a delivery flow's Committed stage")
  await expect(glossary).toContainText('Time before commitment, including discovery, is not counted')
  await expect(glossary).toContainText('the work once it is under way')
})

test('delivery Flow reports no Backlog health', async ({ page }) => {
  await page.goto(FLOW)
  const view = page.locator('[data-flow-view]')
  await expect(view.locator('[data-backlog-health]')).toHaveCount(0)
  await expect(view).not.toContainText('Backlog health')
})
