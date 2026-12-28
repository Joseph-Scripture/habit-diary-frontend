import { test, expect } from './fixtures.js'
import { readSharedUser } from './helpers.js'

test('settings profile, preferences, session dialog and delete password guard', async ({ page }) => {
  const user = await readSharedUser()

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
