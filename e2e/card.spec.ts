import { expect, test } from '@playwright/test'
import { laneRegion, openBoard, openOverviewDetails } from './support'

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
      people: box(card.querySelector('[data-card-people]')),
      meta: box(card.querySelector('[data-card-meta-row]')),
      cap: box(card.querySelector('[data-card-type-cap]')),
      strip: box(card.querySelector('[data-card-type-strip]')),
      // Anything a reader could press *on the roll-up itself*: there must be nothing, and the line
      // itself must not be the control.
      control:
        card.querySelector('button[title^="Rolls up to"], a[title^="Rolls up to"]') ??
        card.querySelector('[title^="Rolls up to"] button, [title^="Rolls up to"] a'),
    }
  })
}

test('the roll-up sits under the title, the meta row keeps progress, and the foot keeps its facts and people', async ({ page }) => {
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

  // Sub-task progress sits in the meta row; people and the lane age share the footer beneath it.
  expect(shape.meta).not.toBeNull()
  expect(shape.age!.top, 'the foot sits below the meta row').toBeGreaterThanOrEqual(shape.meta!.bottom)
  expect(shape.people!.top, 'people sit in the footer cell below the meta row').toBeGreaterThanOrEqual(shape.meta!.bottom)
  expect(Math.abs(shape.people!.top - shape.age!.top), 'people and lane age share the footer row').toBeLessThanOrEqual(8)
  await expect(page.locator('[data-card-id="st-signup-rebuild"] [data-card-meta-row] [data-card-people]')).toHaveCount(0)
  await expect(page.locator('[data-card-id="st-signup-rebuild"] [data-card-footer] [data-card-people]')).toBeVisible()
  expect(shape.rollup!.bottom, 'the roll-up stays above the meta row').toBeLessThanOrEqual(shape.meta!.top)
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

test('tags sit at the left of the Full card’s meta row', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-enterprise-sso"]')
  const meta = card.locator('[data-card-meta-row]')
  const tags = meta.locator('[title^="Tag:"]')
  await expect(tags).toHaveCount(2)
  await expect(card.locator('[title^="Tag:"]')).toHaveCount(2)
  const metaBox = (await meta.boundingBox())!
  const firstTag = (await tags.first().boundingBox())!
  expect(firstTag.x, 'the first tag sits at the meta row’s left edge').toBeGreaterThanOrEqual(metaBox.x)
  expect(firstTag.x - metaBox.x).toBeLessThanOrEqual(16)
  expect(firstTag.y).toBeGreaterThanOrEqual(metaBox.y)
  expect(firstTag.y + firstTag.height).toBeLessThanOrEqual(metaBox.y + metaBox.height)

  // The wide initiative card still puts its tags in the left-foot slot.
  await page.goto('/app?board=b-nova')
  const initiative = page.locator('[data-workflow="initiatives"] [data-card-id="init-identity"]')
  await expect(initiative.locator('[data-card-footer] [title="Tag: security"]')).toBeVisible()
  await expect(initiative.locator('[title="Tag: security"]')).toHaveCount(1)
})

test('a saved URL sits at the right of the card footer, beside the people', async ({ page }) => {
  await openBoard(page)
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: { items?: Array<{ id: string; externalLabel?: string; externalUrl?: string }> }
    }
    const card = parsed.state?.items?.find((item) => item.id === 'st-signup-rebuild')
    if (!card) return false
    card.externalLabel = 'SIGNUP-12'
    card.externalUrl = 'https://spec.example.com/signup'
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  const footer = card.locator('[data-card-footer]')
  const link = footer.locator('a[href="https://spec.example.com/signup"]')
  await expect(link).toBeVisible()
  await expect(link).toContainText('SIGNUP-12')

  const box = async (locator: typeof footer) => (await locator.boundingBox())!
  const footerBox = await box(footer)
  const factsBox = await box(footer.locator(':scope > div').first())
  const endBox = await box(footer.locator('[data-card-footer-end]'))
  const linkBox = await box(link)
  const peopleBox = await box(footer.locator('[data-card-people]'))
  expect(factsBox.x, 'the due date and age stay on the left').toBeLessThan(footerBox.x + footerBox.width / 2)
  expect(linkBox.x, 'the link follows the left facts').toBeGreaterThanOrEqual(factsBox.x + factsBox.width)
  expect(linkBox.x + linkBox.width, 'the link stays inside the card').toBeLessThanOrEqual(footerBox.x + footerBox.width + 1)
  expect(peopleBox.x, 'people remain the rightmost foot item').toBeGreaterThanOrEqual(linkBox.x + linkBox.width)
  // The link and people form one right-aligned group, so a longer link label may extend past the
  // footer's midpoint while the group itself stays flush with the card's right padding.
  const rightGap = footerBox.x + footerBox.width - (endBox.x + endBox.width)
  expect(rightGap, 'the link and people sit flush with the footer right edge').toBeGreaterThanOrEqual(0)
  expect(rightGap, 'the group keeps the footer right padding').toBeLessThanOrEqual(8)
})

