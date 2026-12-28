import { test as base, expect } from '@playwright/test'

const FONT_AWESOME_HOST = 'kit.fontawesome.com'

function isIgnoredConsoleError(message) {
  const text = message.text()
  const url = message.location()?.url || ''

  // Font Awesome is loaded from a third-party kit; offline CI must not fail on it.
  if (url.includes(FONT_AWESOME_HOST) || text.includes(FONT_AWESOME_HOST)) return true

  // Guest pages intentionally probe /v1/auth/me and receive a 401.
  if (
    /Failed to load resource: the server responded with a status of 401/.test(text) &&
    url.includes('/v1/auth/me')
  ) {
    return true
  }

  // Ignore a missing favicon if a host serves one differently.
  if (url.endsWith('/favicon.ico')) return true

  return false
}

export const test = base.extend({
  consoleGuard: [
    async ({ page }, use, testInfo) => {
      const errors = []

      page.on('console', (message) => {
        if (message.type() !== 'error') return
        if (isIgnoredConsoleError(message)) return
        const location = message.location()
        errors.push(
          `console.error: ${message.text()}${location?.url ? ` (${location.url})` : ''}`,
        )
      })

      page.on('pageerror', (error) => {
        errors.push(`pageerror: ${error.stack || error.message}`)
      })

      await use(errors)

      expect(
        errors,
        `Unexpected browser console/page errors during "${testInfo.title}"`,
      ).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }
