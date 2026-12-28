import fs from 'node:fs/promises'
import { request as playwrightRequest } from '@playwright/test'
import { API_URL, APP_URL, AUTH_FILE, USER_FILE } from './config.js'

export async function sharedApi() {
  return playwrightRequest.newContext({
    baseURL: API_URL,
    storageState: AUTH_FILE,
    extraHTTPHeaders: { Origin: APP_URL },
  })
}

export async function freshApi() {
  return playwrightRequest.newContext({
    baseURL: API_URL,
    extraHTTPHeaders: { Origin: APP_URL },
  })
}

export async function readSharedUser() {
  return JSON.parse(await fs.readFile(USER_FILE, 'utf8'))
}

async function parseResponse(res, label) {
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  if (!res.ok()) {
    throw new Error(`${label} failed with HTTP ${res.status()}: ${text}`)
  }
  return data
}

export async function apiGet(api, url, label = `GET ${url}`) {
  const res = await api.get(url)
  return parseResponse(res, label)
}

export async function apiPost(api, url, data, label = `POST ${url}`) {
  const res = await api.post(url, { data })
  return parseResponse(res, label)
}

export async function apiPut(api, url, data, label = `PUT ${url}`) {
  const res = await api.put(url, { data })
  return parseResponse(res, label)
}

export async function apiPatch(api, url, data, label = `PATCH ${url}`) {
  const res = await api.patch(url, { data })
  return parseResponse(res, label)
}

export async function getToday(api) {
  return apiGet(api, '/v1/today', 'GET /v1/today')
}

export async function seedGoal(api, overrides = {}) {
  const today = await getToday(api)
  const year = Number(today.diaryDay.slice(0, 4))
  const data = await apiPost(
    api,
    '/v1/goals',
    {
      title: overrides.title || 'E2E Goal',
      description: overrides.description ?? 'Seeded by the E2E suite.',
      year: overrides.year ?? year,
    },
    'seed goal',
  )
  return data.goal
}

export async function seedMilestone(api, goalId, overrides = {}) {
  const data = await apiPost(
    api,
    `/v1/goals/${goalId}/milestones`,
    {
      title: overrides.title || 'E2E Milestone',
      description: overrides.description ?? 'Seeded milestone description.',
      ...(overrides.dueDate !== undefined ? { dueDate: overrides.dueDate } : {}),
    },
    'seed milestone',
  )
  return data.milestone
}

export async function seedTask(api, goalId, overrides = {}) {
  const data = await apiPost(
    api,
    `/v1/goals/${goalId}/tasks`,
    {
      title: overrides.title || 'E2E Task',
      ...(overrides.dueDate !== undefined ? { dueDate: overrides.dueDate } : {}),
      ...(overrides.milestoneId !== undefined ? { milestoneId: overrides.milestoneId } : {}),
    },
    'seed task',
  )
  return data.task
}

export async function seedHabit(api, overrides = {}) {
  const schedule = {
    timesPerWeek: 7,
    skipsPerMonth: 2,
    ...(overrides.schedule || {}),
  }
  const payload = {
    title: overrides.title || 'E2E Habit',
    schedule,
    months: overrides.months || [{ description: 'Seeded monthly plan.' }],
  }
  if (overrides.goalId) payload.goalId = overrides.goalId
  if (overrides.milestoneId) payload.milestoneId = overrides.milestoneId
  const data = await apiPost(api, '/v1/habits', payload, 'seed habit')
  return data.habit
}

export async function seedJournal(api, day, body) {
  const data = await apiPut(api, `/v1/journal/${day}`, { body }, 'seed journal')
  return data.entry
}

export function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}
