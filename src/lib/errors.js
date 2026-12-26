import { ApiError } from './api.js'

export function getPasswordFieldMessage(messages, t) {
  for (const msg of messages || []) {
    const low = String(msg).toLowerCase()
    if (low.includes('special') || low.includes('lowercase') || low.includes('uppercase') || low.includes('number')) {
      return t('errPasswordWeak')
    }
    if (low.includes('8') || low.includes('72') || low.includes('characters')) {
      return t('errPasswordWeak')
    }
    if (low.includes('required')) return t('errPasswordRequiredServer')
  }
  return messages?.[0] || t('errPasswordWeak')
}

export function describeApiError(err, t) {
  if (!(err instanceof ApiError)) {
    return { banner: t('errUnknown'), fieldErrors: {} }
  }

  if (err.code === 'network_error' || err.status === 0) {
    return { banner: t('errNetwork'), fieldErrors: {} }
  }

  if (err.code === 'email_taken') {
    const msg = t('errEmailTaken')
    return { banner: msg, fieldErrors: { email: msg } }
  }

  if (err.code === 'invalid_credentials') {
    return { banner: t('errInvalidCredentials'), fieldErrors: {} }
  }

  if (err.code === 'invalid_token') {
    return { banner: t('errInvalidToken'), fieldErrors: {} }
  }

  if (err.code === 'rate_limited') {
    const banner = err.retryAfter
      ? t('errRateLimited', { seconds: err.retryAfter })
      : t('errRateLimitedGeneric')
    return { banner, fieldErrors: {} }
  }

  if (err.code === 'csrf_failed') {
    return { banner: t('errCsrf'), fieldErrors: {} }
  }

  if (err.status === 403) {
    return { banner: t('errForbidden'), fieldErrors: {} }
  }

  if (err.code === 'validation_error') {
    const raw = err.fieldErrors || {}
    const mapped = {}
    for (const [field, messages] of Object.entries(raw)) {
      const list = Array.isArray(messages) ? messages : [String(messages)]
      if (field === 'password') mapped.password = getPasswordFieldMessage(list, t)
      else if (field === 'email') {
        const first = String(list[0] || '').toLowerCase()
        if (first.includes('valid')) mapped.email = t('errEmailInvalidServer')
        else if (first.includes('required')) mapped.email = t('errEmailRequiredServer')
        else mapped.email = list[0]
      } else if (field === 'name') mapped.name = list[0]
      else if (field === 'token') mapped.token = t('errTokenRequiredServer')
      else if (field === 'request') mapped._form = list[0]
      else mapped[field] = list[0]
    }
    return {
      banner: mapped._form || (Object.keys(mapped).length ? t('errFixFields') : t('errValidation')),
      fieldErrors: mapped,
    }
  }

  if (err.status >= 500) {
    return { banner: t('errServer'), fieldErrors: {} }
  }

  return { banner: err.message || t('errUnknown'), fieldErrors: {} }
}

export function focusFirstInvalid() {
  if (typeof window === 'undefined') return
  window.requestAnimationFrame(() => {
    const el = document.querySelector('[aria-invalid="true"]')
    if (el && typeof el.focus === 'function') el.focus()
  })
}
