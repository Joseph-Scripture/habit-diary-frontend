import { request } from '@playwright/test'
import { test, expect } from './fixtures.js'
import { API_URL, APP_URL, PASSWORD } from './config.js'

test.use({ storageState: { cookies: [], origins: [] } })

test('guest can register, request a reset link, sign in and delete the account', async ({ page }) => {
  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  const email = `e2e.auth.${stamp}@example.com`
  const password = PASSWORD('Auth1')

  await page.goto('/register')
  await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible()
  // Empty password should not be labelled weak or fill any strength bar.
  await expect(page.locator('.pw-strength-value')).toHaveCount(0)
  await expect(page.locator('.pw-bar.filled')).toHaveCount(0)

  await page.fill('#register-name', 'E2E Auth Guest')
  await page.fill('#register-email', email)
  await page.fill('#register-password', password)
  await expect(page.locator('.pw-strength-value')).toHaveText('Strong')
  await page.fill('#register-confirm', 'Mismatch!Passw0rd')
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByText('Passwords do not match.')).toBeVisible()

  await page.fill('#register-confirm', password)
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(
    page.getByText('Account created successfully. You can now sign in.'),
  ).toBeVisible()
  await expect(page.locator('#login-email')).toHaveValue(email)

  await page.getByRole('link', { name: 'Forgot password?' }).click()
  await expect(page.getByRole('heading', { name: 'Reset your password' })).toBeVisible()
  await page.fill('#forgot-email', email)
  await page.getByRole('button', { name: 'Send reset link' }).click()
  await expect(
    page.getByText(
      'If that email is registered, a password reset link has been sent. Check your inbox.',
    ),
  ).toBeVisible()

  await page.getByRole('link', { name: 'Back to sign in' }).click()
  await expect(page).toHaveURL(/\/login$/)
  await page.fill('#login-email', email)
  await page.fill('#login-password', password)
  await page.getByRole('button', { name: 'Sign in' }).click()
  await expect(page).toHaveURL(`${APP_URL}/`)
  await expect(page.locator('.app-shell')).toBeVisible()
  await expect(page.locator('.user-mail')).toHaveText(email)

  const cookies = await page.context().cookies()
  expect(cookies.some((cookie) => cookie.name === 'session_token')).toBe(true)

  const api = await request.newContext({
    baseURL: API_URL,
    storageState: { cookies, origins: [] },
    extraHTTPHeaders: { Origin: APP_URL },
  })
  try {
    const res = await api.delete('/v1/auth/account', { data: { password } })
    expect(res.status(), await res.text()).toBe(200)
  } finally {
    await api.dispose()
  }
})

test('reset password page without a token explains how to continue', async ({ page }) => {
  await page.goto('/reset-password')
  await expect(
    page.getByRole('heading', { name: 'This reset link is incomplete' }),
  ).toBeVisible()
  await expect(
    page.getByText(
      'The link is missing its reset token. Request a new password reset email to continue.',
    ).first(),
  ).toBeVisible()
  await expect(page.getByRole('link', { name: 'Back to sign in' })).toBeVisible()
})

test('guest can read terms and privacy in both languages from public routes', async ({ page }) => {
  await page.goto('/login')
  const legalLinks = page.locator('.auth-legal-links')
  await expect(legalLinks.getByRole('link', { name: 'Terms of Service' })).toBeVisible()
  await expect(legalLinks.getByRole('link', { name: 'Privacy Policy' })).toBeVisible()

  await legalLinks.getByRole('link', { name: 'Terms of Service' }).click()
  await expect(page).toHaveURL(/\/terms$/)
  await expect(page.getByRole('heading', { name: 'Terms of Service', level: 1 })).toBeVisible()
  await expect(page.getByText('Last updated: 29 December 2026')).toBeVisible()
  await expect(page.getByRole('heading', { name: '5. Optional AI assistant' })).toBeVisible()

  await page.locator('.legal-nav').getByRole('link', { name: 'Privacy Policy' }).click()
  await expect(page).toHaveURL(/\/privacy$/)
  await expect(page.getByRole('heading', { name: 'Privacy Policy', level: 1 })).toBeVisible()
  await expect(page.getByRole('heading', { name: '4. AI assistant data flow' })).toBeVisible()
  await expect(page.locator('main')).toContainText('privacy@habitdiary.app')

  await page.getByRole('button', { name: /Language/ }).click()
  await expect(
    page.getByRole('heading', { name: 'Politique de confidentialité', level: 1 }),
  ).toBeVisible()
  await expect(page.getByRole('heading', { name: '8. Durée de conservation des données' })).toBeVisible()
  await page.locator('.legal-nav').getByRole('link', { name: 'Conditions d’utilisation' }).click()
  await expect(page).toHaveURL(/\/terms$/)
  await expect(
    page.getByRole('heading', { name: 'Conditions d’utilisation', level: 1 }),
  ).toBeVisible()
})