test('sub-tasks are the first fact in the Full card’s meta row', async ({ page }) => {
  await openBoard(page)
  const meta = page.locator('[data-card-id="st-payment-retries"] [data-card-meta-row]')
  const order = await meta.evaluate((el) => {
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

test('a type None card with only a priority keeps no empty header strip', async ({ page }) => {
  await openBoard(page)

  // A card with type None and no status mark except its priority: the priority keeps the
  // top-right corner, but joins the title row instead of leaving an empty 24px header above it.
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  await openOverviewDetails(panel)
  await panel.getByRole('button', { name: /^Type:/ }).click()
  await panel.getByRole('option', { name: 'None' }).click()
  await page.getByRole('button', { name: 'Close' }).click()

  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  const mark = card.locator('[data-card-title-row] [data-card-priority]')
  await expect(mark).toBeVisible()
  await expect(card.locator('[data-card-header]')).toHaveCount(0)
  const geometry = await card.evaluate((element) => {
    const rect = element.getBoundingClientRect()
    const badge = element.querySelector('[data-card-title-row] [data-card-priority]')!.getBoundingClientRect()
    const title = element.querySelector('[data-card-title-row]')!.getBoundingClientRect()
    return {
      rightGap: Math.round(rect.right - badge.right),
      topGap: Math.round(badge.top - rect.top),
      titleTopGap: Math.round(title.top - rect.top),
    }
  })
  expect(geometry.rightGap, 'the priority mark is in the top-right corner').toBeLessThan(24)
  expect(geometry.topGap, 'the priority sits at the top of the card').toBeLessThan(16)
  expect(geometry.titleTopGap, 'the title starts at the top of the card').toBeLessThan(12)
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

test('a new card is offered only in the Committed column', async ({ page }) => {
  await openBoard(page)
  const cards = page.locator('[data-workflow="cards"]').first()
  // The offer is a Committed affordance: one per committed cell, and nowhere downstream.
  await expect(cards.getByRole('button', { name: /^Add card to / })).toHaveCount(1)
  for (const name of ['In Progress', 'Done']) {
    await expect(laneRegion(page, name).getByRole('button', { name: /^Add card to / })).toHaveCount(0)
  }
})

test('a column header wears its stage colour', async ({ page }) => {
  await openBoard(page)
  // A soft tint of the stage's hue with dark ink: identifiable, but not shouting over the cards.
  const done = page.locator('[data-workflow="cards"] [data-lane-header]').filter({ hasText: 'Done' }).first()
  await expect(done).toHaveClass(/bg-green-200/)
  await expect(done.locator('[data-lane-count]')).toHaveClass(/bg-surface/)

  // A sub-column header is a white shelf with a thin outline, not a second dark column.
  const dev = page.locator('[data-workflow="cards"] [data-lane-header]').filter({ hasText: 'Dev' }).first()
  expect(await dev.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe('1px')
})

test('a Done card keeps its green edge and its type cap and tinted header strip', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-signup-screens"]')
  await expect(card).toHaveClass(/border-green-200/)
  await expect(card.locator('[data-card-type-cap]')).toBeVisible()
  await expect(card.locator('[data-card-type-strip]')).toHaveCSS('background-color', 'rgb(240, 249, 255)')
  const foot = card.locator('[data-card-footer]')
  await expect(foot).toHaveClass(/border-slate-100/)
  expect(await foot.evaluate((el) => getComputedStyle(el).backgroundColor)).toBe('rgb(255, 255, 255)')
})

test('a card type wears its soft tint and cap, and never truncates its name', async ({ page }) => {
  await openBoard(page)

  const tokens = async (id: string) => {
    const card = page.locator(`[data-card-id="${id}"]`)
    return card.evaluate((el) => {
      const cap = el.querySelector('[data-card-type-cap]') as HTMLElement
      const strip = el.querySelector('[data-card-type-strip]') as HTMLElement
      const label = [...el.querySelectorAll('[data-card-type-strip] span')].find(
        (span) => span.childElementCount === 0 && Boolean(span.textContent?.trim()),
      ) as HTMLElement
      const icon = el.querySelector('[data-card-type-strip] [data-type-icon] svg') as SVGElement | null
      const style = getComputedStyle
      return {
        capHeight: cap.getBoundingClientRect().height,
        capColor: style(cap).backgroundColor,
        headerColor: style(strip).backgroundColor,
        borderColor: style(strip).borderBottomColor,
        textColor: style(label).color,
        iconColor: icon ? style(icon).color : null,
        labelWidth: label.getBoundingClientRect().width,
        labelScroll: label.scrollWidth,
      }
    })
  }

  // The blocked demo card gives its cap, icon and label ink to the blocked rose palette, while
  // keeping the type's glyph and name on one line.
  const story = await tokens('st-enterprise-sso')
  expect(story.capHeight).toBe(3)
  expect(story.capColor).not.toBe('rgb(2, 132, 199)')
  expect(story.textColor).not.toBe('rgb(12, 74, 110)')
  expect(story.iconColor).not.toBe('rgb(3, 105, 161)')
  const blockedStory = page.locator('[data-card-id="st-enterprise-sso"]')
  await expect(blockedStory.locator('[data-card-type-cap]')).toHaveClass(/bg-solid-rose-700/)
  await expect(blockedStory.locator('[data-card-type-strip]')).toHaveClass(/bg-rose-100/)
  await expect(blockedStory.locator('[data-card-type-strip]')).toHaveClass(/border-rose-200/)
  await expect(blockedStory).toHaveClass(/bg-rose-50/)
  await expect(blockedStory.getByText('User Story', { exact: true })).toHaveClass(/text-rose-800/)
  await expect(blockedStory.locator('[data-card-type-strip] [data-type-icon]')).toHaveClass(/text-rose-800/)
  expect(story.labelScroll, 'the type name is not clipped or ellipsized').toBeLessThanOrEqual(Math.ceil(story.labelWidth) + 1)

  const typicalStory = await tokens('st-signup-rebuild')
  expect(typicalStory.capHeight).toBe(3)
  expect(typicalStory.capColor).toBe('rgb(2, 132, 199)')
  expect(typicalStory.headerColor).toBe('rgb(240, 249, 255)')
  expect(typicalStory.borderColor).toBe('rgb(224, 242, 254)')
  expect(typicalStory.textColor).toBe('rgb(12, 74, 110)')
  expect(typicalStory.iconColor).toBe('rgb(3, 105, 161)')
  const bug = await tokens('st-signup-validation')
  expect(bug.capColor).toBe('rgb(225, 29, 72)')
  expect(bug.headerColor).toBe('rgb(255, 241, 242)')
  expect(bug.borderColor).toBe('rgb(255, 228, 230)')
  expect(bug.textColor).toBe('rgb(136, 19, 55)')
  expect(bug.iconColor).toBe('rgb(190, 18, 60)')
  await page.goto('/app?board=b-atlas&view=discovery')
  const spike = await tokens('st-pricing-experiment')
  expect(spike.capColor).toBe('rgb(217, 119, 6)')
  expect(spike.headerColor).toBe('rgb(255, 251, 235)')
  expect(spike.textColor).toBe('rgb(120, 53, 15)')
  expect(spike.iconColor).toBe('rgb(180, 83, 9)')
  await openBoard(page)
  const task = await tokens('st-pricing-cache')
  expect(task.capColor).toBe('rgb(100, 116, 139)')
  expect(task.headerColor).toBe('rgb(242, 246, 250)')
  expect(task.borderColor).toBe('rgb(226, 232, 240)')
  expect(task.textColor).toBe('rgb(51, 65, 85)')

  // The dependency stays in the body on the parent row, not in the header strip.
  const sso = page.locator('[data-card-id="st-enterprise-sso"]')
  await expect(sso.locator('[data-card-header]')).toContainText('Blocked')
  await expect(sso.locator('[data-card-header]')).not.toContainText('Waiting on 2')
  await expect(sso.locator('[data-card-lineage]')).toContainText('Waiting on 2')
})

test('header status pills, the priority square and avatar spacing follow the Soft Tint + Cap guide', async ({ page }) => {
  await openBoard(page)

  // A blocked card keeps its status pill and priority square in the 24px Full header strip.
  const blocked = page.locator('[data-card-id="st-enterprise-sso"]')
  const strip = blocked.locator('[data-card-type-strip]')
  const stripBox = (await strip.boundingBox())!
  expect(Math.round(stripBox.height), 'the Full tinted header strip is 24px tall').toBe(24)
  const actions = strip.locator('[data-card-header-actions]')
  await expect(actions.locator(':scope > *')).toHaveCount(2)
  const blockedPill = actions.getByText('Blocked', { exact: true })
  await expect(blockedPill).toHaveClass(/bg-solid-rose-600/)
  await expect(blockedPill).toHaveClass(/text-white/)
  const square = actions.locator('[data-card-priority]')
  const squareBox = (await square.boundingBox())!
  expect(Math.round(squareBox.width)).toBe(20)
  expect(Math.round(squareBox.height)).toBe(20)
  const squareStyle = await square.evaluate((el) => {
    const style = getComputedStyle(el)
    return { border: style.borderColor, background: style.backgroundColor }
  })
  await expect(square).toHaveClass(/border-rose-200/)
  expect(squareStyle.border).not.toBe('rgb(224, 242, 254)')
  expect(squareStyle.background).toBe('rgb(255, 255, 255)')

  // High priority uses the amber-700 chevron in the same bordered square.
  const high = page.locator('[data-card-id="st-signup-rebuild"] [data-card-priority]')
  await expect(high.locator('svg')).toHaveClass(/text-amber-700/)
  expect((await high.locator('svg').boundingBox())!.width).toBe(16)

  // The Unowned pill uses amber-100 / amber-300 / amber-900.
  const unowned = page.locator('[data-card-id="st-pricing-cache"] [data-card-warning-badge="unowned"]')
  await expect(unowned).toBeVisible()
  const unownedStyle = await unowned.evaluate((el) => {
    const style = getComputedStyle(el)
    return { background: style.backgroundColor, border: style.borderColor, color: style.color }
  })
  expect(unownedStyle).toEqual({
    background: 'rgb(254, 243, 199)',
    border: 'rgb(252, 211, 77)',
    color: 'rgb(120, 53, 15)',
  })

  // 24px assignee faces with a 4px gap, not overlapping negative margins.
  const people = page.locator('[data-card-id="st-signup-rebuild"] [data-card-people]')
  await expect(people).toBeVisible()
  const faces = await people.evaluate((el) => {
    const nodes = [...el.children] as HTMLElement[]
    return nodes.map((node) => {
      const rect = node.getBoundingClientRect()
      return { x: Math.round(rect.x), width: Math.round(rect.width), height: Math.round(rect.height) }
    })
  })
  expect(faces).toHaveLength(2)
  expect(faces.every((face) => face.width === 24 && face.height === 24)).toBe(true)
  expect(faces[1].x - (faces[0].x + faces[0].width)).toBe(4)
})

test('the Full card header is compact and the Summary header is tighter still', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  const measure = () =>
    card.evaluate((el) => {
      const strip = el.querySelector('[data-card-type-strip]')!.getBoundingClientRect()
      const header = el.querySelector('[data-card-header]')!.getBoundingClientRect()
      const cap = el.querySelector('[data-card-type-cap]')!.getBoundingClientRect()
      return { cap: Math.round(cap.height), strip: Math.round(strip.height), header: Math.round(header.height) }
    })
  expect(await measure()).toEqual({ cap: 3, strip: 24, header: 27 })

  await page.getByRole('radio', { name: 'Summary' }).click()
  await expect(card).toHaveAttribute('data-card-detail', 'summary')
  expect(await measure()).toEqual({ cap: 3, strip: 22, header: 25 })
})

test('Full spacing is tight, and the Summary title sits higher between header and footer', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  const bodyStyle = await card.locator('[data-card-body]').evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      top: style.paddingTop,
      bottom: style.paddingBottom,
      left: style.paddingLeft,
      right: style.paddingRight,
      gap: style.rowGap,
    }
  })
  expect(bodyStyle).toEqual({ top: '4px', bottom: '4px', left: '6px', right: '6px', gap: '2px' })
  const stripSide = await card.locator('[data-card-type-strip]').evaluate((el) => {
    const style = getComputedStyle(el)
    return { left: style.paddingLeft, right: style.paddingRight }
  })
  expect(stripSide).toEqual({ left: '6px', right: '6px' })
  const footerStyle = await card.locator('[data-card-footer]').evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      top: style.paddingTop,
      bottom: style.paddingBottom,
      left: style.paddingLeft,
      right: style.paddingRight,
    }
  })
  expect(footerStyle).toEqual({ top: '2px', bottom: '2px', left: '6px', right: '6px' })

  await page.getByRole('radio', { name: 'Summary' }).click()
  const summaryTitle = card.locator('[data-summary-title-row]')
  const summaryStyle = await summaryTitle.evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      top: style.paddingTop,
      bottom: style.paddingBottom,
      left: style.paddingLeft,
      right: style.paddingRight,
    }
  })
  expect(summaryStyle).toEqual({ top: '4px', bottom: '4px', left: '6px', right: '6px' })
  const summaryFooterStyle = await card.locator('[data-card-footer]').evaluate((el) => {
    const style = getComputedStyle(el)
    return {
      top: style.paddingTop,
      bottom: style.paddingBottom,
      left: style.paddingLeft,
      right: style.paddingRight,
    }
  })
  expect(summaryFooterStyle).toEqual({ top: '4px', bottom: '4px', left: '6px', right: '6px' })
})

