import { expect, test, type Page } from '@playwright/test'
import { cardsIn, openBoard, openOverviewDetails } from './support'

/**
 * The drawer's four edits, each asserted where it matters: **on the card**, after the drawer has
 * closed. A field that changes inside a panel and nowhere else is a field that did not change.
 */

/** Open the first card of the Committed and answer its id. */
async function openFirstCommittedCard(page: Page): Promise<string> {
  const [id] = await cardsIn(page, 'Committed')
  await page.locator(`[data-card-id="${id}"]`).click()
  await expect(page.getByLabel('Title')).toBeVisible()
  return id
}

const closeDrawer = (page: Page) => page.getByRole('button', { name: 'Close' }).click()
const card = (page: Page, id: string) => page.locator(`[data-card-id="${id}"]`)

test('a title edited in the drawer is the card’s title', async ({ page }) => {
  await openBoard(page)
  const id = await openFirstCommittedCard(page)

  await page.getByLabel('Title').fill('Renamed where a person renames it')
  await closeDrawer(page)

  await expect(card(page, id)).toContainText('Renamed where a person renames it')
})

test('Overview opens with a structured Details summary and keeps the fields behind Expand', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  const details = panel.locator('[data-overview-details]')
  const summary = panel.locator('[data-overview-summary]')
  const summaryContent = panel.locator('[data-overview-summary-content]')
  const fields = panel.locator('[data-overview-fields]')

  // The drawer opens with the summary and the content in view; the full fields start folded away.
  await expect(details).not.toHaveAttribute('open', '')
  await expect(summary).toBeVisible()
  await expect(summaryContent).toBeVisible()
  await expect(fields).toBeHidden()
  await expect(summary.getByText('Status & column', { exact: true })).toBeVisible()
  await expect(summary.getByText('In Progress › Dev', { exact: true })).toBeVisible()
  await expect(summary.getByText('Priority', { exact: true })).toBeVisible()
  await expect(summary.getByText('High', { exact: true })).toBeVisible()
  const summaryType = summary.locator('[data-overview-summary-type="t-story"]')
  await expect(summaryType).toContainText('Type')
  await expect(summaryType).toContainText('User Story')
  await expect(summaryType.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(14, 165, 233)')
  await expect(summary.getByText('Parent', { exact: true })).toBeVisible()
  await expect(summary.getByText('Signup redesign', { exact: true })).toBeVisible()
  await expect(summary.getByText('People', { exact: true })).toBeVisible()
  await expect(summary.getByText('Riley Kim', { exact: true }).first()).toBeVisible()
  await expect(summary.getByText('Maya Blake', { exact: true }).first()).toBeVisible()
  await expect(summary.getByText('Due', { exact: true })).toHaveCount(0)
  await expect(summary.getByText('Tags', { exact: true })).toHaveCount(0)
  await expect(summary.getByText('Created by', { exact: true })).toHaveCount(0)

  // The toggle keeps one width across Expand and Collapse.
  const toggle = panel.locator('[data-overview-toggle]')
  const closed = (await toggle.boundingBox())!
  await expect(panel.getByText('Expand', { exact: true })).toBeVisible()
  await expect(panel.getByText('Collapse', { exact: true })).toBeHidden()

  await summary.click()
  await expect(details).toHaveAttribute('open', '')
  await expect(summaryContent).toBeHidden()
  await expect(fields).toBeVisible()
  await expect(fields.getByText('Status & column', { exact: true })).toBeVisible()
  await expect(fields.locator('[data-field="Priority"]')).toBeVisible()
  await expect(fields.getByText('Created by', { exact: true })).toBeVisible()
  await expect(fields.locator('[data-created-by]')).toContainText('Riley Kim')
  const open = (await toggle.boundingBox())!
  expect(Math.abs(open.width - closed.width), 'the toggle keeps one width').toBeLessThanOrEqual(0.5)
  expect(Math.abs(open.height - closed.height), 'the toggle keeps one height').toBeLessThanOrEqual(0.5)
  await expect(panel.getByText('Collapse', { exact: true })).toBeVisible()
  await expect(panel.getByText('Expand', { exact: true })).toBeHidden()

  await summary.click()
  await expect(details).not.toHaveAttribute('open', '')
  await expect(summaryContent).toBeVisible()
  await expect(fields).toBeHidden()
})

test('an unassigned card shows no creator name in the Details summary', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-pricing-cache"]').click()
  const panel = page.locator('[data-item-panel]')
  const summary = panel.locator('[data-overview-summary]')
  const fields = panel.locator('[data-overview-fields]')

  await expect(summary.getByText('People', { exact: true })).toHaveCount(0)
  await expect(summary.getByText('Created by', { exact: true })).toHaveCount(0)
  await expect(summary.getByText('Riley Kim', { exact: true })).toHaveCount(0)

  await summary.click()
  await expect(fields.getByText('Created by', { exact: true })).toBeVisible()
  await expect(fields.locator('[data-created-by]')).toContainText('Riley Kim')
  await expect(fields.locator('[data-created-by]')).toHaveAttribute('data-created-by', 'u-rk')
})

test('the Details summary shows the absolute due date beside an overdue or due-soon chip', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  const summary = panel.locator('[data-overview-summary]')
  const summaryContent = panel.locator('[data-overview-summary-content]')

  // An overdue promise carries both its date and how late it is in the collapsed summary.
  await openOverviewDetails(panel)
  await panel.getByLabel('Due date', { exact: true }).fill('2020-01-02')
  await summary.click()
  await expect(summaryContent).toBeVisible()
  const overdueDate = summary.locator('[data-overview-summary-due-date="2020-01-02"]')
  await expect(overdueDate).toBeVisible()
  await expect(overdueDate).toHaveText(/\d/)
  await expect(summary.locator('[data-due="overdue"]')).toContainText('overdue')
  await expect(summary.locator('[data-due="overdue"]')).toHaveAttribute('data-due-date', '2020-01-02')

  // A due-soon chip also names a relative day, so its absolute date is shown too.
  const soon = await page.evaluate(() => {
    const day = new Date()
    day.setDate(day.getDate() + 2)
    const pad = (value: number) => String(value).padStart(2, '0')
    return `${day.getFullYear()}-${pad(day.getMonth() + 1)}-${pad(day.getDate())}`
  })
  await summary.click()
  await panel.getByLabel('Due date', { exact: true }).fill(soon)
  await summary.click()
  await expect(summary.locator(`[data-overview-summary-due-date="${soon}"]`)).toBeVisible()
  await expect(summary.locator('[data-due="soon"]')).toContainText('Due in 2d')

  // A later due date is already written in full by the chip; no duplicate date is added.
  await summary.click()
  await panel.getByLabel('Due date', { exact: true }).fill('2099-01-31')
  await summary.click()
  await expect(summary.locator('[data-overview-summary-due-date]')).toHaveCount(0)
  await expect(summary.locator('[data-due="later"]')).toContainText('Due')
})

test('the Details summary adds tags, dates, a due promise and a link only when they are set', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-enterprise-sso"]').click()
  const panel = page.locator('[data-item-panel]')
  const summary = panel.locator('[data-overview-summary]')

  // Seeded tags and a target window join the summary; an empty due date and link do not.
  await expect(summary.locator('[data-overview-summary-tag]')).toHaveCount(2)
  // A tag with no icon shows no reserved blank at the start of its chip.
  const customerSummaryTag = summary.locator('[data-overview-summary-tag]', { hasText: 'customer-facing' })
  await expect(customerSummaryTag.locator('[data-type-icon], [data-type-icon-slot]')).toHaveCount(0)
  await expect(
    summary.locator('[data-overview-summary-tag]', { hasText: 'security' }).locator('[data-type-icon]'),
  ).toBeVisible()
  await expect(summary.getByText('Tags', { exact: true })).toBeVisible()
  await expect(summary.getByText('Target start', { exact: true })).toBeVisible()
  await expect(summary.getByText('Target end', { exact: true })).toBeVisible()
  await expect(summary.getByText('Due', { exact: true })).toHaveCount(0)
  await expect(summary.getByText('External link', { exact: true })).toHaveCount(0)

  // Setting them in the expanded fields brings them into the summary when it folds again.
  await openOverviewDetails(panel)
  await panel.getByLabel('Due date', { exact: true }).fill('2030-01-02')
  await panel.getByLabel('External link label').fill('ATLAS-431')
  await panel.getByLabel('External link URL').fill('https://jira.example.com/browse/ATLAS-431')
  await panel.getByLabel('External link URL').blur()
  await summary.click()

  await expect(summary.getByText('Due', { exact: true })).toBeVisible()
  await expect(summary.locator('[data-due]')).toBeVisible()
  await expect(summary.getByText('External link', { exact: true })).toBeVisible()
  await expect(summary.getByText('ATLAS-431', { exact: true })).toBeVisible()
})

test('the drawer header keeps the type, title, controls and block action in two tidy rows', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  const boxes = () =>
    panel.evaluate((root) => {
      const box = (selector: string) => {
        const el = root.querySelector(selector)
        if (!el) return null
        const r = el.getBoundingClientRect()
        return { x: r.x, y: r.y, width: r.width, height: r.height, cy: r.y + r.height / 2 }
      }
      const blockEl = [...root.querySelectorAll('button')].find((el) =>
        el.textContent?.includes('Mark blocked'),
      )
      const boxOf = (el: Element | null | undefined) => {
        if (!el) return null
        const r = el.getBoundingClientRect()
        return { x: r.x, y: r.y, width: r.width, height: r.height, cy: r.y + r.height / 2 }
      }
      return {
        type: box('[data-panel-type]'),
        connections: box('[data-item-connections]'),
        close: box('button[title="Close"], button[aria-label="Close"]'),
        title: box('textarea[aria-label="Title"]'),
        block: boxOf(blockEl),
      }
    })

  const typed = await boxes()
  expect(typed.type).not.toBeNull()
  // The type sits in the utility row with the controls, not on a reserved row of its own.
  expect(Math.abs(typed.type!.cy - typed.connections!.cy)).toBeLessThanOrEqual(2)
  // Mark blocked shares the title row.
  expect(Math.abs(typed.title!.cy - typed.block!.cy)).toBeLessThanOrEqual(2)
  const topGap = typed.title!.y - (typed.close!.y + typed.close!.height)
  expect(topGap, 'the title sits just below the utility row').toBeLessThanOrEqual(16)

  await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const parsed = JSON.parse(localStorage.getItem(key)!) as {
      state: { items: Array<{ id: string; typeId: string }> }
    }
    parsed.state.items.find((entry) => entry.id === 'st-signup-rebuild')!.typeId = 't-none'
    localStorage.setItem(key, JSON.stringify(parsed))
  })
  await page.reload()
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const untyped = await boxes()
  expect(untyped.type).toBeNull()
  // With no type the title starts at the same place and the block action keeps its title row:
  // there is no blank band where a type chip would have been.
  expect(Math.abs(untyped.title!.y - typed.title!.y)).toBeLessThanOrEqual(2)
  expect(Math.abs(untyped.title!.cy - untyped.block!.cy)).toBeLessThanOrEqual(2)
})

