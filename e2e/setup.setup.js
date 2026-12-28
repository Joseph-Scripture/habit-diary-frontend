import fs from 'node:fs/promises'
import { test as setup, expect, request } from '@playwright/test'
import { API_URL, APP_URL, AUTH_DIR, AUTH_FILE, PASSWORD, USER_FILE } from './config.js'

setup('create shared test account', async () => {
  await fs.mkdir(AUTH_DIR, { recursive: true })

  const stamp = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
  const user = {
    email: `e2e+${stamp}@example.com`,
    password: PASSWORD('Shared1'),
    name: 'E2E Tester',
  }

  const api = await request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: { Origin: APP_URL },
  })

  try {
    const registerRes = await api.post('/v1/auth/register', {
      data: { email: user.email, password: user.password, name: user.name },
    })
    expect(registerRes.status(), await registerRes.text()).toBe(201)

    const loginRes = await api.post('/v1/auth/login', {
      data: { email: user.email, password: user.password },
    })
    expect(loginRes.ok(), await loginRes.text()).toBe(true)

    const state = await api.storageState()
    expect(state.cookies.some((cookie) => cookie.name === 'session_token')).toBe(true)

    await fs.writeFile(AUTH_FILE, JSON.stringify(state, null, 2))
    await fs.writeFile(USER_FILE, JSON.stringify(user, null, 2))
  } finally {
    await api.dispose()
  }
})
