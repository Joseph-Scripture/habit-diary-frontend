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

export function formatDateTime(iso, lang) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  try {
    return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
  } catch {
    return ''
  }
}

export function weekdayLongLabel(isoDay, lang) {
  const day = Number(isoDay)
  if (!Number.isInteger(day) || day < 1 || day > 7) return ''
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  // 2024-01-01 was a Monday.
  const date = new Date(Date.UTC(2024, 0, day))
  return new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(date)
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

export function formatMonthYear(monthInput, lang) {
  const month = typeof monthInput === 'string' ? monthInput.slice(0, 7) : ''
  const date = diaryDayToDate(`${month}-01`)
  if (!date) return ''
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(date)
}

export function formatMonthShort(monthInput, lang) {
  const month = typeof monthInput === 'string' ? monthInput.slice(0, 7) : ''
  const date = diaryDayToDate(`${month}-01`)
  if (!date) return ''
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  return new Intl.DateTimeFormat(locale, { month: 'short' }).format(date)
}

export function formatMonthDay(day, lang) {
  const date = diaryDayToDate(day)
  if (!date) return ''
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' }).format(date)
}

export function formatFullDay(day, lang) {
  const date = diaryDayToDate(day)
  if (!date) return ''
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  return new Intl.DateTimeFormat(locale, { weekday: 'long', day: 'numeric', month: 'long' }).format(date)
}

export function formatLongDay(day, lang) {
  const date = diaryDayToDate(day)
  if (!date) return ''
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

export function monthOfDay(day) {
  return typeof day === 'string' && /^\d{4}-\d{2}/.test(day) ? day.slice(0, 7) : ''
}

export function addMonthsToMonth(month, delta) {
  if (!/^\d{4}-\d{2}$/.test(month)) return month
  const [year, mon] = month.split('-').map(Number)
  const index = year * 12 + (mon - 1) + delta
  const nextYear = Math.floor(index / 12)
  const nextMon = (index % 12) + 1
  return `${String(nextYear).padStart(4, '0')}-${String(nextMon).padStart(2, '0')}`
}

export function daysInMonth(month) {
  if (!/^\d{4}-\d{2}$/.test(month)) return 0
  const [year, mon] = month.split('-').map(Number)
  return new Date(Date.UTC(year, mon, 0)).getUTCDate()
}

// Offset of the 1st day of month from Monday (0) to Sunday (6).
export function monthStartOffsetMonday(month) {
  if (!/^\d{4}-\d{2}$/.test(month)) return 0
  const [year, mon] = month.split('-').map(Number)
  const day = new Date(Date.UTC(year, mon - 1, 1)).getUTCDay()
  return (day + 6) % 7
}

export function buildDay(month, dayNumber) {
  return `${month}-${String(dayNumber).padStart(2, '0')}`
}

export function addDaysToDay(day, delta) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '')) return day
  const [year, month, date] = day.split('-').map(Number)
  const dt = new Date(Date.UTC(year, month - 1, date + delta))
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`
}

export function weekdayShortLabels(lang) {
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  const formatter = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  // 2024-01-01 was a Monday.
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(Date.UTC(2024, 0, 1 + index))
    return formatter.format(date).replace('.', '')
  })
}
