import { expect, test, type Page } from '@playwright/test'
import { chooseBoardAction, openInstanceBoard } from './support'

/**
 * The workspace's words, on an instance.
 *
 * Types, templates, objectives and key results used to be written only by an import, so on a
 * deployment they lived in one browser and were gone at the next reload. This spec is the proof
 * that cannot come from a unit test: make one of each, reload a browser that holds nothing, and find
 * them — because they were never in the browser at all.
 *
 * An instance of its own, because the spec writes the whole vocabulary and a shared one would
 * rewrite what the account specs are reading.
 */

const ORIGIN = 'http://localhost:4180'
const MAYA = { email: 'maya.blake@example.com', name: 'Maya Blake' }
const BOARD = 'Team Atlas'

test.describe.configure({ mode: 'serial' })
test.setTimeout(120_000)

/**
 * The vocabulary write carrying this edit, landed: a debounced write that failed is not a save,
 * and neither is some other write that happens to land first — the seed write on a fresh
 * instance also PUTs vocabulary, so the request body must carry the edit being waited for.
 */
const saved = (page: Page, marker: string) =>
  page.waitForResponse(
    (response) =>
      response.url().endsWith('/api/workspace/vocabulary') &&
      response.request().method() === 'PUT' &&
      response.status() === 200 &&
      (response.request().postData() ?? '').includes(marker),
  )

const home = async (page: Page, tab: 'Boards' | 'Templates') => {
  await page.goto(`${ORIGIN}/app?view=boards`)
  const rail = page.locator('[data-home-rail]')
  await rail.getByRole('button', { name: tab === 'Templates' ? /^Templates/ : /^All boards/ }).click()
}

test('a type, a template and an objective outlive the browser', async ({ page }) => {
  await openInstanceBoard(page, ORIGIN, BOARD, MAYA)

  // A card type, made in Board settings — a workspace-wide word, not this board's.
  let landing = saved(page, 'Probe Type')
  await chooseBoardAction(page, 'Board settings')
  const settings = page.locator('[data-board-settings]')
  // Board settings opens on General; the workspace's words live on the Cards tab.
  await settings.getByRole('tab', { name: 'Cards', exact: true }).click()
  await settings.getByRole('button', { name: 'New card type' }).click()
  await settings.getByPlaceholder('Define a new card type…').fill('Probe Type')
  await settings.getByRole('button', { name: 'Add type' }).click()
  await expect(settings.getByText('Probe Type').first()).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(settings).toHaveCount(0)
  await landing

  // A template, from the workspace home.
  await home(page, 'Templates')
  landing = saved(page, 'Probe Design')
  await page.getByRole('button', { name: /New template/ }).click()
  const editor = page.locator('[data-template-editor]')
  await editor.getByRole('textbox', { name: 'Template name' }).fill('Probe Design')
  await editor.getByRole('button', { name: 'Save', exact: true }).click()
  // `.first()`: a retry re-makes the template on the same instance, and the duplicate from the
  // first attempt is still there to be found — the step is about one of them landing, not all.
  await expect(page.getByRole('button', { name: /Probe Design/ }).first()).toBeVisible()
  await landing

  // An objective, on a portfolio board — the one surface that reads them. An objective is
  // committed for a period, so the period is named first: it is a record with a window now, not a
  // label the objective invents.
  await home(page, 'Boards')
  await page.getByRole('button', { name: 'New board' }).first().click()
  const creator = page.getByRole('dialog')
  await creator.getByLabel('New board name').fill('Strategy')
  // A design is a separate act now: this dialog asks for a name and a type, and nothing else.
  await creator.getByRole('button', { name: /^Program/ }).click()
  await expect(creator.getByLabel('New board template')).toHaveCount(0)
  await creator.getByRole('button', { name: /^Portfolio/ }).click()
  await creator.getByRole('button', { name: 'Create board' }).click()
  // Creating opens the portfolio: its objectives, with nothing committed yet. Periods are
  // managed in the Periods window beside Edit objectives.
  await expect(page.getByRole('button', { name: 'Edit objectives' })).toBeVisible()
  await page.getByRole('button', { name: 'Periods', exact: true }).click()
  const periods = page.locator('[data-periods-dialog]')
  // A retry on the same instance must still be able to add its own period.
  const periodName = `FY27 Q1 ${Date.now()}`
  await periods.getByRole('button', { name: 'New period' }).click()
  await periods.getByLabel('New period', { exact: true }).fill(periodName)
  const periodSave = saved(page, periodName)
  await periods.getByRole('button', { name: 'Create period' }).click()
  await expect(periods.getByLabel('New period start')).toHaveCount(0)
  await expect(periods.locator('[data-period-row]').filter({ hasText: periodName })).toBeVisible()
  await periods.getByRole('button', { name: 'Done' }).click()
  await expect(periods).toHaveCount(0)
  await periodSave

  await page.getByRole('button', { name: 'Edit objectives' }).click()
  landing = saved(page, 'A probe objective')
  const objective = 'A probe objective'
  await page.getByPlaceholder(/New objective in/).fill(objective)
  await page.getByRole('button', { name: 'New objective' }).click()
  await expect(page.getByLabel(`Title of ${objective}`).first()).toHaveValue(objective)
  // The objective editor is a draft like Edit layout: Save commits the objective.
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await landing

  // Nothing above was in this browser's storage for the reload to keep: the account has it.
  await page.reload()
  await expect(page.getByRole('button', { name: /Maya Blake/ })).toBeVisible()

  await page.goto(`${ORIGIN}/app?view=boards`)
  await page.getByRole('button', { name: BOARD, exact: true }).first().click()
  await chooseBoardAction(page, 'Board settings')
  const reopened = page.locator('[data-board-settings]')
  await reopened.getByRole('tab', { name: 'Cards', exact: true }).click()
  await expect(reopened.getByText('Probe Type').first()).toBeVisible()
  await page.keyboard.press('Escape')

  await home(page, 'Templates')
  await expect(page.getByRole('button', { name: /Probe Design/ }).first()).toBeVisible()

  await home(page, 'Boards')
  await page.getByRole('button', { name: 'Strategy', exact: true }).first().click()
  await page.getByRole('button', { name: 'Edit objectives' }).click()
  await expect(page.getByLabel('Title of A probe objective').first()).toHaveValue('A probe objective')
})