test('the selected card wears a layered frame above its header without adding a check marker', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-invoice-numbering"]')
  const strip = card.locator('[data-card-type-strip]')
  const typeIcon = strip.locator('[data-type-icon]').first()
  const leftBefore = (await typeIcon.boundingBox())!.x - (await strip.boundingBox())!.x

  await card.click()
  await expect(page.locator('[data-item-panel]')).toBeVisible()

  await expect(card.locator('[data-card-selected-marker]')).toHaveCount(0)
  const wash = card.locator('[data-card-selected-wash]')
  await expect(wash).toBeVisible()
  await expect(card).toHaveClass(/border-indigo-600/)

  // The frame is one continuous outline on the card above the header and footer, so its curved
  // corners meet cleanly and no second painted curve can open a seam.
  const frame = await card.evaluate((el) => {
    const style = getComputedStyle(el)
    const washStyle = getComputedStyle(el.querySelector('[data-card-selected-wash]')!)
    return {
      outlineWidth: style.outlineWidth,
      outlineStyle: style.outlineStyle,
      outlineOffset: style.outlineOffset,
      outlineColor: style.outlineColor,
      washShadow: washStyle.boxShadow,
      z: Number(washStyle.zIndex),
    }
  })
  expect(frame.outlineWidth).toBe('3px')
  expect(frame.outlineStyle).toBe('solid')
  expect(frame.outlineOffset).toBe('-3px')
  expect(frame.washShadow, 'the wash adds no second inset frame').toBe('none')
  expect(await card.locator('[data-card-type-cap]').evaluate((el) => el.getBoundingClientRect().height)).toBe(3)
  expect(frame.z).toBeGreaterThanOrEqual(30)
  const rootShadow = await card.evaluate((el) => getComputedStyle(el).boxShadow)
  expect(rootShadow).toContain('rgba(79, 70, 229, 0.5)')
  // The cap under the frame takes the frame's indigo, so no type-colour sliver can show at edges.
  const capUnderFrame = await card.locator('[data-card-type-cap]').evaluate((el) => getComputedStyle(el).backgroundColor)
  expect(capUnderFrame).toBe(frame.outlineColor)

  // Selection adds no element to the strip, so the type icon keeps its place.
  const leftAfter = (await typeIcon.boundingBox())!.x - (await strip.boundingBox())!.x
  expect(Math.abs(leftAfter - leftBefore), 'the type icon does not move').toBeLessThanOrEqual(1)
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

  // A type None card draws no cap or tinted strip; its header keeps the status pill and the
  // priority square, and any further warnings sit on their own quiet row in the body.
  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  await expect(card.locator('[data-card-type-cap]')).toHaveCount(0)
  await expect(card.locator('[data-card-type-strip]')).toHaveCount(0)
  const header = card.locator('[data-card-header]')
  const unowned = header.getByText('Unowned')
  await expect(unowned).toBeVisible()
  const priority = header.locator('[aria-label^="Priority"]')
  await expect(priority).toBeVisible()
  const p = (await priority.boundingBox())!
  const u = (await unowned.boundingBox())!
  expect(p.x).toBeGreaterThan(u.x + u.width)
  const late = card.locator('[data-card-secondary-warnings]').getByText(/late sub-task/)
  await expect(late).toBeVisible()
})

