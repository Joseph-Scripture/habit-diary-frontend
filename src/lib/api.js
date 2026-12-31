const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '/').replace(/\/+$/, '')

export class ApiError extends Error {
  constructor({ status = 0, code = 'unknown_error', message = '', fieldErrors = {}, retryAfter = null, details = null }) {
    super(message || 'Request failed')
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.fieldErrors = fieldErrors || {}
    this.retryAfter = retryAfter
    this.details = details
  }
}

export function buildQuery(params = {}) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.set(key, String(value))
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

async function parseBody(response) {
  const contentType = response.headers.get('content-type') || ''
  if (!contentType.includes('application/json')) return null
  try {
    return await response.json()
  } catch {
    return null
  }
}

export async function apiFetch(path, { method = 'GET', body, signal } = {}) {
  const headers = { Accept: 'application/json' }
  const init = {
    method,
    credentials: 'include',
    headers,
    signal,
  }

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    init.body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, init)
  } catch (cause) {
    if (cause?.name === 'AbortError') throw cause
    throw new ApiError({
      status: 0,
      code: 'network_error',
      message: 'Network request failed.',
    })
  }

  const payload = await parseBody(response)

  if (!response.ok) {
    const err = payload?.error
    const retryHeader = response.headers.get('retry-after')
    const retryAfter = retryHeader && !Number.isNaN(Number(retryHeader)) ? Number(retryHeader) : null
    throw new ApiError({
      status: response.status,
      code: err?.code || `http_${response.status}`,
      message: err?.message || response.statusText || 'Request failed.',
      fieldErrors: err?.details?.fieldErrors || {},
      retryAfter,
      details: err?.details || null,
    })
  }

  return payload
}

function errorFromResponse(response, payload) {
  const err = payload?.error
  const retryHeader = response.headers.get('retry-after')
  const retryAfter =
    retryHeader && !Number.isNaN(Number(retryHeader)) ? Number(retryHeader) : null
  return new ApiError({
    status: response.status,
    code: err?.code || `http_${response.status}`,
    message: err?.message || response.statusText || 'Request failed.',
    fieldErrors: err?.details?.fieldErrors || {},
    retryAfter,
    details: err?.details || null,
  })
}

export async function apiDownload(path, { signal } = {}) {
  const headers = { Accept: 'application/json, application/zip, application/octet-stream, */*' }
  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method: 'GET',
      credentials: 'include',
      headers,
      signal,
    })
  } catch (cause) {
    if (cause?.name === 'AbortError') throw cause
    throw new ApiError({
      status: 0,
      code: 'network_error',
      message: 'Network request failed.',
    })
  }

  if (!response.ok) {
    const payload = await parseBody(response)
    throw errorFromResponse(response, payload)
  }

  const disposition = response.headers.get('content-disposition') || ''
  const match = disposition.match(/filename="?([^";]+)"?/i)
  return {
    blob: await response.blob(),
    filename: match ? match[1] : null,
  }
}

