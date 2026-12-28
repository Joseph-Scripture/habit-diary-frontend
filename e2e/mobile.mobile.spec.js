import { test, expect } from './fixtures.js'
import { getToday, seedGoal, seedHabit, sharedApi } from './helpers.js'

async function expectNoHorizontalOverflow(page, label) {
  const metrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }))
  expect(
    metrics.scrollWidth,
    `${label} must not overflow horizontally (scrollWidth ${metrics.scrollWidth} vs viewport ${metrics.innerWidth})`,
  ).toBeLessThanOrEqual(metrics.innerWidth + 1)
}

test('mobile shell, navigation, year menu and detail modal fit the viewport', async ({ page }) => {
  const api = await sharedApi()
  try {
    const today = await getToday(api)
    const year = Number(today.diaryDay.slice(0, 4))
    await seedGoal(api, {
      title: 'E2E Mobile Goal',
      description: 'Mobile layout goal.',
      year,
    })
    await seedGoal(api, {
      title: 'E2E Mobile Future Goal',
      description: 'Second year option for the mobile dropdown.',
      year: year + 1,
    })
    await seedHabit(api, {
      title: 'E2E Mobile Habit',
      schedule: {
        timesPerWeek: 7,
        skipsPerMonth: 2,
        unit: 'glass',
        targetAmount: 8,
      },
    })
  } finally {
    await api.dispose()
  }

  await page.goto('/goals')
  await expect(page.locator('.goals-page h1')).toHaveText('Goals')
  await expect(page.locator('.goal-card').filter({ hasText: 'E2E Mobile Goal' })).toBeVisible()

  const viewport = page.viewportSize()
  expect(viewport).not.toBeNull()

  await expect(page.locator('.app-shell')).toBeVisible()
  await expect(page.locator('.mobile-shell-bar')).toBeVisible()
  await expect(page.locator('.bottom-nav')).toBeVisible()
  await expect(page.locator('.sidebar')).toBeHidden()
  const bottomNavItems = page.locator('.bottom-nav .bn-item')
  await expect(bottomNavItems).toHaveCount(6)
  for (const label of ['Today', 'Goals', 'Habits', 'Journal', 'Insights', 'AI Assistant']) {
    await expect(bottomNavItems.filter({ hasText: label })).toBeVisible()
  }
  await expectNoHorizontalOverflow(page, 'goals page')

  const trigger = page.locator('.year-trigger')
  await trigger.click()
  const menu = page.locator('.year-menu')
  await expect(menu).toBeVisible()
  const menuBox = await menu.boundingBox()
  expect(menuBox).not.toBeNull()
  expect(menuBox.x).toBeGreaterThanOrEqual(0)
  expect(menuBox.y).toBeGreaterThanOrEqual(0)
  expect(menuBox.x + menuBox.width).toBeLessThanOrEqual(viewport.width + 1)
  expect(menuBox.y + menuBox.height).toBeLessThanOrEqual(viewport.height + 1)
  expect(await menu.locator('.year-option').count()).toBeGreaterThanOrEqual(3)
  await page.keyboard.press('Escape')
  await expect(menu).toHaveCount(0)

  await bottomNavItems.filter({ hasText: 'Habits' }).click()
  await expect(page).toHaveURL(/\/habits$/)
  await expect(page.locator('.habits-page h1')).toHaveText('Habits')
  const habitCard = page.locator('.habit-card').filter({ hasText: 'E2E Mobile Habit' })
  await expect(habitCard).toBeVisible()
  await expectNoHorizontalOverflow(page, 'habits page')

  await habitCard.getByRole('link', { name: 'View history' }).click()
  await expect(page.locator('.habit-detail-page h1')).toHaveText('E2E Mobile Habit')
  await expect(page.locator('.bottom-nav')).toBeVisible()
  await expectNoHorizontalOverflow(page, 'habit detail page')

  await page.getByRole('button', { name: 'Backfill a day' }).click()
  const modal = page.locator('.modal')
  await expect(modal).toBeVisible()
  await expect(modal.locator('#backfill-amount')).toBeVisible()
  const modalBox = await modal.boundingBox()
  expect(modalBox).not.toBeNull()
  expect(modalBox.x).toBeGreaterThanOrEqual(0)
  expect(modalBox.y).toBeGreaterThanOrEqual(0)
  expect(modalBox.x + modalBox.width).toBeLessThanOrEqual(viewport.width + 1)
  expect(modalBox.y + modalBox.height).toBeLessThanOrEqual(viewport.height + 1)
  await modal.getByRole('button', { name: 'Close dialog' }).click()
  await expect(page.locator('.modal')).toHaveCount(0)

  await bottomNavItems.filter({ hasText: 'Insights' }).click()
  await expect(page).toHaveURL(/\/insights$/)
  await expect(page.locator('.insights-page h1')).toHaveText('Insights')
  await expectNoHorizontalOverflow(page, 'insights page')
})