test('a new card is selected, with its title ready to type', async ({ page }) => {
  await openBoard(page)
  const before = await page.locator('[data-workflow="cards"] [data-card-id]').count()

  await page.getByRole('button', { name: 'Add card to Committed' }).first().click()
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
test('a newly created card settles into its lane and an existing one stays still', async ({ page }) => {
  await openBoard(page)
  const existing = page.locator('[data-workflow="cards"] [data-card-id="st-enterprise-sso"]')
  const newCard = page.locator('[data-workflow="cards"] [data-card-id]').filter({ hasText: 'New card' })

  await page.getByRole('button', { name: 'Add card to Committed' }).first().click()
  await expect(newCard).toHaveClass(/motion-settle/)
  await expect(existing).not.toHaveClass(/motion-settle/)
  // The entrance is one-shot: the class drops once the card has settled.
  await expect(newCard).not.toHaveClass(/motion-settle/, { timeout: 2000 })
})

test('Full cards list dependency links in both directions and open the linked item', async ({ page }) => {
  await openBoard(page)
  await page.waitForFunction(() => Boolean(localStorage.getItem('kanbantoolkit-state-v3')))
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const stored = JSON.parse(localStorage.getItem(key)!) as {
      state?: {
        links?: Array<{ id: string; from: string; to: string }>
        items?: Array<{ id: string; blocked?: boolean; blockedReason?: string }>
      }
    }
    if (!stored.state?.links) return false
    const dependency = stored.state.items?.find((item) => item.id === 'init-identity')
    if (dependency) {
      dependency.blocked = true
      dependency.blockedReason = 'Waiting on the gateway contract'
    }
    stored.state.links.push(
      { id: 'lnk-card-links-done', from: 'st-identity-contract-v1', to: 'st-enterprise-sso' },
      { id: 'lnk-card-links-successor', from: 'st-enterprise-sso', to: 'st-signup-validation' },
      { id: 'lnk-card-links-archived', from: 'st-register-export', to: 'st-enterprise-sso' },
    )
    localStorage.setItem(key, JSON.stringify(stored))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  const card = page.locator('[data-card-id="st-enterprise-sso"]')
  await expect(card).toHaveAttribute('data-card-detail', 'full')
  const links = card.locator('[data-card-links]')
  await expect(links).toBeVisible()
  await expect(links).toHaveAttribute('data-card-link-count', '3')
  await expect(links).toContainText('Links (3)')
  // The live waiting count stays open-only, while the links section names every live relation.
  await expect(card.locator('[data-open-dependencies]')).toContainText('Waiting on 2')

  const depends = links.locator('[data-card-link-group="dependencies"]')
  const waiting = links.locator('[data-card-link-group="dependents"]')
  await expect(depends).toContainText('Depends on')
  await expect(depends).toContainText('must finish first')
  await expect(depends.locator('span.text-micro.font-bold').first()).toHaveClass(/text-amber-800/)
  await expect(waiting).toContainText('Waiting on this')
  await expect(waiting).toContainText('waiting on this card')
  await expect(waiting.locator('span.text-micro.font-bold').first()).toHaveClass(/text-indigo-800/)

  const rows = depends.locator('[data-card-link]')
  await expect(rows).toHaveCount(2)
  await expect(rows.nth(0)).toHaveAttribute('data-card-link-id', 'init-identity')
  await expect(rows.nth(0)).toContainText('Identity platform')
  await expect(rows.nth(0)).toContainText('In Progress')
  await expect(rows.nth(0)).toHaveAttribute('data-card-link-away', '')
  await expect(rows.nth(0)).toHaveAttribute('data-card-link-blocked', 'true')
  await expect(rows.nth(0).locator('[data-card-link-blocked-badge]')).toContainText('Blocked')
  await expect(rows.nth(0).locator('[data-card-link-blocked-badge]')).not.toHaveAttribute('title')
  await expect(rows.nth(0)).not.toHaveAttribute('title')
  await expect(rows.nth(0)).toHaveAttribute('aria-label', /blocked: Waiting on the gateway contract/)
  await expect(rows.nth(0)).toHaveClass(/border-rose-400/)
  await expect(rows.nth(1)).toHaveAttribute('data-card-link-id', 'st-identity-contract')
  await expect(rows.nth(1)).not.toHaveAttribute('data-card-link-blocked')
  await expect(rows.nth(1)).toHaveClass(/border-amber-400/)
  await expect(rows.nth(1)).toContainText('Define the identity contract')

  // Hovering a dependency row opens a rich reading of the linked card, not a native tooltip.
  await rows.nth(0).hover()
  const preview = page.locator('[data-card-link-preview]')
  await expect(preview).toBeVisible()
  await expect(preview).toContainText('Identity platform')
  await expect(preview).toContainText('Blocked: Waiting on the gateway contract')
  await expect(preview).toContainText('Initiative')
  await expect(preview.locator('[data-pip-status]')).toHaveText('In Progress')
  await expect(preview).toContainText('Jonah Tran')
  await expect(preview).toContainText('Diego Santos')
  await expect(preview).toContainText('Team Nova')
  await expect(preview).toContainText('security')
  await page.mouse.move(2, 100)
  await expect(preview).toHaveCount(0)
  // Satisfied and archived links stay in the drawer rather than becoming card-face rows.
  await expect(links).not.toContainText('Identity contract v1')
  await expect(links).not.toContainText('Export the register as CSV')

  const successor = waiting.locator('[data-card-link]')
  await expect(successor).toHaveCount(1)
  await expect(successor).toHaveAttribute('data-card-link-id', 'st-signup-validation')
  await expect(successor).toContainText('Signup validation on retry')
  await expect(successor).toContainText('In Progress')
  await expect(successor).not.toHaveAttribute('data-card-link-away')
  await expect(successor).toHaveClass(/border-indigo-400/)

  // The section sits below the footer and its rows are inset to the card's 6px edge.
  const footerBox = (await card.locator('[data-card-footer]').boundingBox())!
  const linksBox = (await links.boundingBox())!
  expect(linksBox.y).toBeGreaterThanOrEqual(footerBox.y + footerBox.height - 1)
  await expect(links).toHaveClass(/px-1\.5/)

  // A same-board link opens that card's drawer without opening the source card.
  await successor.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Signup validation on retry')
  await expect(page).toHaveURL(/board=b-atlas/)
  await panel.getByRole('button', { name: 'Close' }).click()
  await expect(panel).toHaveCount(0)

  // A link to another board opens the linked item in the side drawer here, with its off-board notice.
  await rows.nth(0).click()
  await expect(page).toHaveURL(/board=b-atlas/)
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Identity platform')
  await expect(panel.locator('[data-panel-offboard]')).toBeVisible()
  await expect(rows.nth(0).locator('svg.lucide-arrow-up-right')).toHaveCount(0)
})

test('dependency links draw only at Full and take the blocked card’s rose surface', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-enterprise-sso"]')
  const links = card.locator('[data-card-links]')
  await expect(links).toBeVisible()
  await expect(links).toHaveClass(/bg-rose-50/)
  const row = links.locator('[data-card-link-id="init-identity"]')
  await expect(row).toHaveClass(/bg-rose-100/)
  await expect(row).toHaveAttribute('aria-label', /on another board/)

  for (const level of ['Summary', 'Compact', 'Mini'] as const) {
    await page.getByRole('radio', { name: level }).click()
    await expect(card).toHaveAttribute('data-card-detail', level.toLowerCase())
    await expect(card.locator('[data-card-links]')).toHaveCount(0)
  }
  await page.getByRole('radio', { name: 'Full' }).click()
  await expect(card.locator('[data-card-links]')).toBeVisible()
})

test('board create buttons act on click and leave an open drawer alone on mouse down', async ({ page }) => {
  await openBoard(page)
  const panel = page.locator('[data-item-panel]')
  const bar = page.locator('[data-board-toolbar]')
  const cards = page.locator('[data-workflow="cards"] [data-card-id]:not([data-card-initiative])')
  const initiatives = page.locator('[data-workflow="initiatives"]').first()
  const cardCount = () => cards.count()
  const initiativeCount = () => initiatives.locator('[data-card-id]').count()
  const closePanel = async () => {
    await panel.getByRole('button', { name: 'Close' }).click()
    await expect(panel).toHaveCount(0)
  }
  const openExistingCard = async () => {
    await cards.first().click()
    await expect(panel).toBeVisible()
    return panel.getByLabel('Title')
  }
  const pressWithoutRelease = async (button: import('@playwright/test').Locator, title: import('@playwright/test').Locator, before: () => Promise<number>) => {
    await button.scrollIntoViewIfNeeded()
    const box = (await button.boundingBox())!
    const old = await title.inputValue()
    const count = await before()
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
    await page.mouse.down()
    await expect(panel).toBeVisible()
    await expect(title).toHaveValue(old)
    await expect.poll(before).toBe(count)
    await page.mouse.up()
  }

  // Embedded Add card and Add initiative buttons.
  let before = await cardCount()
  let title = await openExistingCard()
  await pressWithoutRelease(
    page.getByRole('button', { name: 'Add card to Committed' }).first(),
    title,
    cardCount,
  )
  await expect(panel.getByLabel('Title')).toHaveValue('New card')
  await expect(panel.getByLabel('Title')).toBeFocused()
  await expect.poll(cardCount).toBe(before + 1)
  await closePanel()

  before = await initiativeCount()
  title = await openExistingCard()
  await pressWithoutRelease(
    initiatives.getByRole('button', { name: 'Add initiative to Committed' }),
    title,
    initiativeCount,
  )
  await expect(panel.getByLabel('Title')).toHaveValue('New initiative')
  await expect(panel.getByLabel('Title')).toBeFocused()
  await expect.poll(initiativeCount).toBe(before + 1)
  await closePanel()

  // Secondary-bar Card and Initiative create actions share the same click-only behaviour.
  before = await cardCount()
  title = await openExistingCard()
  await pressWithoutRelease(bar.getByRole('button', { name: 'Card', exact: true }), title, cardCount)
  await expect(panel.getByLabel('Title')).toHaveValue('New card')
  await expect(panel.getByLabel('Title')).toBeFocused()
  await expect.poll(cardCount).toBe(before + 1)
  await closePanel()

  before = await initiativeCount()
  title = await openExistingCard()
  await pressWithoutRelease(bar.getByRole('button', { name: 'Initiative', exact: true }), title, initiativeCount)
  await expect(panel.getByLabel('Title')).toHaveValue('New initiative')
  await expect(panel.getByLabel('Title')).toBeFocused()
  await expect.poll(initiativeCount).toBe(before + 1)
})