test('a card from another board keeps its type and the notice carries the external-link Open action', async ({ page }) => {
  await openBoard(page)
  await page.getByTitle('Open Identity platform on Team Nova').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel.locator('[data-panel-type]')).toHaveText('Initiative')
  await expect(panel.locator('[data-panel-board]')).toHaveCount(0)

  // The notice names both boards in short copy and is the one place that opens the card's board.
  const notice = panel.locator('[data-panel-offboard]')
  await expect(notice).toHaveAttribute('data-panel-offboard-context', 'boundary')
  await expect(notice).toHaveAttribute('data-panel-offboard-readonly', '')
  await expect(notice).toContainText('This card is on Team Nova')
  const lock = notice.locator('[data-panel-offboard-lock]')
  await expect(lock).toContainText('Read-only')
  await expect(lock.locator('svg')).toHaveCount(1)
  await expect(notice.locator('[data-panel-offboard-detail]')).toHaveText(
    'Shown here as an external dependency on Team Atlas. Open it on Team Nova to edit.',
  )
  await expect(notice).not.toContainText('Viewed from')
  // A card on another board is read-only here until it opens on its own board.
  await expect(panel.getByLabel('Title')).toBeDisabled()
  const connections = panel.getByRole('button', { name: 'Connections', exact: true })
  await expect(connections).toBeDisabled()
  await expect(connections).toHaveAttribute('title', 'Open this card on Team Nova to view its connections')
  const open = notice.locator('[data-panel-offboard-open]')
  await expect(open).toContainText('Open on Team Nova')
  await expect(open.locator('svg')).toHaveCount(1)
  await expect(notice.locator('svg')).toHaveCount(2)
  await expect(panel.getByRole('button', { name: 'Open on board' })).toHaveCount(0)

  // The type chip is whole and not clipped in the utility row.
  const typeChip = await panel.locator('[data-panel-type]').evaluate((element) => ({
    scroll: element.scrollWidth,
    client: element.clientWidth,
  }))
  expect(typeChip.scroll).toBeLessThanOrEqual(typeChip.client + 1)

  await open.click()
  await expect(panel).toBeVisible()
  await expect(page.getByRole('main', { name: 'Team Nova' })).toBeVisible()
  await expect(panel.locator('[data-panel-offboard]')).toHaveCount(0)
  await expect(panel.getByLabel('Title')).toBeEnabled()
  await expect(connections).toBeEnabled()
  await expect(connections).toHaveAttribute('title', 'Show this item’s connections')
})

test('off-board notice distinguishes a card absent from the board and an away-from-board view', async ({ page }) => {
  await page.goto('/app?board=b-atlas&item=st-lakehouse-ingest')
  const panel = page.locator('[data-item-panel]')
  const absent = panel.locator('[data-panel-offboard]')
  await expect(absent).toHaveAttribute('data-panel-offboard-context', 'not-shown')
  await expect(absent).toHaveAttribute('data-panel-offboard-readonly', '')
  await expect(absent.locator('[data-panel-offboard-lock]')).toContainText('Read-only')
  await expect(absent).toContainText('This card is on Team Nova')
  await expect(absent.locator('[data-panel-offboard-detail]')).toHaveText(
    'Not shown on Team Atlas. Open it on Team Nova to edit.',
  )
  await expect(absent).not.toContainText('Viewed from')
  await expect(panel.getByLabel('Title')).toBeDisabled()
  await expect(panel.getByRole('button', { name: 'Connections', exact: true })).toBeDisabled()

  // Away from a board, a card that lives on the selected board stays editable.
  await page.goto('/app?board=b-atlas&view=dashboard&item=st-signup-rebuild')
  const awayPanel = page.locator('[data-item-panel]')
  const away = awayPanel.locator('[data-panel-offboard]')
  await expect(away).toHaveAttribute('data-panel-offboard-context', 'away')
  await expect(away).not.toHaveAttribute('data-panel-offboard-readonly', '')
  await expect(away.locator('[data-panel-offboard-lock]')).toHaveCount(0)
  await expect(away.locator('[data-panel-offboard-detail]')).toHaveText(
    'Opened away from a board. Edits here still change this card.',
  )
  await expect(away).not.toContainText('Viewed from')
  await expect(awayPanel.getByLabel('Title')).toBeEnabled()
  await expect(awayPanel.getByRole('button', { name: 'Connections', exact: true })).toBeEnabled()
})

test('a Timeline view of the card’s own board shows no off-board notice and stays editable', async ({ page }) => {
  await page.goto('/app?board=b-atlas&view=timeline&item=st-signup-rebuild')
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.locator('[data-panel-offboard]')).toHaveCount(0)
  await expect(panel.getByLabel('Title')).toBeEnabled()

  // A card from another board opened on this timeline still says where it lives and stays read-only.
  await page.goto('/app?board=b-atlas&view=timeline&item=st-trial-eligibility')
  const other = page.locator('[data-item-panel]')
  await expect(other).toBeVisible()
  const notice = other.locator('[data-panel-offboard]')
  await expect(notice).toContainText('This card is on Team Nova')
  await expect(notice).toHaveAttribute('data-panel-offboard-readonly', '')
  await expect(other.getByLabel('Title')).toBeDisabled()
})

test('Connections on a card that lives on another board stays disabled until it opens on that board', async ({ page }) => {
  await openBoard(page)
  await page.getByTitle('Open Identity platform on Team Nova').click()
  const panel = page.locator('[data-item-panel]')
  const connections = panel.getByRole('button', { name: 'Connections', exact: true })
  await expect(panel.locator('[data-panel-offboard]')).toContainText('This card is on Team Nova')
  await expect(connections).toBeDisabled()
  await expect(connections).toHaveAttribute('title', 'Open this card on Team Nova to view its connections')
  await expect(page.locator('[data-connection-link]')).toHaveCount(0)

  // Opening the card on Team Nova makes the card editable and its Connections button live.
  await panel.locator('[data-panel-offboard-open]').click()
  await expect(page.getByRole('main', { name: 'Team Nova' })).toBeVisible()
  await expect(panel.locator('[data-panel-offboard]')).toHaveCount(0)
  await expect(connections).toBeEnabled()
  await expect(connections).toHaveAttribute('title', 'Show this item’s connections')
  await connections.click()
  await expect(connections).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('[data-connection-link]').first()).toBeVisible()
  await connections.click()
  await expect(connections).toHaveAttribute('aria-pressed', 'false')
  await expect(page.locator('[data-connection-link]')).toHaveCount(0)
})

test('a long title wraps onto multiple lines in the drawer instead of being cut off', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  const title = panel.getByLabel('Title')
  const long = 'A deliberately long card title that needs more than one line inside the narrow side drawer so every word stays visible'
  await title.fill(long)

  const metrics = await title.evaluate((el) => {
    const field = el as HTMLTextAreaElement
    return {
      height: field.getBoundingClientRect().height,
      scrollHeight: field.scrollHeight,
      clientHeight: field.clientHeight,
      scrollWidth: field.scrollWidth,
      clientWidth: field.clientWidth,
    }
  })
  expect(metrics.height, 'the field grows beyond a single line').toBeGreaterThan(40)
  expect(metrics.scrollHeight, 'no wrapped line is clipped vertically').toBeLessThanOrEqual(metrics.clientHeight + 1)
  expect(metrics.scrollWidth, 'no part of the title runs off the side').toBeLessThanOrEqual(metrics.clientWidth + 1)

  // The wrapped title is what the card keeps after the drawer closes and reopens.
  await closeDrawer(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  await expect(panel.getByLabel('Title')).toHaveValue(long)
})