test('mapping a portfolio initiative on an instance survives a reload', async ({ page }) => {
  await openInstanceBoard(page, ORIGIN, BOARD, MAYA)

  // A root outcome to map. The app has no create-initiative route of its own; the workspace item
  // door is the same one a browser uses, and an unplaced root outcome still serves an objective.
  const workspace = (await (await page.request.get(`${ORIGIN}/api/workspace`)).json()) as {
    issueTypes: Array<{ id: string; name: string }>
  }
  const initiativeType = workspace.issueTypes.find((type) => type.name === 'Initiative')
  expect(initiativeType).toBeTruthy()
  const created = await page.request.patch(`${ORIGIN}/api/workspace/items/i-probe-outcome`, {
    data: {
      baseRev: 0,
      item: {
        id: 'i-probe-outcome',
        title: 'Probe outcome',
        typeId: initiativeType!.id,
        createdAt: Date.now(),
        rev: 1,
      },
    },
  })
  expect(created.status()).toBe(200)

  const openStrategy = async () => {
    await page.goto(`${ORIGIN}/app?view=boards`)
    await page.getByRole('button', { name: 'Strategy', exact: true }).first().click()
    const card = page.locator('[data-objective-id]').filter({ hasText: 'A probe objective' }).first()
    await expect(card).toBeVisible()
    return card
  }
  const objective = await openStrategy()

  await objective.getByRole('button', { name: 'Map an initiative' }).click()
  await page.getByLabel('Search initiatives').fill('Probe outcome')
  const mapped = page.waitForResponse(
    (response) =>
      response.url().includes('/api/workspace/objectives/') &&
      response.url().endsWith('/initiatives/i-probe-outcome') &&
      response.request().method() === 'POST',
  )
  await page.locator('[data-item-picker]').getByRole('option', { name: /Probe outcome/ }).click()
  expect((await mapped).status()).toBe(200)
  await expect(objective).toContainText('Mapped initiatives (1)')
  // The mapped work is read in the objective's mapped initiative list, never a second pill list by the picker.
  await expect(objective.locator('[data-objective-mapped]')).toHaveCount(0)

  // Reloading adopts the server's workspace, so this is the attribution the server kept.
  await page.reload()
  const reloaded = await openStrategy()
  await expect(reloaded).toContainText('Mapped initiatives (1)')
  // The mapped work is read in the objective's mapped initiative list, not a pill list beside the picker; no
  // little unmap button lives on the portfolio objective either — clearing happens from the drawer.
  await expect(reloaded.locator('[data-objective-mapped]')).toHaveCount(0)
  await expect(reloaded.getByRole('button', { name: /^Remove / })).toHaveCount(0)
})

