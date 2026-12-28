import fs from 'node:fs/promises'
import { test, expect } from './fixtures.js'
import { freshApi, readSharedUser } from './helpers.js'

test('settings profile, preferences, notifications, export, devices, session dialog and delete password guard', async ({ page }) => {
  const user = await readSharedUser()

  // Create a second active session so the devices section can revoke a non-current device.
  const extraApi = await freshApi()
  try {
    const loginRes = await extraApi.post('/v1/auth/login', {
      data: { email: user.email, password: user.password },
    })
    expect(loginRes.ok(), await loginRes.text()).toBe(true)
  } finally {
    await extraApi.dispose()
  }

  await page.goto('/settings')
  await expect(page.locator('.settings-page h1')).toHaveText('Settings')

  const nameInput = page.locator('#settings-name')
  await expect(nameInput).toHaveValue(user.name)
  await nameInput.fill('E2E Tester Updated')
  await Promise.all([
    page.waitForResponse(
      (res) => res.url().endsWith('/v1/me') && res.request().method() === 'PATCH',
    ),
    page.getByRole('button', { name: 'Save profile' }).click(),
  ])
  await expect(page.getByText('Profile saved.')).toBeVisible()
  await expect(page.locator('.p-name')).toHaveText('E2E Tester Updated')

  const timezone = page.locator('#settings-timezone')
  const originalTimezone = await timezone.inputValue()
  const nextTimezone = originalTimezone === 'Europe/Paris' ? 'Etc/UTC' : 'Europe/Paris'

  await timezone.selectOption(nextTimezone)
  await Promise.all([
    page.waitForResponse(
      (res) => res.url().endsWith('/v1/me') && res.request().method() === 'PATCH',
    ),
    page.getByRole('button', { name: 'Save preferences' }).click(),
  ])
  await expect(page.getByText('Preferences saved.')).toBeVisible()
  await expect(timezone).toHaveValue(nextTimezone)

  await timezone.selectOption(originalTimezone)
  await Promise.all([
    page.waitForResponse(
      (res) => res.url().endsWith('/v1/me') && res.request().method() === 'PATCH',
    ),
    page.getByRole('button', { name: 'Save preferences' }).click(),
  ])
  await expect(timezone).toHaveValue(originalTimezone)
  await expect(page.getByText('Preferences saved.')).toBeVisible()

  const notificationsSection = page.locator('section[aria-labelledby="notifications-heading"]')
  await expect(notificationsSection).toBeVisible()
  await expect(notificationsSection).toContainText('Web Push is not enabled on this server yet.')
  await expect(
    notificationsSection.getByRole('button', { name: 'Enable on this browser' }),
  ).toHaveCount(0)
  await expect(notificationsSection).toContainText('No browser is registered for push notifications yet.')

  const dailyToggle = notificationsSection.getByRole('checkbox').first()
  const weeklyToggle = notificationsSection.getByRole('checkbox').nth(1)
  await dailyToggle.check()
  await page.fill('#notify-daily-time', '08:15')
  await weeklyToggle.check()
  await page.selectOption('#notify-weekly-day', '1')
  await page.fill('#notify-weekly-time', '18:30')
  const [savePrefsRes] = await Promise.all([
    page.waitForResponse(
      (res) =>
        res.url().endsWith('/v1/notifications/preferences') &&
        res.request().method() === 'PATCH',
    ),
    notificationsSection.getByRole('button', { name: 'Save notifications' }).click(),
  ])
  expect(savePrefsRes.ok()).toBe(true)
  expect((await savePrefsRes.json()).preferences).toMatchObject({
    dailyReminderEnabled: true,
    dailyReminderTime: '08:15',
    weeklyReviewEnabled: true,
    weeklyReviewDay: 1,
    weeklyReviewTime: '18:30',
  })
  await expect(
    notificationsSection.getByText('Notification preferences saved.'),
  ).toBeVisible()

  await dailyToggle.uncheck()
  await weeklyToggle.uncheck()
  const [resetPrefsRes] = await Promise.all([
    page.waitForResponse(
      (res) =>
        res.url().endsWith('/v1/notifications/preferences') &&
        res.request().method() === 'PATCH',
    ),
    notificationsSection.getByRole('button', { name: 'Save notifications' }).click(),
  ])
  expect(resetPrefsRes.ok()).toBe(true)

  const exportSection = page.locator('section[aria-labelledby="export-heading"]')
  await expect(exportSection).toBeVisible()
  const [jsonDownload] = await Promise.all([
    page.waitForEvent('download'),
    exportSection.getByRole('button', { name: 'Download JSON' }).click(),
  ])
  expect(jsonDownload.suggestedFilename()).toMatch(/^habit-diary-export-\d{4}-\d{2}-\d{2}\.json$/)
  const exported = JSON.parse(await fs.readFile(await jsonDownload.path(), 'utf8'))
  expect(exported.user.email).toBe(user.email)
  expect(Array.isArray(exported.goals)).toBe(true)
  expect(Array.isArray(exported.journalEntries)).toBe(true)
  await expect(exportSection.getByText('Your export download has started.')).toBeVisible()

  const [csvDownload] = await Promise.all([
    page.waitForEvent('download'),
    exportSection.getByRole('button', { name: 'Download CSV ZIP' }).click(),
  ])
  expect(csvDownload.suggestedFilename()).toMatch(/^habit-diary-export-\d{4}-\d{2}-\d{2}\.zip$/)

  const devicesSection = page.locator('section[aria-labelledby="devices-heading"]')
  await expect(devicesSection).toBeVisible()
  await expect(devicesSection.locator('.device-row').filter({ hasText: 'This device' })).toHaveCount(1)
  const otherDevice = devicesSection
    .locator('.device-row')
    .filter({ hasNotText: 'This device' })
    .first()
  await expect(otherDevice).toBeVisible()
  const [revokeRes] = await Promise.all([
    page.waitForResponse(
      (res) =>
        res.url().includes('/v1/me/sessions/') && res.request().method() === 'DELETE',
    ),
    otherDevice.getByRole('button', { name: 'Sign out' }).click(),
  ])
  expect(revokeRes.ok()).toBe(true)
  await expect(devicesSection.getByText('Device signed out.')).toBeVisible()
  await expect(devicesSection.locator('.device-row')).toHaveCount(1)
  await expect(devicesSection.locator('.device-row')).toContainText('This device')

  await page.getByRole('button', { name: 'Sign out all devices' }).click()
  const signOutDialog = page.locator('.modal')
  await expect(
    signOutDialog.getByRole('heading', { name: 'Sign out all devices?' }),
  ).toBeVisible()
  await signOutDialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.locator('.modal')).toHaveCount(0)
  await expect(page.locator('.settings-page h1')).toBeVisible()

  const deletePassword = page.locator('#delete-password')
  await deletePassword.fill('')
  await page.getByRole('button', { name: 'Delete my account' }).click()
  await expect(page.getByText('Enter your password to continue.')).toBeVisible()
  await expect(page.locator('.modal')).toHaveCount(0)

  await deletePassword.fill(user.password)
  await page.getByRole('button', { name: 'Delete my account' }).click()
  const deleteDialog = page.locator('.modal')
  await expect(
    deleteDialog.getByRole('heading', { name: 'Delete your account?' }),
  ).toBeVisible()
  await deleteDialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.locator('.modal')).toHaveCount(0)
  await expect(page.locator('.settings-page h1')).toBeVisible()
})