test('a description is one rich editor, and the toolbar formats in place', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()

  // One surface: the description is the editable text, not a raw field with a preview elsewhere.
  const editor = page.getByRole('textbox', { name: 'Description' })
  await expect(editor).toBeVisible()
  await expect(page.getByRole('button', { name: 'Write', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Preview', exact: true })).toHaveCount(0)
  for (const name of ['Bold', 'Italic', 'Inline code', 'Link', 'Bulleted list', 'Numbered list', 'Heading']) {
    await expect(page.getByRole('button', { name, exact: true })).toBeVisible()
  }

  // The saved markdown is already the rendered description on the surface.
  await expect(editor).toContainText('One page, one field at a time.')

  // A selection formatted from the toolbar changes the words in place, not a preview below them.
  await editor.click()
  await page.keyboard.press('Control+A')
  await page.getByRole('button', { name: 'Bold' }).click()
  await expect(editor.locator('b, strong').first()).toContainText('One page')
  await page.getByRole('button', { name: 'Italic' }).click()
  await expect(editor.locator('em, i').first()).toBeVisible()

  // The field is still markdown underneath: closing and reopening renders the same marks.
  await closeDrawer(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const reopened = page.getByRole('textbox', { name: 'Description' })
  await expect(reopened.locator('b, strong').first()).toContainText('One page')
  await expect(reopened.locator('em, i').first()).toBeVisible()
})

test('title and description offer a clear Done control to finish editing', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  const title = panel.getByLabel('Title')
  await title.click()
  const titleDone = panel.getByRole('button', { name: 'Finish editing name' })
  await expect(titleDone).toBeVisible()
  await title.fill('Confirmed title')
  await titleDone.click()
  await expect(titleDone).toHaveCount(0)
  await expect(title).not.toBeFocused()
  await expect(page.locator('[data-card-id="st-signup-rebuild"]')).toContainText('Confirmed title')

  // Enter is the same finish gesture for the single-line title.
  await title.click()
  await title.fill('Confirmed title again')
  await title.press('Enter')
  await expect(panel.getByRole('button', { name: 'Finish editing name' })).toHaveCount(0)
  await expect(title).not.toBeFocused()

  const editor = panel.getByRole('textbox', { name: 'Description' })
  await editor.click()
  const descriptionDone = panel.getByRole('button', { name: 'Finish editing text' })
  await expect(descriptionDone).toBeVisible()
  await page.keyboard.type(' Confirmed description')
  await descriptionDone.click()
  await expect(descriptionDone).toHaveCount(0)
  await expect(editor).not.toBeFocused()

  // Ctrl/Cmd+Enter finishes the rich editor too, without inserting a new line.
  await editor.click()
  await page.keyboard.press('Control+Enter')
  await expect(panel.getByRole('button', { name: 'Finish editing text' })).toHaveCount(0)
  await expect(editor).not.toBeFocused()
  await panel.getByRole('button', { name: 'Close' }).click()
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  await expect(page.getByRole('textbox', { name: 'Description' })).toContainText('Confirmed description')
})

test('the description placeholder leaves when the editor is active', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-pricing-cache"]').click()
  const editor = page.getByRole('textbox', { name: 'Description' })
  const placeholder = page.locator('[data-description-placeholder]')

  await expect(placeholder).toBeVisible()
  await editor.click()
  await expect(placeholder).toHaveCount(0)

  // Opening an empty heading is formatting, not words; the prompt stays out of the way while the
  // person is writing.
  await page.keyboard.type('# ')
  await expect(placeholder).toHaveCount(0)
})

test('markdown shortcuts format the description as it is typed', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const editor = page.getByRole('textbox', { name: 'Description' })
  await editor.click()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')

  // "# " turns the line into a heading; "- " starts a bulleted list.
  await page.keyboard.type('# Plan')
  await expect(editor.locator('h1')).toHaveText('Plan')
  await page.keyboard.press('Enter')
  await page.keyboard.type('- One')
  await expect(editor.locator('ul li').first()).toContainText('One')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Two')
  await expect(editor.locator('ul li')).toHaveCount(2)

  // The shortcuts wrote markdown: reopening renders the same heading and list.
  await closeDrawer(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const reopened = page.getByRole('textbox', { name: 'Description' })
  await expect(reopened.locator('h1')).toHaveText('Plan')
  await expect(reopened.locator('ul li')).toHaveCount(2)
})

test('typed markdown marks format in place', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const editor = page.getByRole('textbox', { name: 'Description' })
  await editor.click()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')

  await page.keyboard.type('**Bold** and *italic* and `code`')
  await expect(editor.locator('strong')).toHaveText('Bold')
  await expect(editor.locator('em')).toHaveText('italic')
  await expect(editor.locator('code')).toHaveText('code')
})

test('inline code in the description stays code', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const editor = page.getByRole('textbox', { name: 'Description' })

  await editor.click()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('Run the tests')
  await page.keyboard.press('Control+A')
  await page.getByRole('button', { name: 'Inline code' }).click()
  await expect(editor.locator('code')).toHaveText('Run the tests')

  await closeDrawer(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  await expect(page.getByRole('textbox', { name: 'Description' }).locator('code')).toHaveText('Run the tests')
})

test('the description toolbar adds a link, a list and a heading', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const editor = page.getByRole('textbox', { name: 'Description' })

  // A link wraps the selection; a bare address becomes an https link.
  await editor.click()
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('Docs')
  await page.keyboard.press('Control+A')
  await page.getByRole('button', { name: 'Link', exact: true }).click()
  await page.getByRole('textbox', { name: 'Link address' }).fill('example.com/docs')
  await page.keyboard.press('Enter')
  await expect(editor.locator('a')).toHaveAttribute('href', 'https://example.com/docs')
  await expect(editor.locator('a')).toHaveText('Docs')

  // Lists and a heading are blocks on the same surface.
  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('One')
  await page.keyboard.press('Enter')
  await page.keyboard.type('Two')
  await page.keyboard.press('Control+A')
  await page.getByRole('button', { name: 'Bulleted list' }).click()
  await expect(editor.locator('ul li')).toHaveCount(2)

  await page.keyboard.press('Control+A')
  await page.keyboard.press('Backspace')
  await page.keyboard.type('Plan')
  await page.keyboard.press('Control+A')
  await page.getByRole('button', { name: 'Heading' }).click()
  await expect(editor.locator('h2')).toHaveText('Plan')
})

test('chips and controls do not select their text, while fields stay copyable', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-enterprise-sso"]').click()
  const panel = page.locator('[data-item-panel]')
  await openOverviewDetails(panel)
  const priority = panel.locator('label', { hasText: 'Priority' }).getByRole('button').first()
  const tag = panel.getByText('security', { exact: true }).first()
  const title = panel.getByLabel('Title')
  const userSelect = (locator: typeof priority) =>
    locator.evaluate((el) => getComputedStyle(el).userSelect)
  expect(await userSelect(priority), 'priority control').toBe('none')
  expect(await userSelect(tag), 'tag pill').toBe('none')
  expect(await userSelect(title), 'fields remain copyable').toBe('text')

  await page.goto('/app?board=b-atlas&item=init-signup-redesign')
  const second = page.locator('[data-item-panel]')
  const warning = second.locator('[data-card-warnings] [data-initiative-warning-label]').first()
  const due = second.locator('[data-due="overdue"]').first()
  expect(await userSelect(warning), 'warning chip').toBe('none')
  expect(await userSelect(due), 'due chip').toBe('none')
  await warning.click()
  expect(await page.evaluate(() => window.getSelection()?.toString() ?? '')).toBe('')
})

test('a tag added in the drawer is on the card', async ({ page }) => {
  await openBoard(page)
  const id = await openFirstCommittedCard(page)
  await openOverviewDetails(page)

  const tags = page.getByLabel('Add a tag')
  await tags.fill('security')
  await tags.press('Enter')
  await closeDrawer(page)

  await expect(card(page, id)).toContainText('security')
})

test('a tag or person chip is removed only by its remove control', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-enterprise-sso"]').click()
  const panel = page.locator('[data-item-panel]')
  await openOverviewDetails(panel)
  const tags = panel.locator('[data-field="Tags"]')
  const security = tags.locator('[data-item-tag]', { hasText: 'security' })
  const customer = tags.locator('[data-item-tag]', { hasText: 'customer-facing' })
  await expect(security).toBeVisible()
  await expect(customer).toBeVisible()
  await expect(customer.locator('[data-type-icon], [data-type-icon-slot]')).toHaveCount(0)

  // Pressing a chip's words is not its remove control — even though a field wrapper used to
  // forward that press to the first remove button, clearing the wrong tag.
  const pressChipBody = async (chip: typeof security) => {
    const box = (await chip.boundingBox())!
    await chip.click({ position: { x: Math.min(12, box.width / 4), y: box.height / 2 } })
  }
  await pressChipBody(customer)
  await expect(security).toBeVisible()
  await expect(customer).toBeVisible()
  await pressChipBody(security)
  await expect(security).toBeVisible()
  await expect(customer).toBeVisible()

  // Its own X still removes the tag.
  await panel.getByRole('button', { name: 'Remove security' }).click()
  await expect(security).toHaveCount(0)
  await expect(customer).toBeVisible()

  // The People field behaves the same way.
  const people = panel.locator('[data-field="People"]')
  const jonah = people.locator('[data-dense] > span[title="Jonah Tran"]')
  await expect(jonah).toBeVisible()
  await pressChipBody(jonah)
  await expect(jonah).toBeVisible()
  await panel.getByRole('button', { name: 'Remove Jonah Tran' }).click()
  await expect(jonah).toHaveCount(0)

  await closeDrawer(page)
  await expect(card(page, 'st-enterprise-sso')).not.toContainText('security')
})

test('a field is as wide as what it holds, and its chips stay inside it', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-payment-retries"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel.getByLabel('Title')).toBeVisible()
  await openOverviewDetails(panel)

  // Priority and Type share one row under Status and Column, each half the field grid rather
  // than one spanning the whole drawer.
  const priority = panel.locator('label', { hasText: 'Priority' }).getByRole('button').first()
  const type = panel.getByRole('button', { name: /^Type:/ })
  const priorityBox = (await priority.boundingBox())!
  const typeBox = (await type.boundingBox())!
  expect(typeBox.width).toBeLessThan(240)
  expect(Math.abs(priorityBox.y - typeBox.y), 'Priority and Type sit on one row').toBeLessThanOrEqual(1)
  expect(priorityBox.x + priorityBox.width, 'Priority ends before Type starts').toBeLessThanOrEqual(typeBox.x)
  const gridBox = (await panel.locator('[data-overview-properties]').boundingBox())!
  expect(priorityBox.x).toBeGreaterThanOrEqual(gridBox.x)
  expect(typeBox.x + typeBox.width).toBeLessThanOrEqual(gridBox.x + gridBox.width)

  // A day is a day: the due control is a narrow field, so its picker does not open at one edge of
  // the panel while the calendar button sits at the other.
  const due = panel.getByLabel('Due date', { exact: true })
  const dueBox = (await due.boundingBox())!
  expect(dueBox.width).toBeLessThan(240)

  // People and tags are fields: the chips live inside the well, and adding several wraps them
  // within it instead of shrinking the way to add another.
  const people = panel.locator('[data-field="People"]').locator('div').first()
  const picker = panel.getByRole('combobox', { name: 'Add a person' })
  for (let i = 0; i < 4; i++) {
    await picker.click()
    const options = panel.getByRole('listbox').getByRole('option')
    if (!(await options.count())) break
    const chipsBefore = await people.locator('span[title]').count()
    await options.first().click()
    // A multi-select stays open; the chip appearing is the proof the choice landed.
    await expect(people.locator('span[title]')).toHaveCount(chipsBefore + 1)
  }
  await page.keyboard.press('Escape')
  const well = (await people.boundingBox())!
  const chips = panel.locator('[data-field="People"] span[title]')
  expect(await chips.count()).toBeGreaterThan(1)
  for (const chip of await chips.all()) {
    const box = (await chip.boundingBox())!
    expect(box.y).toBeGreaterThanOrEqual(well.y - 1)
    expect(box.y + box.height).toBeLessThanOrEqual(well.y + well.height + 1)
  }
  // The picker keeps a workable width inside the field, whatever the chips do.
  expect((await picker.boundingBox())!.width).toBeGreaterThanOrEqual(100)
})

