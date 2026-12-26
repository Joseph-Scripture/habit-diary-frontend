export function diaryDayToDate(day) {
  if (typeof day !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date)
}

export function formatLongDate(day, lang) {
  const date = diaryDayToDate(day)
  if (!date) return ''
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  return new Intl.DateTimeFormat(locale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date)
}

export function formatShortDate(day, lang) {
  const date = diaryDayToDate(day)
  if (!date) return ''
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(date)
}

export function daysBetween(fromDay, toDay) {
  if (!fromDay || !toDay) return null
  const from = diaryDayToDate(fromDay)
  const to = diaryDayToDate(toDay)
  if (!from || !to) return null
  const utcFrom = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())
  const utcTo = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate())
  return Math.round((utcTo - utcFrom) / 86400000)
}

export function greetingKey(now = new Date()) {
  const hour = now.getHours()
  if (hour < 12) return 'greetingMorning'
  if (hour < 18) return 'greetingAfternoon'
  return 'greetingEvening'
}

export function initialsFor(user) {
  const name = (user?.name || '').trim()
  if (name) {
    const parts = name.split(/\s+/).filter(Boolean)
    const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : parts[0].slice(0, 2)
    return letters.toUpperCase()
  }
  const email = (user?.email || '').trim()
  return email ? email[0].toUpperCase() : '?'
}

export function displayNameFor(user) {
  const name = (user?.name || '').trim()
  if (name) return name.split(/\s+/)[0]
  const email = (user?.email || '').trim()
  return email ? email.split('@')[0] : ''
}

export function formatAmount(value) {
  if (value === null || value === undefined) return ''
  const num = Number(value)
  if (!Number.isFinite(num)) return String(value)
  return Number.isInteger(num) ? String(num) : String(Number(num.toFixed(2)))
}

const HABIT_ACCENTS = ['', 'coral', 'amber', 'sky']
const HABIT_ICONS = ['fa-bolt', 'fa-book-open', 'fa-droplet', 'fa-sun', 'fa-dumbbell', 'fa-seedling']

export function habitAccentFor(id) {
  return HABIT_ACCENTS[Math.abs(Number(id) || 0) % HABIT_ACCENTS.length]
}

export function habitIconFor(id) {
  return HABIT_ICONS[Math.abs(Number(id) || 0) % HABIT_ICONS.length]
}
