export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const PASSWORD_RULES = [
  { key: 'length', test: (v) => v.length >= 8 && v.length <= 72 },
  { key: 'lower', test: (v) => /[a-z]/.test(v) },
  { key: 'upper', test: (v) => /[A-Z]/.test(v) },
  { key: 'digit', test: (v) => /[0-9]/.test(v) },
  { key: 'special', test: (v) => /[^A-Za-z0-9\s]/.test(v) },
]

export function passwordChecks(password) {
  return PASSWORD_RULES.map((rule) => ({ key: rule.key, passed: rule.test(password || '') }))
}

export function isStrongPassword(password) {
  return PASSWORD_RULES.every((rule) => rule.test(password || ''))
}

export function validateEmail(email) {
  const value = (email || '').trim()
  if (!value) return 'required'
  if (value.length > 254) return 'tooLong'
  if (!EMAIL_RE.test(value)) return 'invalid'
  return null
}

export function validateName(name) {
  if (name == null) return null
  if (name.trim().length > 100) return 'tooLong'
  return null
}

export function validatePassword(password) {
  if (!password) return 'required'
  if (password.length > 72) return 'tooLong'
  if (!isStrongPassword(password)) return 'weak'
  return null
}

export function validateLoginPassword(password) {
  if (!password) return 'required'
  if (password.length > 72) return 'tooLong'
  return null
}