test('Target start and end share a row, and the Due row fills both columns', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="init-signup-redesign"]').click()
  const panel = page.locator('[data-item-panel]')
  await openOverviewDetails(panel)
  const fields = panel.locator('[data-overview-fields]')
  for (const label of ['Target start', 'Target end', 'Due']) {
    await expect(fields.getByText(label, { exact: true })).toBeVisible()
  }
  await expect(panel.getByText('Target dates', { exact: true })).toHaveCount(0)
  const explanation = fields.getByText('The day it is promised for, apart from the target window.')
  await expect(explanation).toBeVisible()

  const start = (await fields.getByLabel('Target start', { exact: true }).boundingBox())!
  const end = (await fields.getByLabel('Target end', { exact: true }).boundingBox())!
  const due = (await fields.getByLabel('Due date', { exact: true }).boundingBox())!
  const dueWell = (await fields.getByLabel('Due date', { exact: true }).locator('..').boundingBox())!
  const dueLabel = (await fields.getByText('Due', { exact: true }).boundingBox())!
  const hint = (await explanation.boundingBox())!
  const chip = (await fields.locator('[data-due="overdue"]').boundingBox())!
  const centre = (box: { x: number; width: number }) => box.x + box.width / 2
  const centreY = (box: { y: number; height: number }) => box.y + box.height / 2

  // The target window stays the familiar two-column row.
  expect(Math.abs(centreY(start) - centreY(end)), 'start and end share a row').toBeLessThanOrEqual(1)
  expect(start.x + start.width, 'start sits before end').toBeLessThanOrEqual(end.x)
  // The Due row fills the space below: its label and explanation occupy the left column while
  // its date sits in the right column beneath Target end, with the warning chip below.
  expect(due.y, 'Due is on the row below the target window').toBeGreaterThan(end.y + end.height)
  expect(Math.abs(centre(due) - centre(end)), 'Due aligns beneath Target end').toBeLessThan(
    Math.abs(centre(due) - centre(start)),
  )
  expect(dueLabel.x, 'the Due label fills the left column').toBeLessThan(due.x)
  expect(hint.x).toBeLessThan(dueWell.x)
  expect(chip.y).toBeGreaterThanOrEqual(due.y + due.height)
  expect(chip.x).toBeGreaterThanOrEqual(dueWell.x - 1)
  expect(chip.x + chip.width).toBeLessThanOrEqual(dueWell.x + dueWell.width + 1)
})

test('the drawer refuses a backwards target window and warns when a promise precedes it', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-enterprise-sso"]').click()
  const panel = page.locator('[data-item-panel]')
  await openOverviewDetails(panel)
  const start = panel.getByLabel('Target start', { exact: true })
  const end = panel.getByLabel('Target end', { exact: true })
  const due = panel.getByLabel('Due date', { exact: true })

  // Start from a clean, fixed plan.
  await end.fill('')
  await start.fill('')
  await start.fill('2030-01-01')
  await end.fill('2030-01-31')
  await expect(start).toHaveValue('2030-01-01')
  await expect(end).toHaveValue('2030-01-31')

  // A start after the end is refused before anything is stored, and the field returns to its value.
  await start.fill('2030-02-15')
  await expect(start).toHaveValue('2030-01-01')
  const dateError = panel.locator('[data-date-error]')
  await expect(dateError).toContainText('Target start can’t be after target end')

  // An end before the start is refused the same way.
  await end.fill('2029-12-01')
  await expect(end).toHaveValue('2030-01-31')
  await expect(dateError).toContainText('Target end can’t be before target start')

  // A valid change clears the error.
  await end.fill('2030-02-15')
  await expect(end).toHaveValue('2030-02-15')
  await expect(dateError).toHaveCount(0)

  // A promise before the plan warns beside the dates and in the warning summary, naming the start
  // when it precedes both dates.
  await due.fill('2029-12-15')
  const inlineWarning = panel.locator('[data-date-warning="dueBeforeTarget"]')
  await expect(inlineWarning).toBeVisible()
  await expect(inlineWarning).toContainText('Due before target')
  await expect(inlineWarning).toContainText('falls before its planned start')
  await expect(panel.locator('[data-card-warning="dueBeforeTarget"]')).toContainText('falls before its planned start')

  // Within the window it names the planned finish instead.
  await due.fill('2030-02-01')
  await expect(inlineWarning).toContainText('falls before its planned finish')

  // A promise on or after the planned finish is allowed and raises no warning.
  await due.fill('2030-02-15')
  await expect(panel.locator('[data-date-warning="dueBeforeTarget"]')).toHaveCount(0)
  await expect(panel.locator('[data-card-warning="dueBeforeTarget"]')).toHaveCount(0)
  await due.fill('2030-03-01')
  await expect(panel.locator('[data-date-warning="dueBeforeTarget"]')).toHaveCount(0)
})

test('card warning rows stack labels above reasons with dividers and wrap warnings of any length', async ({ page }) => {
  await openBoard(page)
  const longTitle =
    'A deliberately long dependency title that must wrap cleanly inside the warning reason column without pushing the box sideways'
  const changed = await page.evaluate((title) => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: {
        items?: Array<{ id: string; title: string; dueDate?: string; targetStartDate?: string; targetEndDate?: string }>
        links?: Array<{ id: string; from: string; to: string }>
      }
    }
    const item = parsed.state?.items?.find((entry) => entry.id === 'st-signup-rebuild')
    const blocker = parsed.state?.items?.find((entry) => entry.id === 'st-lakehouse-ingest')
    if (!item || !blocker || !parsed.state?.links) return false
    item.dueDate = '2020-01-02'
    item.targetStartDate = '2020-01-10'
    item.targetEndDate = '2020-01-20'
    blocker.title = title
    parsed.state.links.push({ id: 'lnk-long-warning', from: 'st-lakehouse-ingest', to: 'st-signup-rebuild' })
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  }, longTitle)
  expect(changed).toBe(true)

  await page.goto('/app?board=b-atlas&item=st-signup-rebuild')
  const panel = page.locator('[data-item-panel]')
  const warnings = panel.locator('[data-card-warnings]')
  const rows = warnings.locator('[data-card-warning]')
  await expect(rows.first()).toBeVisible()
  expect(await rows.count()).toBeGreaterThanOrEqual(3)

  const layout = await rows.evaluateAll((elements) =>
    elements.map((element, index) => {
      const chip = element.children[0].getBoundingClientRect()
      const reason = element.children[1].getBoundingClientRect()
      const row = element.getBoundingClientRect()
      const style = getComputedStyle(element)
      return {
        index,
        key: (element as HTMLElement).dataset.cardWarning ?? '',
        direction: style.flexDirection,
        borderTop: style.borderTopWidth,
        paddingTop: style.paddingTop,
        chipLeft: Math.round(chip.left),
        chipBottom: chip.bottom,
        reasonLeft: Math.round(reason.left),
        reasonTop: reason.top,
        reasonRight: Math.round(reason.right),
        reasonHeight: Math.round(reason.height),
        rowTop: row.top,
        rowLeft: Math.round(row.left),
        rowRight: Math.round(row.right),
        scroll: element.scrollWidth,
        client: element.clientWidth,
      }
    }),
  )
  expect(new Set(layout.map((row) => row.chipLeft)).size, 'labels share one left edge').toBe(1)
  expect(new Set(layout.map((row) => row.reasonLeft)).size, 'reasons share one left edge').toBe(1)
  for (const row of layout) {
    expect(row.direction, 'each warning stacks label above reason').toBe('column')
    expect(row.reasonLeft).toBe(row.chipLeft)
    expect(row.reasonTop, 'the reason sits below its pill').toBeGreaterThanOrEqual(row.chipBottom + 2)
    expect(row.reasonRight).toBeLessThanOrEqual(row.rowRight + 1)
    expect(row.scroll, 'a long warning never overflows the box').toBeLessThanOrEqual(row.client + 1)
    if (row.index === 0) {
      expect(row.borderTop).toBe('0px')
      expect(row.paddingTop).toBe('0px')
    } else {
      expect(row.borderTop, 'a subtle divider sits above each later warning').toBe('1px')
      expect(row.paddingTop, 'the divider has space below it').toBe('8px')
      expect(row.rowTop, 'rows stack downward').toBeGreaterThan(layout[row.index - 1].rowTop)
    }
  }
  const waiting = warnings.locator('[data-card-warning="waiting"]')
  await expect(waiting).toContainText(longTitle)
  const longLayout = layout.find((row) => row.key === 'waiting')!
  expect(longLayout.reasonHeight, 'the long reason wraps onto several lines').toBeGreaterThan(40)
  const reference = waiting.locator('[data-warning-reference="st-lakehouse-ingest"]')
  const referenceBox = (await reference.boundingBox())!
  expect(referenceBox.x + referenceBox.width, 'the named blocker wraps inside the warning box').toBeLessThanOrEqual(
    longLayout.reasonRight + 1,
  )
  expect(await warnings.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)

  // The parent-initiative box uses the same stacked rows: a child planned past its initiative's
  // target end raises the parent's "ending later" finding without an own-card warning of its own.
  await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const stored = JSON.parse(localStorage.getItem(key)!) as {
      state: { items: Array<{ id: string; targetEndDate?: string }> }
    }
    const item = stored.state.items.find((entry) => entry.id === 'st-invoice-numbering')!
    item.targetEndDate = '2027-06-01'
    localStorage.setItem(key, JSON.stringify(stored))
  })
  await page.goto('/app?board=b-atlas&item=st-invoice-numbering')
  const parentRows = page.locator('[data-item-panel] [data-parent-warning]')
  await expect(parentRows.first()).toBeVisible()
  const parentLayout = await parentRows.first().evaluate((element) => {
    const chip = element.children[0].getBoundingClientRect()
    const reason = element.children[1].getBoundingClientRect()
    return {
      direction: getComputedStyle(element).flexDirection,
      chipLeft: Math.round(chip.left),
      chipBottom: chip.bottom,
      reasonLeft: Math.round(reason.left),
      reasonTop: reason.top,
    }
  })
  expect(parentLayout.direction).toBe('column')
  expect(parentLayout.reasonLeft).toBe(parentLayout.chipLeft)
  expect(parentLayout.reasonTop).toBeGreaterThanOrEqual(parentLayout.chipBottom + 2)
})