export const authApi = {
  register: (payload) => apiFetch('/v1/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiFetch('/v1/auth/login', { method: 'POST', body: payload }),
  logout: () => apiFetch('/v1/auth/logout', { method: 'POST' }),
  logoutAll: () => apiFetch('/v1/auth/logout-all', { method: 'POST' }),
  deleteAccount: (password) => apiFetch('/v1/auth/account', { method: 'DELETE', body: { password } }),
  me: (signal) => apiFetch('/v1/auth/me', { signal }),
  forgotPassword: (payload) => apiFetch('/v1/auth/forgot-password', { method: 'POST', body: payload }),
  resetPassword: (payload) => apiFetch('/v1/auth/reset-password', { method: 'POST', body: payload }),
}

export const profileApi = {
  get: (signal) => apiFetch('/v1/me', { signal }),
  update: (payload) => apiFetch('/v1/me', { method: 'PATCH', body: payload }),
}

export const todayApi = {
  get: (signal) => apiFetch('/v1/today', { signal }),
}

export const habitsApi = {
  list: ({ includeArchived, signal } = {}) =>
    apiFetch(`/v1/habits${buildQuery({ includeArchived: includeArchived ? 'true' : undefined })}`, { signal }),
  create: (payload) => apiFetch('/v1/habits', { method: 'POST', body: payload }),
  get: (habitId, signal) => apiFetch(`/v1/habits/${habitId}`, { signal }),
  update: (habitId, payload) => apiFetch(`/v1/habits/${habitId}`, { method: 'PATCH', body: payload }),
  remove: (habitId) => apiFetch(`/v1/habits/${habitId}`, { method: 'DELETE' }),
  updateMonth: (habitId, monthId, payload) =>
    apiFetch(`/v1/habits/${habitId}/months/${monthId}`, { method: 'PATCH', body: payload }),
  listSchedules: (habitId, signal) => apiFetch(`/v1/habits/${habitId}/schedules`, { signal }),
  addSchedule: (habitId, payload) =>
    apiFetch(`/v1/habits/${habitId}/schedules`, { method: 'POST', body: payload }),
  getEffectiveSchedule: (habitId, { day, signal } = {}) =>
    apiFetch(`/v1/habits/${habitId}/schedules/effective${buildQuery({ day })}`, { signal }),
  updateSchedule: (habitId, effectiveFrom, payload) =>
    apiFetch(`/v1/habits/${habitId}/schedules/${effectiveFrom}`, { method: 'PATCH', body: payload }),
  getProgress: (habitId, { month, signal } = {}) =>
    apiFetch(`/v1/habits/${habitId}/progress${buildQuery({ month })}`, { signal }),
  getCalendar: (habitId, { month, signal } = {}) =>
    apiFetch(`/v1/habits/${habitId}/calendar${buildQuery({ month })}`, { signal }),
  listCheckIns: (habitId, { from, to, signal } = {}) =>
    apiFetch(`/v1/habits/${habitId}/check-ins${buildQuery({ from, to })}`, { signal }),
  upsertCheckIn: (habitId, payload) =>
    apiFetch(`/v1/habits/${habitId}/check-ins`, { method: 'PUT', body: payload }),
}

export const checkInsApi = {
  get: (habitId, day, signal) => apiFetch(`/v1/check-ins/${habitId}/${day}`, { signal }),
  upsert: (habitId, day, payload) =>
    apiFetch(`/v1/check-ins/${habitId}/${day}`, { method: 'PUT', body: payload }),
  remove: (habitId, day) => apiFetch(`/v1/check-ins/${habitId}/${day}`, { method: 'DELETE' }),
}

export const goalsApi = {
  list: ({ year, archived, limit, cursor, signal } = {}) =>
    apiFetch(
      `/v1/goals${buildQuery({
        year,
        archived: archived === undefined ? undefined : archived ? 'true' : 'false',
        limit,
        cursor,
      })}`,
      { signal },
    ),
  create: (payload) => apiFetch('/v1/goals', { method: 'POST', body: payload }),
  get: (goalId, signal) => apiFetch(`/v1/goals/${goalId}`, { signal }),
  update: (goalId, payload) => apiFetch(`/v1/goals/${goalId}`, { method: 'PATCH', body: payload }),
  remove: (goalId) => apiFetch(`/v1/goals/${goalId}`, { method: 'DELETE' }),
}

export const milestonesApi = {
  list: (goalId, signal) => apiFetch(`/v1/goals/${goalId}/milestones`, { signal }),
  create: (goalId, payload) =>
    apiFetch(`/v1/goals/${goalId}/milestones`, { method: 'POST', body: payload }),
  reorder: (goalId, milestoneIds) =>
    apiFetch(`/v1/goals/${goalId}/milestones/order`, {
      method: 'PUT',
      body: { milestoneIds },
    }),
  get: (milestoneId, signal) => apiFetch(`/v1/milestones/${milestoneId}`, { signal }),
  update: (milestoneId, payload) =>
    apiFetch(`/v1/milestones/${milestoneId}`, { method: 'PATCH', body: payload }),
  remove: (milestoneId) => apiFetch(`/v1/milestones/${milestoneId}`, { method: 'DELETE' }),
}

export const tasksApi = {
  list: (goalId, { milestoneId, status, due, limit, cursor, signal } = {}) =>
    apiFetch(
      `/v1/goals/${goalId}/tasks${buildQuery({ milestoneId, status, due, limit, cursor })}`,
      { signal },
    ),
  create: (goalId, payload) =>
    apiFetch(`/v1/goals/${goalId}/tasks`, { method: 'POST', body: payload }),
  get: (taskId, signal) => apiFetch(`/v1/tasks/${taskId}`, { signal }),
  update: (taskId, payload) => apiFetch(`/v1/tasks/${taskId}`, { method: 'PATCH', body: payload }),
  remove: (taskId) => apiFetch(`/v1/tasks/${taskId}`, { method: 'DELETE' }),
}

export const journalApi = {
  listMonth: (month, signal) => apiFetch(`/v1/journal${buildQuery({ month })}`, { signal }),
  get: (day, signal) => apiFetch(`/v1/journal/${day}`, { signal }),
  save: (day, body) => apiFetch(`/v1/journal/${day}`, { method: 'PUT', body: { body } }),
  remove: (day) => apiFetch(`/v1/journal/${day}`, { method: 'DELETE' }),
}

export const aiApi = {
  suggestions: (payload, signal) =>
    apiFetch('/v1/ai/suggestions', { method: 'POST', body: payload, signal }),
}

export const insightsApi = {
  get: (range, signal) => apiFetch(`/v1/insights${buildQuery({ range })}`, { signal }),
}

export const sessionsApi = {
  list: (signal) => apiFetch('/v1/me/sessions', { signal }),
  revoke: (sessionId) => apiFetch(`/v1/me/sessions/${sessionId}`, { method: 'DELETE' }),
}

export const exportApi = {
  download: (format, options) =>
    apiDownload(`/v1/me/export${buildQuery({ format })}`, options),
}

export const adminApi = {
  overview: (signal) => apiFetch('/v1/admin/overview', { signal }),
}

export const notificationsApi = {
  get: (signal) => apiFetch('/v1/notifications', { signal }),
  updatePreferences: (payload) =>
    apiFetch('/v1/notifications/preferences', { method: 'PATCH', body: payload }),
  subscribe: (payload) =>
    apiFetch('/v1/notifications/subscriptions', { method: 'POST', body: payload }),
  unsubscribe: (subscriptionId) =>
    apiFetch(`/v1/notifications/subscriptions/${subscriptionId}`, { method: 'DELETE' }),
}
