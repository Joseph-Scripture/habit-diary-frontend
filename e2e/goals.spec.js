import { test, expect } from './fixtures.js'
import { apiPatch, getToday, seedGoal, sharedApi } from './helpers.js'

test('goals list, year dropdown and goal creation/restore flows', async ({ page }) => {
  const api = await sharedApi()
  let currentYear
  try {
    const today = await getToday(api)
    currentYear = Number(today.diaryDay.slice(0, 4))

    await seedGoal(api, {
      title: 'E2E Goal Active',
      description: 'Current year goal for the Goals smoke test.',
      year: currentYear,
    })
    await seedGoal(api, {
      title: 'E2E Goal Next Year',
      description: 'Next year goal used to test the year filter.',
      year: currentYear + 1,
    })
    const archived = await seedGoal(api, {
      title: 'E2E Goal Archived',
      description: 'Archived goal used to test the archived tab.',
      year: currentYear,
    })
    await apiPatch(api, `/v1/goals/${archived.id}`, { archived: true }, 'archive seeded goal')
  } finally {
    await api.dispose()
  }

  await page.goto('/goals')
  await expect(page.locator('.goals-page h1')).toHaveText('Goals')

  const goalCard = (title) => page.locator('.goal-card').filter({ hasText: title })
  await expect(goalCard('E2E Goal Active')).toBeVisible()
  await expect(goalCard('E2E Goal Next Year')).toBeVisible()
  await expect(goalCard('E2E Goal Archived')).toHaveCount(0)
  await expect(page.locator('.summary-grid')).toBeVisible()

  const trigger = page.locator('.year-trigger')
  const menu = page.locator('.year-menu')
  await expect(trigger).toBeVisible()

  await trigger.click()
  await expect(menu).toBeVisible()
  await expect(menu.getByRole('option', { name: 'All years' })).toBeVisible()
  await expect(menu.getByRole('option', { name: String(currentYear + 1) })).toBeVisible()
  await expect(menu.getByRole('option', { name: String(currentYear) })).toBeVisible()

  await menu.getByRole('option', { name: String(currentYear + 1) }).click()
  await expect(menu).toHaveCount(0)
  await expect(trigger).toContainText(String(currentYear + 1))
  await expect(goalCard('E2E Goal Next Year')).toBeVisible()
  await expect(goalCard('E2E Goal Active')).toHaveCount(0)

  await trigger.focus()
  await page.keyboard.press('ArrowDown')
  await expect(menu).toBeVisible()
  const currentYearOption = menu.locator('.year-option').filter({ hasText: /^\d{4}$/ }).filter({
    hasText: String(currentYear),
  })
  await expect(currentYearOption).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(menu).toHaveCount(0)
  await expect(trigger).toContainText(String(currentYear))
  await expect(goalCard('E2E Goal Active')).toBeVisible()
  await expect(goalCard('E2E Goal Next Year')).toHaveCount(0)

  await trigger.focus()
  await page.keyboard.press('Enter')
  await expect(menu).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)
  await expect(trigger).toBeFocused()

  await page.getByRole('button', { name: 'New goal' }).click()
  const dialog = page.locator('.modal')
  await expect(dialog.getByRole('heading', { name: 'New goal' })).toBeVisible()
  await page.fill('#goal-title', 'E2E Goal Created')
  await page.fill('#goal-description', 'Created from the Goals E2E smoke test.')
  await page.fill('#goal-year', String(currentYear))
  await dialog.getByRole('button', { name: 'Create goal' }).click()
  await expect(page.getByText('Goal “E2E Goal Created” created.')).toBeVisible()
  await expect(goalCard('E2E Goal Created')).toBeVisible()

  await page.locator('.filter-bar .segmented-item').filter({ hasText: /^Archived/ }).click()
  await expect(goalCard('E2E Goal Archived')).toBeVisible()
  await goalCard('E2E Goal Archived').getByRole('button', { name: 'Restore' }).click()
  await expect(page.getByText('Goal “E2E Goal Archived” restored.')).toBeVisible()
  await expect(goalCard('E2E Goal Archived')).toHaveCount(0)

  await page.locator('.filter-bar .segmented-item').filter({ hasText: /^Active/ }).click()
  await expect(goalCard('E2E Goal Archived')).toBeVisible()

  const aiCard = page.locator('.goals-page .ai-card')
  await expect(aiCard).toBeVisible()
  await expect(aiCard.getByRole('heading', { name: 'Plan a goal with AI' })).toBeVisible()
  await aiCard.getByRole('link', { name: 'Open AI assistant' }).click()
  await expect(page).toHaveURL(/\/ai$/)
  await expect(page.locator('.ai-page h1')).toHaveText('AI Assistant')
})
