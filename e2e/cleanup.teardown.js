import fs from 'node:fs/promises'
import { test as teardown, expect, request } from '@playwright/test'
import { API_URL, APP_URL, AUTH_FILE, USER_FILE } from './config.js'

teardown('delete shared test account', async () => {
  const [userRaw, stateRaw] = await Promise.all([
    fs.readFile(USER_FILE, 'utf8'),
    fs.readFile(AUTH_FILE, 'utf8'),
  ])
  const user = JSON.parse(userRaw)
  const state = JSON.parse(stateRaw)

  const api = await request.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: { Origin: APP_URL },
    storageState: { cookies: state.cookies, origins: state.origins || [] },
  })

  try {
    const res = await api.delete('/v1/auth/account', {
      data: { password: user.password },
    })
    expect(res.status(), await res.text()).toBe(200)
  } finally {
    await api.dispose()
    await Promise.all([
      fs.rm(AUTH_FILE, { force: true }),
      fs.rm(USER_FILE, { force: true }),
    ])
  }
})
