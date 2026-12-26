const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/+$/, '')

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

export const authApi = {
  register: (payload) => apiFetch('/v1/auth/register', { method: 'POST', body: payload }),
  login: (payload) => apiFetch('/v1/auth/login', { method: 'POST', body: payload }),
  logout: () => apiFetch('/v1/auth/logout', { method: 'POST' }),
  me: (signal) => apiFetch('/v1/auth/me', { signal }),
  forgotPassword: (payload) => apiFetch('/v1/auth/forgot-password', { method: 'POST', body: payload }),
  resetPassword: (payload) => apiFetch('/v1/auth/reset-password', { method: 'POST', body: payload }),
}

export const todayApi = {
  get: (signal) => apiFetch('/v1/today', { signal }),
}

export const habitsApi = {
  list: (signal) => apiFetch('/v1/habits', { signal }),
  create: (payload) => apiFetch('/v1/habits', { method: 'POST', body: payload }),
}

export const checkInsApi = {
  upsert: (habitId, day, payload) =>
    apiFetch(`/v1/check-ins/${habitId}/${day}`, { method: 'PUT', body: payload }),
  remove: (habitId, day) => apiFetch(`/v1/check-ins/${habitId}/${day}`, { method: 'DELETE' }),
}

export const tasksApi = {
  update: (taskId, payload) => apiFetch(`/v1/tasks/${taskId}`, { method: 'PATCH', body: payload }),
}