test('the Column dropdown stays inside the window with a long column name', async ({ page }) => {
  await openBoard(page)
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: { lanes?: Array<{ boardId?: string; name?: string }> }
    }
    const lane = parsed.state?.lanes?.find((entry) => entry.boardId === 'b-atlas' && entry.name === 'In Progress')
    if (!lane) return false
    lane.name = 'A very long column name that forces the selector wider'
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()
  await page.locator('[data-card-id="st-enterprise-sso"]').click()
  const panel = page.locator('[data-item-panel]')
  await openOverviewDetails(panel)
  await panel.getByRole('button', { name: /^Column:/ }).click()
  const list = page.getByRole('listbox', { name: 'Column' })
  await expect(list).toBeVisible()
  const box = (await list.boundingBox())!
  const panelBox = (await panel.boundingBox())!
  const viewport = page.viewportSize()!
  expect(box.x).toBeGreaterThanOrEqual(panelBox.x)
  expect(box.x + box.width, 'the Column menu stays inside the window').toBeLessThanOrEqual(viewport.width)
})

test('a due date set in the drawer is on the card, and says how late it is', async ({ page }) => {
  await openBoard(page)
  const id = await openFirstCommittedCard(page)
  await openOverviewDetails(page)

  // A day that has passed: the drawer records the promise, and the card is where it is read.
  await page.getByLabel('Due date', { exact: true }).fill('2020-01-02')
  // The field relies on the date picker's Clear date control rather than an X beside the input.
  await expect(page.getByRole('button', { name: 'Clear the due date' })).toHaveCount(0)
  await closeDrawer(page)

  const chip = card(page, id).locator('[data-due="overdue"]')
  await expect(chip).toContainText('overdue')
  await expect(chip).toHaveAttribute('data-due-date', '2020-01-02')
})

test('a link set in the drawer is on the card, and opens in a new tab', async ({ page }) => {
  await openBoard(page)
  const id = await openFirstCommittedCard(page)
  await openOverviewDetails(page)
  // The target is never fetched by the app; the test does not fetch it either.
  await page.route('https://jira.example.com/**', (route) => route.abort())

  await page.getByLabel('External link label').fill('ATLAS-431')
  await page.getByLabel('External link URL').fill('https://jira.example.com/browse/ATLAS-431')
  await page.getByLabel('External link URL').blur()

  // An address a browser must not follow is refused where it is written, and the typed value stays
  // so a missing `https://` can be fixed in place.
  await page.getByLabel('External link URL').fill('javascript:alert(1)')
  await page.getByLabel('External link URL').blur()
  await expect(page.getByText('That is not a web address')).toBeVisible()
  await page.getByLabel('External link URL').fill('https://jira.example.com/browse/ATLAS-431')
  await page.getByLabel('External link URL').blur()
  await expect(page.getByText('That is not a web address')).toHaveCount(0)

  await closeDrawer(page)
  const chip = card(page, id).getByRole('link', { name: /ATLAS-431/ })
  await expect(chip).toHaveAttribute('href', 'https://jira.example.com/browse/ATLAS-431')
  await expect(chip).toHaveAttribute('target', '_blank')

  // The chip is a way out, not a way in: it opens the target and leaves the card closed.
  const [popup] = await Promise.all([page.waitForEvent('popup'), chip.click()])
  await popup.close()
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
})

test('the External link field is a control group, not a forwarding label', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-enterprise-sso"]').click()
  const panel = page.locator('[data-item-panel]')
  await openOverviewDetails(panel)
  const field = panel.locator('[data-field="External link"]')
  await expect(field).toHaveJSProperty('tagName', 'DIV')
  await expect(panel.locator('label', { hasText: 'External link' })).toHaveCount(0)

  const labelInput = field.getByLabel('External link label')
  await labelInput.fill('ATLAS-431')
  await field.getByLabel('External link URL').fill('https://jira.example.com/browse/ATLAS-431')
  await field.getByLabel('External link URL').blur()
  const clear = field.getByRole('button', { name: 'Remove the external link' })
  await expect(clear).toBeVisible()

  // Pressing the caption is not forwarded to the first input, and the clear control stays its own.
  await field.getByText('External link', { exact: true }).click()
  await expect(labelInput).not.toBeFocused()
  await clear.click()
  await expect(clear).toHaveCount(0)
  await expect(labelInput).toHaveValue('')
})

test('the type and priority menus colour their options and keep None bare', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  await openOverviewDetails(panel)
  const type = panel.getByRole('button', { name: /^Type:/ })

  // A type with an icon wears the icon in its own colour, not a dot beside it.
  await expect(type.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(14, 165, 233)')
  await expect(type.locator('[data-type-swatch]')).toHaveCount(0)
  await type.click()

  const menu = panel.getByRole('listbox', { name: 'Type' })
  await expect(menu).toBeVisible()
  const story = menu.getByRole('option', { name: 'User Story' })
  await expect(story.locator('[data-type-icon]')).toHaveCSS('color', 'rgb(14, 165, 233)')
  await expect(story.locator('[data-type-swatch]')).toHaveCount(0)
  // None is the absence of a type, so its option is bare and draws no mark.
  const none = menu.getByRole('option', { name: 'None' })
  await expect(none.locator('[data-type-swatch], [data-type-icon], [data-type-none], svg')).toHaveCount(0)
  await expect(none).toHaveText('None')
  const storyLabel = (await story.locator('span.flex-1').boundingBox())!
  const noneLabel = (await none.locator('span.flex-1').boundingBox())!
  expect(Math.abs(storyLabel.x - noneLabel.x), 'None text aligns with the other type options').toBeLessThanOrEqual(1)

  // Choosing it leaves the control bare too, with no dash beside None.
  await none.click()
  await expect(type).toHaveAttribute('data-type-id', 't-none')
  await expect(type.locator('[data-type-none], [data-type-icon], [data-type-swatch]')).toHaveCount(0)
  await expect(type).toContainText('None')

  // The collapsed Details summary also carries the editable type, with None left bare.
  await panel.locator('[data-overview-summary]').click()
  const summaryType = panel.locator('[data-overview-summary-type="t-none"]')
  await expect(summaryType).toContainText('Type')
  await expect(summaryType).toContainText('None')
  await expect(summaryType.locator('[data-type-none], [data-type-icon], [data-type-swatch]')).toHaveCount(0)
  await panel.locator('[data-overview-summary]').click()

  // Priority does the same: coloured marks for each level, and None with no icon.
  const priority = panel.locator('label', { hasText: 'Priority' }).getByRole('button').first()
  await priority.click()
  const priorityMenu = panel.locator('[data-priority-menu]')
  await expect(priorityMenu).toBeVisible()
  const priorityNone = priorityMenu.getByRole('button', { name: 'None', exact: true })
  await expect(priorityNone.locator('svg')).toHaveCount(0)
  await expect(priorityNone).toHaveText('None')
  const high = priorityMenu.getByRole('button', { name: 'High', exact: true })
  const priorityNoneLabel = (await priorityNone.locator('span.flex-1').boundingBox())!
  const highLabel = (await high.locator('span.flex-1').boundingBox())!
  expect(Math.abs(priorityNoneLabel.x - highLabel.x), 'None text aligns with the other priority options').toBeLessThanOrEqual(1)

  // Opening Type dismisses the Priority menu first: only one dropdown is ever active.
  await type.click()
  await expect(priorityMenu).toHaveCount(0)
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
})

test('a person added in the drawer is on the card', async ({ page }) => {
  await openBoard(page)
  const id = await openFirstCommittedCard(page)
  await openOverviewDetails(page)

  const people = page.getByPlaceholder('Add a person…')
  await people.fill('Maya Blake')
  await people.press('Enter')
  await closeDrawer(page)

  // The card wears initials rather than names, because a card is small.
  await expect(card(page, id)).toContainText('MB')
})