test('a word edited inside the debounce survives an immediate reload', async ({ page }) => {
  await openInstanceBoard(page, ORIGIN, BOARD, MAYA)
  await chooseBoardAction(page, 'Board settings')
  const settings = page.locator('[data-board-settings]')
  await settings.getByRole('tab', { name: 'Cards', exact: true }).click()
  await settings.getByRole('button', { name: 'New card type' }).click()
  await settings.getByPlaceholder('Define a new card type…').fill('Reload Probe')
  await settings.getByRole('button', { name: 'Add type' }).click()
  // Reload immediately, inside the 700ms debounce: the write may be only in flight (or only
  // persisted) when the next page reads the workspace.
  await page.reload()

  await expect(page.getByRole('button', { name: /Maya Blake/ })).toBeVisible()
  await page.goto(`${ORIGIN}/app?view=boards`)
  await page.getByRole('button', { name: BOARD, exact: true }).first().click()
  await chooseBoardAction(page, 'Board settings')
  const reopened = page.locator('[data-board-settings]')
  await reopened.getByRole('tab', { name: 'Cards', exact: true }).click()
  await expect(reopened.getByText('Reload Probe').first()).toBeVisible()
})

test('a second device sees the type the first one made', async ({ page, browser }) => {
  await openInstanceBoard(page, ORIGIN, BOARD, MAYA)

  const other = await browser.newContext()
  try {
    const second = await other.newPage()
    // A different browser with an empty store: everything it shows came from the instance.
    await openInstanceBoard(second, ORIGIN, BOARD, MAYA)

    await chooseBoardAction(second, 'Board settings')
    const settings = second.locator('[data-board-settings]')
    await settings.getByRole('tab', { name: 'Cards', exact: true }).click()
    await expect(settings.getByText('Probe Type').first()).toBeVisible()
  } finally {
    await other.close()
  }
})

test('a viewer is offered nothing that writes, and the server refuses it anyway', async ({ page, browser }) => {
  await openInstanceBoard(page, ORIGIN, BOARD, MAYA)

  // An invitation, as a viewer.
  await page.goto(`${ORIGIN}/app?view=boards`)
  await page.getByRole('button', { name: /^Workspace settings/ }).click()
  await page.getByRole('tab', { name: 'Invitations' }).click()
  await page.getByRole('button', { name: 'Invite' }).click()
  const dialog = page.getByRole('dialog', { name: 'Invite somebody' })
  await dialog.getByPlaceholder('grace@example.com').fill('viewer@example.com')
  await dialog.getByRole('radio', { name: /Board Reader/ }).check()
  await page.getByRole('button', { name: 'Make the link' }).click()
  const link = await page.getByLabel('Invitation link').inputValue()
  await page.getByRole('button', { name: 'Done' }).click()

  const other = await browser.newContext()
  try {
    const viewer = await other.newPage()
    await viewer.goto(link)
    await viewer.getByPlaceholder('you@example.com').fill('viewer@example.com')
    await viewer.getByRole('button', { name: 'Sign in as this address' }).click()
    await expect(viewer.getByRole('button', { name: /Viewer/ })).toBeVisible()

    // Nothing offers the settings that edit a workspace's words.
    await viewer.goto(`${ORIGIN}/app?view=boards`)
    await expect(viewer.getByText('This workspace is empty')).toHaveCount(0)
    await viewer.getByRole('button', { name: BOARD, exact: true }).first().click()
    await expect(viewer.locator('[data-workflow="cards"]')).toBeVisible()
    await expect(viewer.locator('[data-board-menu-trigger]')).toHaveCount(0)

    // A portfolio's direct mapping controls require objective.write; a Viewer is offered none.
    await viewer.goto(`${ORIGIN}/app?view=boards`)
    await viewer.getByRole('button', { name: 'Strategy', exact: true }).first().click()
    await expect(viewer.locator('[data-objective-id]').first()).toBeVisible()
    await expect(viewer.getByRole('button', { name: 'Map an initiative' })).toHaveCount(0)
    await expect(viewer.locator('[data-objective-connect]')).toHaveCount(0)
    await expect(viewer.getByRole('button', { name: 'Edit objectives' })).toHaveCount(0)

    // And the route itself says no: the interface hiding a control is not the rule.
    const workspace = (await (await viewer.request.get(`${ORIGIN}/api/workspace`)).json()) as {
      vocabularyRev?: number
      issueTypes: { id: string; name: string; color: string }[]
      boardCategories: { id: string; name: string }[]
      boardLabels: { id: string; name: string; color: string }[]
    }
    const refusal = await viewer.request.put(`${ORIGIN}/api/workspace/vocabulary`, {
      data: {
        rev: workspace.vocabularyRev ?? 0,
        issueTypes: workspace.issueTypes,
        boardTemplates: [],
        boardCategories: workspace.boardCategories,
        boardLabels: workspace.boardLabels,
        periods: [],
        objectives: [],
        keyResults: [],
      },
    })
    expect(refusal.status()).toBe(403)
  } finally {
    await other.close()
  }
})
