import { test, expect } from './fixtures.js'
import { APP_URL } from './config.js'
import { getToday, sharedApi } from './helpers.js'

test('journal entry can be saved, persists across navigation and is deleted after confirmation', async ({ page }) => {
  const api = await sharedApi()
  try {
    const today = await getToday(api)
    const day = today.diaryDay
    const current = await api.get(`/v1/journal/${day}`)
    if (current.ok()) {
      const data = await current.json()
      if (data?.entry) await api.delete(`/v1/journal/${day}`)
    }
  } finally {
    await api.dispose()
  }

  await page.goto('/journal')
  await expect(page.locator('.journal-page h1')).toHaveText('Journal')

  const body = page.locator('#journal-body')
  await expect(body).toBeVisible()
  await expect(body).toHaveValue('')
  await expect(page.locator('.journal-day.has-entry')).toHaveCount(0)

  const entryText = 'E2E journal reflection saved from the smoke test.'
  await body.fill(entryText)
  await expect(page.getByText('Unsaved changes')).toBeVisible()
  await page.getByRole('button', { name: 'Save entry' }).click()
  await expect(page.getByText('Journal entry saved.')).toBeVisible()
  await expect(body).toHaveValue(entryText)
  await expect(page.locator('.journal-day.has-entry')).toHaveCount(1)

  const sidebarNav = (label) => page.locator('.sidebar a.nav-item').filter({ hasText: label })
  await sidebarNav('Today').click()
  await expect(page).toHaveURL(`${APP_URL}/`)
  await expect(page.locator('.today-page')).toBeVisible()
  await expect(page.locator('.today-page h1')).toBeVisible()
  await expect(
    page.locator('section[aria-labelledby="journal-title"]'),
  ).toContainText(entryText)

  await sidebarNav('Journal').click()
  await expect(page).toHaveURL(`${APP_URL}/journal`)
  await expect(page.locator('#journal-body')).toHaveValue(entryText)

  await page.getByRole('button', { name: 'Delete entry' }).click()
  const dialog = page.locator('.modal')
  await expect(dialog.getByRole('heading', { name: 'Delete this entry?' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.locator('.modal')).toHaveCount(0)
  await expect(page.locator('#journal-body')).toHaveValue(entryText)

  await page.getByRole('button', { name: 'Delete entry' }).click()
  await expect(page.locator('.modal')).toBeVisible()
  await page.locator('.modal').getByRole('button', { name: 'Delete entry' }).click()
  await expect(page.getByText('Journal entry deleted.')).toBeVisible()
  await expect(page.locator('#journal-body')).toHaveValue('')
  await expect(page.locator('.journal-day.has-entry')).toHaveCount(0)
})