test('only an existing person can be added, and the list can be clicked', async ({ page }) => {
  await openBoard(page)
  const id = await openFirstCommittedCard(page)
  await openOverviewDetails(page)

  const people = page.getByPlaceholder('Add a person…')
  // Typing a name nobody has is a search, not a create: Enter adds nothing.
  await people.fill('Zoe Zimmer')
  await people.press('Enter')
  await expect(page.getByText(/No one in this workspace matches/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Remove Zoe Zimmer' })).toHaveCount(0)

  // The list shows the person's initials, and a click on the row adds them — no keyboard step.
  await people.fill('Maya')
  const option = page.getByRole('option', { name: /Maya Blake/ })
  await expect(option).toContainText('MB')
  await option.click()
  await closeDrawer(page)

  await expect(card(page, id)).toContainText('MB')
})

test('a pip on an initiative opens the child and brings it into view', async ({ page }) => {
  // The board is taller than this viewport, so the child card starts out of sight below it.
  await page.setViewportSize({ width: 1200, height: 700 })
  await openBoard(page)

  const initiative = page.locator('[data-card-initiative]').filter({ hasText: 'Signup redesign' }).first()
  await initiative.getByRole('button', { name: 'Rebuild the signup form — In Progress' }).click()

  await expect(page.locator('[data-item-panel]')).toHaveAttribute('aria-label', 'Card details: Rebuild the signup form')

  // The pip is a way in to a card in the other workflow: the drawer opens, and the board
  // moves to the card rather than leaving the reader to find it.
  const child = page.locator('[data-workflow="cards"] [data-card-id]').filter({ hasText: 'Rebuild the signup form' }).first()
  await expect.poll(async () => {
    const box = await child.boundingBox()
    const height = page.viewportSize()?.height ?? 0
    return Boolean(box && box.y >= 0 && box.y + box.height <= height)
  }).toBe(true)
})

test('Overview puts the Parent field below Priority, with the parent named in a picker', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  await openOverviewDetails(panel)

  await expect(panel.getByTitle('Parent and relationships')).toHaveCount(0)
  const priority = (await panel.locator('[data-field="Priority"]').boundingBox())!
  const parent = (await panel.locator('[data-field="Parent"]').boundingBox())!
  expect(parent.y, 'the Parent field sits below Priority').toBeGreaterThan(priority.y)
  const picker = panel.locator('[data-parent-picker]')
  await expect(picker).toHaveAccessibleName(/^Parent: Signup redesign/)
  await expect(picker).toContainText('Signup redesign')
  await expect(picker).toContainText('Initiative')

  await picker.click()
  const list = page.getByRole('listbox', { name: 'Choose a parent' })
  await expect(list).toBeVisible()
  // A card cannot serve an objective, so objective choices are not shown at all.
  await expect(list.getByRole('group', { name: 'Objectives' })).toHaveCount(0)
  await expect(list.locator('[data-parent-option^="objective:"]')).toHaveCount(0)
  await expect(list.getByRole('group', { name: 'Initiatives' })).toBeVisible()
  await expect(list.locator('[data-parent-option="initiative:init-trial"]')).toContainText(
    'Initiative · Team Atlas',
  )
})

test('the drawer More menu pops up without moving the drawer', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-enterprise-sso"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  const more = panel.getByRole('button', { name: 'More', exact: true })
  const title = panel.getByLabel('Title')
  const before = (await title.boundingBox())!
  const trigger = (await more.boundingBox())!
  await more.click()

  const menu = panel.getByRole('menu', { name: 'Card actions' })
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('menuitem')).toHaveCount(3)
  for (const name of ['Duplicate', 'Cancel', 'Delete']) {
    await expect(menu.getByRole('menuitem', { name, exact: true })).toBeVisible()
  }
  // A popover, not a new block in the drawer: nothing beneath it moves.
  const after = (await title.boundingBox())!
  expect(Math.abs(after.y - before.y), 'the drawer content does not move').toBeLessThanOrEqual(1)
  const box = (await menu.boundingBox())!
  expect(box.y, 'the menu hangs below its trigger').toBeGreaterThanOrEqual(trigger.y + trigger.height)
  expect(box.x + box.width).toBeLessThanOrEqual(1600)
  expect(Math.abs(box.x + box.width - (trigger.x + trigger.width)), 'the menu is anchored to the trigger right edge').toBeLessThanOrEqual(2)

  // Escape closes the pop-up and gives the caret to its trigger, leaving the drawer open.
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(panel).toBeVisible()
  await expect(more).toBeFocused()

  // Clicking away closes it too.
  await more.click()
  await expect(menu).toBeVisible()
  await title.click()
  await expect(menu).toHaveCount(0)
})

test('a parent chosen in Overview is the card’s lineage', async ({ page }) => {
  await openBoard(page)
  const id = await openFirstCommittedCard(page)
  await openOverviewDetails(page)

  const picker = page.locator('[data-parent-picker]')
  await picker.click()
  const list = page.getByRole('listbox', { name: 'Choose a parent' })
  await list.locator('[data-parent-option="initiative:init-trial"]').click()
  await expect(picker).toHaveAccessibleName(/^Parent: Trial experience/)
  await closeDrawer(page)

  await expect(card(page, id)).toContainText('Trial experience')
})

test('the dependency picker leaves filed-away work out', async ({ page }) => {
  await openBoard(page)

  // Archive a Done card on this board first.
  await page.locator('[data-card-id="st-signup-screens"]').click()
  const panel = page.locator('[data-item-panel]')
  await panel.getByRole('button', { name: 'More', exact: true }).click()
  await panel.getByRole('menuitem', { name: 'Archive', exact: true }).click()
  await page.keyboard.press('Escape')

  // An active card's picker does not offer it, even by its own title.
  await page.locator('[data-card-id="st-payment-retries"]').click()
  const other = page.locator('[data-item-panel]')
  await other.getByRole('button', { name: 'Relationships', exact: true }).click()
  await other.getByRole('button', { name: 'Add a dependency' }).click()
  const picker = page.locator('[data-item-picker]')
  await picker.getByLabel('Search items').fill('signup')
  await expect(picker.getByRole('option', { name: /Design the signup screens/ })).toHaveCount(0)
})

test('the dependency picker offers only links across the hierarchy', async ({ page }) => {
  await openBoard(page)
  // A card inside Billing migration: its own initiative is its parent, so it is not a place the
  // card can wait on, and neither is the card itself.
  await page.locator('[data-card-id="st-payment-retries"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Payment retries on soft decline')
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()

  await panel.getByRole('button', { name: 'Add a dependency' }).click()
  const picker = page.locator('[data-item-picker]')
  await expect(picker).toBeVisible()
  const search = picker.getByLabel('Search items')
  await expect(search).toBeFocused()

  // Escape closes the picker, not the drawer underneath it.
  await search.press('Escape')
  await expect(picker).toHaveCount(0)
  await expect(panel).toBeVisible()

  await panel.getByRole('button', { name: 'Add a dependency' }).click()
  await expect(picker).toBeVisible()

  // The list is a search, not a column of bare titles: a card is found by its title or its board.
  await search.fill('invoice')
  const option = picker.getByRole('option', { name: /Migrate invoice numbering/ })
  await expect(option).toBeVisible()
  await expect(option).toContainText('Team Atlas')

  // The parent, and the card itself, are not offered at all.
  await search.fill('')
  await expect(picker.getByRole('option', { name: /Billing migration/ })).toHaveCount(0)
  await expect(picker.getByRole('option', { name: /Payment retries on soft decline/ })).toHaveCount(0)

  await search.fill('invoice')
  await option.click()
  await expect(picker).toHaveCount(0)
  await expect(panel.getByText('Migrate invoice numbering')).toBeVisible()
})

test('a card opened from a link is brought into view on the board', async ({ page }) => {
  // A short viewport: the Support band (where this card lives) starts below the fold.
  await page.setViewportSize({ width: 1200, height: 620 })
  await page.goto('/app?board=b-atlas&item=st-reproduce-report')

  const panel = page.locator('[data-item-panel]')
  await expect(panel).toHaveAttribute('aria-label', 'Card details: Reproduce the customer report')

  // The drawer is open, and the board has moved to the card rather than leaving the reader to
  // hunt for it in a band they cannot see.
  const card = page.locator('[data-workflow="cards"] [data-card-id="st-reproduce-report"]').first()
  await expect(card).toHaveCount(1)
  await expect.poll(async () => {
    const board = await page.locator('[data-board-scroll]').boundingBox()
    const box = await card.boundingBox()
    if (!board || !box) return false
    return (
      box.y >= board.y + 8 &&
      box.y + box.height <= board.y + board.height - 8 &&
      box.x >= board.x + 8 &&
      box.x + box.width <= board.x + board.width - 8
    )
  }, { timeout: 5000 }).toBe(true)
})

test('Set parent from the card menu links on a click, and does not open the drawer', async ({ page }) => {
  await openBoard(page)

  // A card whose parent is one initiative, being re-parented to another.
  await page.locator('[data-card-id="st-signup-rebuild"]').click({ button: 'right' })
  await page.locator('[data-card-menu][role="menu"]').first().getByText('Set parent…').click()
  await expect(page.locator('[data-parent-pick]')).toBeVisible()
  // The card waiting for the parent is the root: it keeps its ring while the cards that are not
  // an initiative recede.
  await expect(page.locator('[data-card-id="st-signup-rebuild"]')).toHaveAttribute('data-pick-root', '')
  await expect(page.locator('[data-card-id="st-signup-rebuild"]')).not.toHaveClass(/opacity-40/)
  // A boundary card is never a parent on this board: it is external work, and it recedes too.
  await expect(page.locator('[data-boundary-card="init-identity"]')).toHaveClass(/opacity-40/)
  // The card's current parent is not a choice either — naming it again changes nothing.
  await expect(page.locator('[data-card-id="init-signup-redesign"]')).toHaveClass(/opacity-40/)
  await page.locator('[data-card-id="init-signup-redesign"]').click()
  await expect(page.locator('[data-parent-pick]')).toBeVisible()

  // A dimmed card is not a parent, and pressing it changes nothing: the pick stays open.
  await page.locator('[data-card-id="st-invoice-numbering"]').click()
  await expect(page.locator('[data-parent-pick]')).toBeVisible()
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)

  await page.locator('[data-card-id="init-billing"]').click()

  // The click is the answer, not a request to read the initiative: no drawer, and the pick is over.
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await expect(page.locator('[data-parent-pick]')).toHaveCount(0)
  // …and the card now rolls up to it.
  await expect(page.locator('[data-card-id="st-signup-rebuild"]')).toContainText('Billing migration')
  await expect(page.locator('[data-card-id="st-signup-rebuild"]')).not.toHaveAttribute('data-pick-root')
})

test('a parent pick blocks the card menu until the mode ends', async ({ page }) => {
  await openBoard(page)
  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await card.click({ button: 'right' })
  await menu.getByText('Set parent…').click()
  await expect(page.locator('[data-parent-pick]')).toBeVisible()

  // A right-click on a lit candidate opens nothing and leaves the pick waiting.
  const target = page.locator('[data-card-id="init-billing"]')
  await target.click({ button: 'right' })
  await expect(page.locator('[data-card-menu]')).toHaveCount(0)
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await expect(page.locator('[data-parent-pick]')).toBeVisible()

  // Finishing the pick releases the menu again.
  await target.click()
  await expect(page.locator('[data-parent-pick]')).toHaveCount(0)
  await card.click({ button: 'right' })
  await expect(page.locator('[data-card-menu][role="menu"]')).toHaveCount(1)
})

test('a child pick blocks the card menu until Escape ends it', async ({ page }) => {
  await openBoard(page)
  const initiative = page.locator('[data-workflow="initiatives"] [data-card-id="init-billing"]')
  const menu = page.locator('[data-card-menu][role="menu"]').first()
  await initiative.first().click({ button: 'right' })
  await menu.getByText('Connect a card…').click()
  await expect(page.locator('[data-child-pick]')).toBeVisible()

  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  await card.click({ button: 'right' })
  await expect(page.locator('[data-card-menu]')).toHaveCount(0)
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await expect(page.locator('[data-child-pick]')).toBeVisible()

  await page.keyboard.press('Escape')
  await expect(page.locator('[data-child-pick]')).toHaveCount(0)
  await card.click({ button: 'right' })
  await expect(page.locator('[data-card-menu][role="menu"]')).toHaveCount(1)
})

test('Connect a card dims the cards the initiative already holds, and links on a click', async ({ page }) => {
  await openBoard(page)

  // The same edge, named from the initiative. Billing already holds five cards on this board.
  await page.locator('[data-card-id="init-billing"]').first().click({ button: 'right' })
  await page.locator('[data-card-menu][role="menu"]').first().getByText('Connect a card…').click()
  await expect(page.locator('[data-child-pick]')).toBeVisible()
  // The initiative the edge is being formed for keeps a ring, while the cards not in the pick
  // recede around it.
  await expect(page.locator('[data-card-id="init-billing"]')).toHaveAttribute('data-pick-root', '')
  await expect(page.locator('[data-card-id="init-billing"]')).not.toHaveClass(/opacity-40/)

  // What is already connected is not a choice again: it recedes, while the cards still to connect
  // stay lit, so the eye lands on the ones that would change something.
  await expect(page.locator('[data-card-id="st-coupon-retire"]')).toHaveClass(/opacity-40/)
  await expect(page.locator('[data-card-id="st-payment-retries"]')).toHaveClass(/opacity-40/)
  await expect(page.locator('[data-card-id="st-signup-rebuild"]')).not.toHaveClass(/opacity-40/)
  await expect(page.locator('[data-card-id="st-enterprise-sso"]')).not.toHaveClass(/opacity-40/)
  // The boundary band is read at the edge of this board, so its cards live on another board and
  // are not candidates for this initiative: they recede with the rest of what is not a choice.
  await expect(page.locator('[data-boundary-card="init-identity"]')).toHaveClass(/opacity-40/)

  // A press on a dimmed card does nothing: no link, no drawer, and the pick stays open.
  await page.locator('[data-card-id="st-invoice-numbering"]').click()
  await expect(page.locator('[data-child-pick]')).toBeVisible()
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  // A dimmed boundary card does nothing either: it does not become the "linked" reading, so no
  // string is drawn, and the pick is still waiting for a card.
  await page.locator('[data-boundary-card="init-identity"]').click()
  await expect(page.locator('[data-child-pick]')).toBeVisible()
  await expect(page.locator('[data-boundary-card="init-identity"]')).not.toContainText('linked')
  await expect(page.locator('[data-connection-link]')).toHaveCount(0)

  // The click is the answer: the card joins the initiative and the pick ends, and the board
  // returns to its normal reading.
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  await expect(page.locator('[data-child-pick]')).toHaveCount(0)
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
  await expect(page.locator('[data-card-id="st-signup-rebuild"]')).toContainText('Billing migration')
  await expect(page.locator('[data-card-id="st-coupon-retire"]')).not.toHaveClass(/opacity-40/)
  await expect(page.locator('[data-boundary-card="init-identity"]')).not.toHaveClass(/opacity-40/)
  await expect(page.locator('[data-card-id="init-billing"]')).not.toHaveAttribute('data-pick-root')
})

test('New child card makes a card under the initiative, with the parent already set', async ({ page }) => {
  await openBoard(page)

  await page.locator('[data-card-id="init-billing"]').first().click({ button: 'right' })
  await page.locator('[data-card-menu][role="menu"]').first().getByText('New child card').click()

  // The card exists before anybody has named it, opens for naming, and already reads its parent.
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  await expect(panel.getByLabel('Title')).toHaveValue('New card')
  await openOverviewDetails(panel)
  await expect(panel.locator('[data-parent-picker]')).toHaveAccessibleName(/^Parent: Billing migration/)

  // Name it and close: on the board it sits in the drop cell, saying what it rolls up to.
  await panel.getByLabel('Title').fill('Child from the menu')
  await page.keyboard.press('Escape')
  const child = page.locator('[data-workflow="cards"] [data-card-id]').filter({ hasText: 'Child from the menu' })
  await expect(child).toBeVisible()
  await expect(child).toContainText('Billing migration')
})

test('an initiative given a parent stays on the board, and its parent is not a choice again', async ({ page }) => {
  await openBoard(page)
  const trial = page.locator('[data-workflow="initiatives"] [data-card-id="init-trial"]')
  const signup = page.locator('[data-workflow="initiatives"] [data-card-id="init-signup-redesign"]')

  await trial.first().click({ button: 'right' })
  await page.locator('[data-card-menu][role="menu"]').first().getByText('Set parent…').click()
  await signup.first().click()

  // A parent is a hierarchy edit, not a way off the board: the initiative keeps its card and the
  // cell it was arranged in, and reads what it rolls up to.
  await expect(trial).toHaveCount(1)
  await expect(trial).toContainText('Signup redesign')

  // Setting the same parent again is not a choice: it recedes, and a press on it does nothing.
  await trial.first().click({ button: 'right' })
  await page.locator('[data-card-menu][role="menu"]').first().getByText('Set parent…').click()
  await expect(signup).toHaveClass(/opacity-40/)
  await signup.first().click()
  await expect(page.locator('[data-parent-pick]')).toBeVisible()
  await expect(page.locator('[data-item-panel]')).toHaveCount(0)
})

test('a blocker is stated once in the drawer, with its reason, and left out of the warnings count', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-enterprise-sso"]').click()
  const panel = page.locator('[data-item-panel]')
  const callout = panel.locator('[data-blocked-callout]')
  const warnings = panel.locator('[data-card-warnings]')

  await expect(callout).toBeVisible()
  await expect(callout).toContainText('Blocked')
  await expect(callout.locator('[data-blocked-reason]')).toHaveText('Waiting on the identity contract')
  await expect(callout.getByRole('button', { name: 'Unblock' })).toBeVisible()
  // The state is under the title, not repeated above it or as a warning row.
  const titleBox = (await panel.getByLabel('Title').boundingBox())!
  const calloutBox = (await callout.boundingBox())!
  expect(calloutBox.y).toBeGreaterThan(titleBox.y)
  await expect(panel.locator('[data-blocked-callout]')).toHaveCount(1)
  await expect(panel.locator('[data-card-warning="blocked"]')).toHaveCount(0)
  await expect(warnings).toContainText('1 warning')
  await expect(warnings).toContainText('Waiting on')
  await expect(warnings).not.toContainText('Blocked')

  // The callout stays in the header on every tab.
  await panel.getByRole('button', { name: 'Comments', exact: true }).click()
  await expect(callout).toBeVisible()
  await panel.getByRole('button', { name: 'Overview', exact: true }).click()

  // Unblocking collapses it and brings Mark blocked back; the blocker leaves the warning count.
  await callout.getByRole('button', { name: 'Unblock' }).click()
  await expect(callout).toHaveCount(0)
  await expect(panel.getByRole('button', { name: 'Mark blocked' })).toBeVisible()
  await expect(warnings).toContainText('1 warning')
  await expect(warnings).toContainText('Waiting on')

  // Marking it again shows a single callout with the new reason.
  await panel.getByRole('button', { name: 'Mark blocked' }).click()
  const reason = panel.getByPlaceholder('Why is it blocked? (optional)')
  await reason.fill('Waiting for legal')
  await reason.press('Enter')
  await Promise.all([
    expect(callout).toHaveClass(/motion-callout/),
    expect(page.locator('[data-card-id="st-enterprise-sso"]')).toHaveClass(/motion-blocked-wash/),
  ])
  await expect(callout).toContainText('Blocked')
  await expect(callout.locator('[data-blocked-reason]')).toHaveText('Waiting for legal')
  await expect(panel.getByRole('button', { name: 'Mark blocked' })).toHaveCount(0)
  await expect(warnings).toContainText('1 warning')

  // Without a reason the Blocked label sits on the same middle line as the icon and Unblock.
  await callout.getByRole('button', { name: 'Unblock' }).click()
  await panel.getByRole('button', { name: 'Mark blocked' }).click()
  await panel.getByPlaceholder('Why is it blocked? (optional)').press('Enter')
  const noReason = panel.locator('[data-blocked-callout]')
  await expect(noReason.locator('[data-blocked-reason]')).toHaveCount(0)
  await expect(noReason).toHaveCSS('transform', 'none')

  const label = await noReason.getByText('Blocked', { exact: true }).boundingBox()
  const icon = await noReason.locator('svg').first().boundingBox()
  const unblock = await noReason.getByRole('button', { name: 'Unblock' }).boundingBox()
  const centre = (box: NonNullable<typeof label>) => box.y + box.height / 2
  expect(Math.abs(centre(label!) - centre(icon!)), 'Blocked aligns with its icon').toBeLessThanOrEqual(1)
  expect(Math.abs(centre(label!) - centre(unblock!)), 'Blocked aligns with Unblock').toBeLessThanOrEqual(1)
})

test('the drawer warns when a card’s promise falls before its planned finish', async ({ page }) => {
  await openBoard(page)

  // Signup validation is due a day before its target end: the plan finishes after the promise.
  await page.locator('[data-card-id="st-signup-validation"]').click()
  const warning = page.locator('[data-card-warning="dueBeforeTarget"]')
  await expect(warning).toBeVisible()
  await expect(warning).toContainText('Due before target')
  await expect(warning).toContainText('falls before its planned finish')
  await closeDrawer(page)

  // A card with no due date against a plan carries no such warning.
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  await expect(page.locator('[data-card-warning="dueBeforeTarget"]')).toHaveCount(0)
})

test('a sub-task gets its person and due day from direct row controls', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  // The picker opens on the browser's current month, so pick a day in that month rather than a
  // fixed calendar date that ages out of view.
  const target = await page.evaluate(() => {
    const now = new Date()
    const date = new Date(now.getFullYear(), now.getMonth(), 24)
    const pad = (n: number) => String(n).padStart(2, '0')
    return {
      iso: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-24`,
      label: date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
    }
  })

  // Two controls in the row itself: a person menu and a calendar. The calendar opens the
  // app's own date picker, clamped inside the viewport wherever the entry sits.
  await panel.getByRole('button', { name: 'Due date for Wire up the API call', exact: true }).click()
  const picker = panel.getByRole('dialog', { name: 'Due date for Wire up the API call' })
  await expect(picker).toBeVisible()
  const box = await picker.boundingBox()
  const viewport = page.viewportSize()!
  expect(box).not.toBeNull()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width)
  expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height)
  // Clicking the calendar again dismisses the picker; a third click reopens it to pick.
  await panel.getByRole('button', { name: 'Due date for Wire up the API call', exact: true }).click()
  await expect(picker).toHaveCount(0)
  await panel.getByRole('button', { name: 'Due date for Wire up the API call', exact: true }).click()
  await picker.getByRole('button', { name: target.label }).click()

  await panel.getByRole('button', { name: /Person for Wire up the API call:/ }).click()
  const menu = panel.getByRole('listbox', { name: 'Person for Wire up the API call' })
  await expect(menu).toBeVisible()
  // The person button toggles its menu the same way.
  await panel.getByRole('button', { name: /Person for Wire up the API call:/ }).click()
  await expect(menu).toHaveCount(0)
  await panel.getByRole('button', { name: /Person for Wire up the API call:/ }).click()
  await menu.getByRole('option', { name: /Maya Blake/ }).click()

  // Both land on the entry row: the day as text, the person as their avatar on the control.
  await expect(panel).toContainText(target.iso)
  await expect(panel.getByRole('button', { name: /Person for Wire up the API call: Maya Blake/ })).toBeVisible()

  // Clear date in the picker takes the day away again; Nobody on the menu clears the person.
  await panel.getByRole('button', { name: 'Due date for Wire up the API call', exact: true }).click()
  await picker.getByRole('button', { name: 'Clear date' }).click()
  await expect(panel).not.toContainText(target.iso)
  await panel.getByRole('button', { name: /Person for Wire up the API call: Maya Blake/ }).click()
  await menu.getByRole('option', { name: /Nobody/ }).click()
  await expect(panel.getByRole('button', { name: /Person for Wire up the API call: Nobody/ })).toBeVisible()
})

test('an open sub-task past its due day warns on the card and in the drawer', async ({ page }) => {
  await openBoard(page)
  // No seeded sub-task is late, so move one open entry's day into the past the way the dashboard
  // spec moves a due date: edit the persisted slice, then reload to re-derive the reading. The
  // day sits before the demo's frozen "today" (SEED_TODAY) as well as the real one, so the
  // drawer, the face and the row all read it as late.
  await page.waitForFunction(() => {
    try {
      const raw = localStorage.getItem('kanbantoolkit-state-v3')
      if (!raw) return false
      const parsed = JSON.parse(raw) as { state?: { items?: Array<{ id: string; checklist?: unknown[] }> } }
      const item = parsed.state?.items?.find((i) => i.id === 'st-signup-rebuild')
      return Boolean(item?.checklist?.length)
    } catch {
      return false
    }
  })
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const raw = localStorage.getItem(key)
    if (!raw) return false
    const parsed = JSON.parse(raw) as {
      state?: { items?: Array<{ id: string; checklist?: Array<{ done: boolean; dueDate?: string }> }> }
    }
    const entry = parsed.state?.items?.find((i) => i.id === 'st-signup-rebuild')?.checklist?.find((e) => !e.done)
    if (!entry) return false
    entry.dueDate = '2026-09-01'
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  // The face carries the warning as a badge, in the same words as the drawer's signal.
  const card = page.locator('[data-card-id="st-signup-rebuild"]')
  await expect(card).toContainText(/late sub-task/)

  await card.click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel.getByText('Sub-tasks', { exact: true })).toBeVisible()
  await expect(panel.locator('[data-card-warning="lateSubtask"]')).toContainText(/late sub-task/)
  // The row itself shows how late it is, instead of the bare day.
  await expect(panel).toContainText(/overdue/)
})

test('the Flow & History tab names the card’s flow efficiency', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-validation"]').click()
  const panel = page.locator('[data-item-panel]')
  await panel.getByRole('button', { name: 'Flow & History' }).click()
  await expect(panel.locator('[data-flow-efficiency]')).toContainText(/Flow efficiency \d+%/)
})

test('the Files section says files need a server in the demo', async ({ page }) => {
  await openBoard(page)
  await page.locator('[data-card-id="st-signup-rebuild"]').click()
  const panel = page.locator('[data-item-panel]')
  await expect(panel.getByText('Files need a server; this workspace keeps its data in this browser.')).toBeVisible()
})


test('a waiting warning lists the items the card waits on', async ({ page }) => {
  await page.goto('/app?board=b-nova&item=st-error-budget')
  const panel = page.locator('[data-item-panel]')
  await expect(panel).toBeVisible()
  const warning = panel.locator('[data-card-warning="waiting"]')
  await expect(warning).toContainText('Lakehouse ingest pipeline')
  await expect(warning).toContainText('not done yet')
  await expect(warning).not.toContainText('Waits on 1 item')
  await expect(warning.locator('[data-dependency-warning-list] [data-warning-reference]')).toHaveCount(1)

  // The named item in the list is a way to open it, like the cards a parent warning lists.
  const blocker = warning.locator('[data-warning-reference="st-lakehouse-ingest"]')
  await expect(blocker).toContainText('Lakehouse ingest pipeline')
  await expect(blocker).toHaveCSS('cursor', 'pointer')
  await blocker.click()
  await expect(panel.getByLabel('Title')).toHaveValue('Lakehouse ingest pipeline')
})

test('Relationships marks a blocked dependency on its own Depends on row', async ({ page }) => {
  await page.goto('/app?board=b-atlas&item=st-enterprise-sso')
  await page.waitForFunction(() => Boolean(localStorage.getItem('kanbantoolkit-state-v3')))
  const changed = await page.evaluate(() => {
    const key = 'kanbantoolkit-state-v3'
    const parsed = JSON.parse(localStorage.getItem(key)!) as {
      state?: { items?: Array<{ id: string; blocked?: boolean; blockedReason?: string }> }
    }
    const dependency = parsed.state?.items?.find((item) => item.id === 'init-identity')
    if (!dependency) return false
    dependency.blocked = true
    dependency.blockedReason = 'Waiting on the gateway contract'
    localStorage.setItem(key, JSON.stringify(parsed))
    return true
  })
  expect(changed).toBe(true)
  await page.reload()

  const panel = page.locator('[data-item-panel]')
  // Overview lists the two open dependencies as a vertical list instead of inline prose.
  const warning = panel.locator('[data-card-warning="waiting"]')
  await expect(warning).toContainText('Waits on 2 items that are not done:')
  const overviewItems = warning.locator('[data-dependency-warning-list] [data-warning-reference]')
  await expect(overviewItems).toHaveCount(2)
  await expect(overviewItems.nth(0)).toContainText('Identity platform')
  await expect(overviewItems.nth(0).locator('[data-dependency-blocked-badge]')).toContainText('Blocked')
  await expect(overviewItems.nth(0)).toContainText('In Progress')
  await expect(overviewItems.nth(1)).toContainText('Define the identity contract')
  await expect(overviewItems.nth(1)).not.toContainText('Blocked')

  // Relationships marks the blocked dependency in place on its own Depends on row.
  await panel.getByRole('button', { name: 'Relationships', exact: true }).click()
  await expect(panel.locator('[data-dependency-blocked-notice]')).toHaveCount(0)
  const blockedRow = panel.locator('[data-link-blocked="true"]')
  await expect(blockedRow).toHaveCount(1)
  await expect(blockedRow).toContainText('Identity platform')
  await expect(blockedRow.locator('[data-link-blocked-badge]')).toContainText('Blocked')
  await expect(blockedRow.locator('button[title^="Open Identity platform"]')).toHaveClass(/bg-rose-50/)
  // The unblocked dependency keeps its ordinary row without a Blocked badge. Scope to the
  // Dependencies section: the card also mentions the contract in its description, so the
  // Mentioned by row carries the same title.
  const dependencies = panel.locator('section').filter({ has: page.getByRole('heading', { name: 'Dependencies', exact: true }) })
  const openButton = dependencies.getByRole('button', { name: /^Define the identity contract/ })
  await expect(openButton).toBeVisible()
  const openRow = openButton.locator('xpath=..')
  await expect(openRow).not.toHaveAttribute('data-link-blocked', 'true')
  await expect(openRow.locator('[data-link-blocked-badge]')).toHaveCount(0)
  // The blocked dependency appears once, on its row, with the reason in the row title.
  await expect(panel.getByText('Identity platform', { exact: true })).toHaveCount(1)
  await expect(blockedRow.locator('button[title^="Open Identity platform"]')).toHaveAttribute(
    'title',
    /blocked: Waiting on the gateway contract/,
  )

  // The blocked row still opens the dependency item like any dependency row.
  await blockedRow.locator('button[title^="Open Identity platform"]').click()
  await expect(panel.getByLabel('Title')).toHaveValue('Identity platform')
})
