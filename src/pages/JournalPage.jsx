import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import EmptyState from '../components/EmptyState.jsx'
import ErrorState from '../components/ErrorState.jsx'
import LanguageToggle from '../components/LanguageToggle.jsx'
import ShimmerBar from '../components/ShimmerBar.jsx'
import { Skeleton, WorkspaceSkeleton } from '../components/Skeleton.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, habitsApi, journalApi, todayApi } from '../lib/api.js'
import { describeApiError } from '../lib/errors.js'
import {
  addDaysToDay,
  addMonthsToMonth,
  buildDay,
  daysInMonth,
  formatAmount,
  formatFullDay,
  formatLongDay,
  formatMonthDay,
  formatMonthYear,
  formatShortDate,
  monthOfDay,
  monthStartOffsetMonday,
  weekdayShortLabels,
} from '../lib/format.js'
import { useI18n } from '../lib/i18n.jsx'

const MAX_BODY = 20000
const STATE_LABELS = {
  done: 'doneLabel',
  skipped: 'skippedLabel',
  missed: 'missedLabel',
  pending: 'pendingLabel',
  paused: 'pausedChip',
  future: 'futureLabel',
  before_start: 'beforeStartLabel',
}

function formatSavedTime(iso, lang) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  return new Intl.DateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(date)
}

export default function JournalPage() {
  const { t, lang } = useI18n()
  const { user, refresh } = useAuth()

  const [today, setToday] = useState(null)
  const [status, setStatus] = useState('loading')
  const [loadError, setLoadError] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)

  const [selectedDay, setSelectedDay] = useState('')
  const [viewMonth, setViewMonth] = useState('')

  const [monthEntries, setMonthEntries] = useState([])
  const [monthStatus, setMonthStatus] = useState('loading')
  const [monthError, setMonthError] = useState(null)
  const [monthReloadToken, setMonthReloadToken] = useState(0)

  const [entry, setEntry] = useState(null)
  const [body, setBody] = useState('')
  const [dirty, setDirty] = useState(false)
  const [entryStatus, setEntryStatus] = useState('loading')
  const [entryError, setEntryError] = useState(null)
  const [entryReloadToken, setEntryReloadToken] = useState(0)
  const [savedAt, setSavedAt] = useState(null)
  const [saving, setSaving] = useState(false)

  const [notice, setNotice] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [confirmBusy, setConfirmBusy] = useState(false)

  const [habitData, setHabitData] = useState(null)
  const [habitStatus, setHabitStatus] = useState('idle')
  const [habitError, setHabitError] = useState(null)
  const [habitReloadToken, setHabitReloadToken] = useState(0)

  const textareaRef = useRef(null)

  const handleUnauthorized = useCallback(() => {
    refresh().catch(() => {})
  }, [refresh])

  // Initial load: server diary day + timezone.
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for the diary day
    setStatus('loading')
    setLoadError(null)
    ;(async () => {
      try {
        const data = await todayApi.get(controller.signal)
        if (!active) return
        setToday(data)
        const diaryDay = data?.diaryDay || ''
        setSelectedDay((prev) => prev || diaryDay)
        setViewMonth((prev) => prev || monthOfDay(diaryDay))
        setStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
          return
        }
        if (!active) return
        setLoadError(err)
        setStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [reloadToken, handleUnauthorized])

  const diaryDay = today?.diaryDay || ''

  // Month entry markers.
  useEffect(() => {
    if (!viewMonth) return undefined
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for the selected month
    setMonthStatus('loading')
    setMonthError(null)
    ;(async () => {
      try {
        const result = await journalApi.listMonth(viewMonth, controller.signal)
        if (!active) return
        setMonthEntries(Array.isArray(result?.entries) ? result.entries : [])
        setMonthStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
          return
        }
        if (!active) return
        setMonthError(err)
        setMonthStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [viewMonth, monthReloadToken, handleUnauthorized])

  // Selected day entry.
  useEffect(() => {
    if (!selectedDay) return undefined
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for the selected day
    setEntryStatus('loading')
    setEntryError(null)
    setActionError(null)
    setNotice(null)
    ;(async () => {
      try {
        const result = await journalApi.get(selectedDay, controller.signal)
        if (!active) return
        const loaded = result?.entry || null
        setEntry(loaded)
        setBody(loaded?.body || '')
        setSavedAt(loaded?.updatedAt || null)
        setDirty(false)
        setEntryStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
          return
        }
        if (!active) return
        setEntryError(err)
        setEntryStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [selectedDay, entryReloadToken, handleUnauthorized])

  const focusHabit = Array.isArray(today?.habits) && today.habits.length > 0 ? today.habits[0] : null

  useEffect(() => {
    if (!focusHabit?.id || !viewMonth || status !== 'ready') {
      // oxlint-disable-next-line react/set-state-in-effect -- clear linked habit data when none applies
      setHabitData(null)
      setHabitStatus('idle')
      return undefined
    }
    const controller = new AbortController()
    let active = true
    setHabitStatus('loading')
    setHabitError(null)
    ;(async () => {
      try {
        const [progressResult, calendarResult] = await Promise.all([
          habitsApi.getProgress(focusHabit.id, { month: viewMonth, signal: controller.signal }),
          habitsApi.getCalendar(focusHabit.id, { month: viewMonth, signal: controller.signal }),
        ])
        if (!active) return
        setHabitData({ habit: focusHabit, progress: progressResult, calendar: calendarResult })
        setHabitStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
          return
        }
        if (!active) return
        setHabitError(err)
        setHabitStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [focusHabit, viewMonth, status, habitReloadToken, handleUnauthorized])

  const entriesByDay = useMemo(() => {
    const map = new Map()
    for (const item of monthEntries) map.set(item.day, item)
    return map
  }, [monthEntries])

  const sortedEntries = useMemo(
    () => [...monthEntries].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)),
    [monthEntries],
  )

  const selectDay = (day) => {
    if (!day) return
    setConfirm(null)
    setViewMonth(monthOfDay(day))
    setSelectedDay(day)
  }

  const requestDay = (day) => {
    if (!day || day === selectedDay) return
    if (dirty) {
      setConfirm({ kind: 'discard', nextDay: day })
      return
    }
    selectDay(day)
  }

  const runSelectDay = (day) => {
    if (!day) return
    setConfirm(null)
    setViewMonth(monthOfDay(day))
    setSelectedDay(day)
  }

  const updateMonthEntry = (day, updatedAt) => {
    if (!day) return
    setMonthEntries((prev) => {
      if (!updatedAt) return prev.filter((item) => item.day !== day)
      const existing = prev.find((item) => item.day === day)
      if (existing) {
        return prev.map((item) => (item.day === day ? { ...item, updatedAt } : item))
      }
      return [...prev, { day, updatedAt }]
    })
  }

  const handleSave = async () => {
    if (saving || entryStatus !== 'ready') return
    setActionError(null)
    setNotice(null)
    if (body.length > MAX_BODY) {
      setActionError(new ApiError({ status: 422, code: 'validation_error', message: 'Body too long', fieldErrors: { body: [t('errBodyTooLong')] } }))
      return
    }
    setSaving(true)
    try {
      const result = await journalApi.save(selectedDay, body)
      const saved = result?.entry || null
      setEntry(saved)
      setSavedAt(saved?.updatedAt || null)
      setDirty(false)
      if (saved) {
        updateMonthEntry(selectedDay, saved.updatedAt)
        setNotice({ key: 'journalSavedToast', vars: {} })
      } else {
        setBody('')
        updateMonthEntry(selectedDay, null)
        setNotice({ key: 'journalClearedToast', vars: {} })
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleUnauthorized()
        return
      }
      const described = describeApiError(err, t)
      if (described.fieldErrors?.body) {
        setActionError(new ApiError({ status: 422, code: 'validation_error', message: 'Body error', fieldErrors: { body: [described.fieldErrors.body] } }))
      } else {
        setActionError(err)
      }
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteRequest = () => {
    if (saving) return
    setActionError(null)
    setNotice(null)
    if (!entry && body.trim() === '') return
    if (!entry) {
      setBody('')
      setDirty(false)
      return
    }
    setConfirm({ kind: 'delete' })
  }

  const runDelete = async () => {
    if (confirmBusy) return
    setConfirmBusy(true)
    setActionError(null)
    try {
      await journalApi.remove(selectedDay)
      setEntry(null)
      setBody('')
      setDirty(false)
      setSavedAt(null)
      updateMonthEntry(selectedDay, null)
      setConfirm(null)
      setNotice({ key: 'journalDeletedToast', vars: {} })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleUnauthorized()
        return
      }
      if (err instanceof ApiError && err.status === 404) {
        setEntry(null)
        setBody('')
        setDirty(false)
        setSavedAt(null)
        updateMonthEntry(selectedDay, null)
        setConfirm(null)
        setNotice({ key: 'journalDeletedToast', vars: {} })
        return
      }
      setConfirm(null)
      setActionError(err)
    } finally {
      setConfirmBusy(false)
    }
  }

  const handleConfirm = async () => {
    if (!confirm) return
    if (confirm.kind === 'discard') {
      const nextDay = confirm.nextDay
      setConfirm(null)
      setDirty(false)
      runSelectDay(nextDay)
      return
    }
    await runDelete()
  }

  const onKeyDown = (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
      event.preventDefault()
      if (dirty) handleSave()
    }
  }

  // Warn on browser unload when there are unsaved changes.
  useEffect(() => {
    if (!dirty) return undefined
    const handler = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  if (status === 'loading') {
    return <WorkspaceSkeleton label={t('loadingJournal')} variant="grid" />
  }

  if (status === 'error' || !today) {
    return (
      <div className="page workspace-page">
        <ErrorState
          title={t('errorLoadJournal')}
          message={loadError ? describeApiError(loadError, t).banner : t('errUnknown')}
          onRetry={() => setReloadToken((value) => value + 1)}
        />
      </div>
    )
  }

  const actionMessage = actionError ? describeApiError(actionError, t).banner : null
  const bodyFieldError = actionError instanceof ApiError ? describeApiError(actionError, t).fieldErrors?.body : null
  const isToday = selectedDay === diaryDay
  const canGoNext = selectedDay < diaryDay
  const canGoPrev = Boolean(selectedDay)
  const saveStatus = saving
    ? t('journalStatusSaving')
    : dirty
      ? t('journalStatusUnsaved')
      : entry
        ? t('journalStatusSaved', { time: formatSavedTime(savedAt, lang) })
        : t('journalStatusEmpty')
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  const timezone = today.timezone || user?.timezone || ''

  return (
    <div className="page workspace-page journal-page">
      <ShimmerBar active={saving || confirmBusy} />

      <header className="page-topbar journal-topbar">
        <div>
          <p className="eyebrow">
            <i className="fa-solid fa-clock" aria-hidden="true" />
            <span>{t('journalEyebrow', { timezone })}</span>
          </p>
          <h1>{t('journalTitle')}</h1>
          <p className="sub">{t('journalSubtitle')}</p>
        </div>
        <div className="top-actions journal-nav">
          <span className="desktop-only">
            <LanguageToggle />
          </span>
          <button
            type="button"
            className="icon-btn"
            aria-label={t('journalPrevDay')}
            title={t('journalPrevDay')}
            disabled={!canGoPrev}
            onClick={() => requestDay(addDaysToDay(selectedDay, -1))}
          >
            <i className="fa-solid fa-chevron-left" aria-hidden="true" />
          </button>
          <button
            type="button"
            className="btn btn-sm journal-day-btn"
            aria-label={t('journalSelectedDayAria', { date: formatLongDay(selectedDay, lang) })}
            title={isToday ? t('journalToday') : t('journalJumpToday')}
            onClick={() => requestDay(diaryDay)}
          >
            <i className="fa-solid fa-calendar-days" aria-hidden="true" />
            <span>{formatLongDay(selectedDay, lang)}</span>
          </button>
          <button
            type="button"
            className="icon-btn"
            aria-label={t('journalNextDay')}
            title={t('journalNextDay')}
            disabled={!canGoNext}
            onClick={() => requestDay(addDaysToDay(selectedDay, 1))}
          >
            <i className="fa-solid fa-chevron-right" aria-hidden="true" />
          </button>
        </div>
      </header>

      {notice ? (
        <Alert variant="success" onDismiss={() => setNotice(null)} dismissLabel={t('dismiss')}>
          {t(notice.key, notice.vars)}
        </Alert>
      ) : null}
      {actionMessage ? (
        <Alert variant="error" title={t('errorSummary')} onDismiss={() => setActionError(null)} dismissLabel={t('dismiss')}>
          {actionMessage}
        </Alert>
      ) : null}

      <div className="journal-layout">
        <div className="stack-lg">
          <section className="card" aria-labelledby="journal-editor-heading">
            <div className="journal-entry-head">
              <div>
                <h2 id="journal-editor-heading" className="journal-entry-date">
                  {formatFullDay(selectedDay, lang)}
                </h2>
                <p className="journal-entry-sub">
                  {isToday
                    ? t('journalTodaySub')
                    : t('journalPastSub', { date: formatLongDay(selectedDay, lang) })}
                </p>
              </div>
              <span
                className={`journal-save-status ${dirty ? 'is-dirty' : ''}`}
                role="status"
                aria-live="polite"
              >
                <i
                  className={`fa-solid ${
                    saving ? 'fa-circle-notch fa-spin' : dirty ? 'fa-pen' : entry ? 'fa-circle-check' : 'fa-feather'
                  }`}
                  aria-hidden="true"
                />
                <span>{saveStatus}</span>
              </span>
            </div>

            {entryError ? (
              <Alert variant="error" title={t('errorSummary')}>
                <p>{describeApiError(entryError, t).banner}</p>
                <Button
                  variant="secondary"
                  className="btn-sm"
                  icon="fa-rotate-right"
                  style={{ marginTop: 8 }}
                  onClick={() => setEntryReloadToken((value) => value + 1)}
                >
                  {t('retry')}
                </Button>
              </Alert>
            ) : entryStatus === 'loading' ? (
              <div className="stack" aria-hidden="true">
                <Skeleton w="100%" h={18} />
                <Skeleton w="94%" h={18} />
                <Skeleton w="88%" h={18} />
                <Skeleton w="60%" h={18} />
                <div style={{ height: 140 }} />
              </div>
            ) : (
              <>
                <label className="sr-only" htmlFor="journal-body">
                  {t('journalBodyLabel', { date: formatFullDay(selectedDay, lang) })}
                </label>
                <textarea
                  id="journal-body"
                  ref={textareaRef}
                  className="journal-textarea"
                  value={body}
                  maxLength={MAX_BODY}
                  placeholder={t('journalPlaceholder')}
                  aria-invalid={bodyFieldError ? 'true' : undefined}
                  aria-describedby={bodyFieldError ? 'journal-body-error' : 'journal-body-hint'}
                  disabled={saving}
                  onChange={(event) => {
                    setBody(event.target.value)
                    setDirty(true)
                    setActionError(null)
                  }}
                  onKeyDown={onKeyDown}
                />
                {bodyFieldError ? (
                  <p id="journal-body-error" className="field-error" role="alert">
                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                    <span>{bodyFieldError}</span>
                  </p>
                ) : null}
                <div className="journal-toolbar">
                  <div className="journal-meta" id="journal-body-hint">
                    <i className="fa-solid fa-lock" aria-hidden="true" />
                    <span>
                      {t('journalCharCount', {
                        count: body.length.toLocaleString(locale),
                        max: MAX_BODY.toLocaleString(locale),
                      })}
                    </span>
                  </div>
                  <div className="journal-save-row">
                    <Button
                      variant="danger"
                      className="btn-sm"
                      icon="fa-trash-can"
                      disabled={saving || (!entry && body.trim() === '') || entryStatus !== 'ready'}
                      onClick={handleDeleteRequest}
                    >
                      {t('journalDeleteEntry')}
                    </Button>
                    <Button
                      className="btn-sm"
                      icon="fa-check"
                      loading={saving}
                      loadingText={t('journalSaving')}
                      disabled={!dirty || entryStatus !== 'ready'}
                      onClick={handleSave}
                    >
                      {t('journalSaveEntry')}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </section>

          <section className="card" aria-labelledby="journal-calendar-heading">
            <div className="card-head">
              <div>
                <h2 id="journal-calendar-heading">{formatMonthYear(viewMonth, lang)}</h2>
                <p className="card-sub">{t('journalEntriesThisMonth', { count: monthEntries.length })}</p>
              </div>
              <div className="journal-cal-nav">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={t('journalPrevMonth')}
                  title={t('journalPrevMonth')}
                  onClick={() => setViewMonth((month) => addMonthsToMonth(month, -1))}
                >
                  <i className="fa-solid fa-chevron-left" aria-hidden="true" />
                </button>
                <span className="calendar-month-label">{formatMonthYear(viewMonth, lang)}</span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={t('journalNextMonth')}
                  title={t('journalNextMonth')}
                  onClick={() => setViewMonth((month) => addMonthsToMonth(month, 1))}
                >
                  <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                </button>
              </div>
            </div>

            {monthStatus === 'error' ? (
              <Alert variant="error" title={t('errorLoadJournalMonth')}>
                <p>{monthError ? describeApiError(monthError, t).banner : t('errUnknown')}</p>
                <Button
                  variant="secondary"
                  className="btn-sm"
                  icon="fa-rotate-right"
                  style={{ marginTop: 8 }}
                  onClick={() => setMonthReloadToken((value) => value + 1)}
                >
                  {t('retry')}
                </Button>
              </Alert>
            ) : (
              <>
                <div className="journal-cal-head" aria-hidden="true">
                  {weekdayShortLabels(lang).map((label, index) => (
                    <span key={`${label}-${index}`}>{label}</span>
                  ))}
                </div>
                <JournalCalendar
                  month={viewMonth}
                  entriesByDay={entriesByDay}
                  selectedDay={selectedDay}
                  diaryDay={diaryDay}
                  lang={lang}
                  loading={monthStatus === 'loading' && monthEntries.length === 0}
                  onSelectDay={requestDay}
                />
                <div className="journal-privacy">
                  {sortedEntries.length === 0 ? (
                    <p className="journal-empty">{t('journalMonthEmpty')}</p>
                  ) : (
                    <ul className="journal-side-list" aria-label={t('journalEntriesListLabel')}>
                      {sortedEntries.map((item) => (
                        <li key={item.day}>
                          <button
                            type="button"
                            className={`journal-side-day ${item.day === selectedDay ? 'active' : ''}`}
                            onClick={() => requestDay(item.day)}
                          >
                            <span>
                              <i className="fa-solid fa-feather-pointed" aria-hidden="true" />{' '}
                              {formatMonthDay(item.day, lang)}
                            </span>
                            <span>
                              {item.day === diaryDay ? t('journalToday') : t('journalSavedLabel')}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="card" aria-labelledby="journal-habit-heading">
            <div className="card-head card-head-between">
              <h2 id="journal-habit-heading">{t('journalHabitTitle')}</h2>
              {habitData?.habit ? (
                <Link className="text-link" to={`/habits/${habitData.habit.id}`}>
                  {habitData.habit.title}
                </Link>
              ) : null}
            </div>

            {status === 'ready' && !focusHabit ? (
              <EmptyState
                icon="fa-list-check"
                title={t('journalHabitEmptyTitle')}
                body={t('journalHabitEmptyBody')}
                action={
                  <Link className="btn btn-secondary btn-sm" to="/habits">
                    {t('navHabits')}
                  </Link>
                }
              />
            ) : habitStatus === 'error' ? (
              <Alert variant="error" title={t('errorLoadJournalHabit')}>
                <p>{habitError ? describeApiError(habitError, t).banner : t('errUnknown')}</p>
                <Button
                  variant="secondary"
                  className="btn-sm"
                  icon="fa-rotate-right"
                  style={{ marginTop: 8 }}
                  onClick={() => setHabitReloadToken((value) => value + 1)}
                >
                  {t('retry')}
                </Button>
              </Alert>
            ) : habitData?.progress ? (
              <>
                <div className="streak-row">
                  <div className="streak-flame" aria-hidden="true">
                    <i className="fa-solid fa-fire" />
                  </div>
                  <div className="streak-copy">
                    <strong>
                      {t(
                        habitData.progress.streak?.unit === 'weeks'
                          ? 'habitStreakWeeks'
                          : 'habitStreakDays',
                        { count: habitData.progress.streak?.current ?? 0 },
                      )}
                    </strong>
                    <span>
                      {habitData.habit.currentSchedule?.timesPerWeek === 7
                        ? t('dailyChip')
                        : habitData.habit.currentSchedule
                          ? t('timesPerWeekChip', { count: habitData.habit.currentSchedule.timesPerWeek })
                          : t('habitNoSchedule')}
                      {habitData.habit.currentSchedule?.targetAmount !== null &&
                      habitData.habit.currentSchedule?.targetAmount !== undefined
                        ? ` · ${t('habitTargetChip', {
                            amount: formatAmount(habitData.habit.currentSchedule.targetAmount),
                            unit: habitData.habit.currentSchedule.unit || '',
                          })}`
                        : ''}
                    </span>
                  </div>
                </div>
                <div className="stat-grid">
                  <div className="stat">
                    <strong>{habitData.progress.month?.done ?? 0}</strong>
                    <span>{t('doneLabel')}</span>
                  </div>
                  <div className="stat">
                    <strong>{habitData.progress.month?.skipped ?? 0}</strong>
                    <span>{t('skippedLabel')}</span>
                  </div>
                  <div className="stat">
                    <strong>{habitData.progress.month?.missed ?? 0}</strong>
                    <span>{t('missedLabel')}</span>
                  </div>
                  <div className="stat">
                    <strong>{habitData.progress.month?.pending ?? 0}</strong>
                    <span>{t('pendingLabel')}</span>
                  </div>
                </div>
                <div className="card-head" style={{ marginBottom: 4 }}>
                  <h3>{formatMonthYear(viewMonth, lang)}</h3>
                  <span className="chip">
                    {t('habitCalendarSummary', {
                      done: habitData.progress.month?.covered ?? 0,
                      expected: habitData.progress.month?.expected ?? 0,
                    })}
                  </span>
                </div>
                <JournalHabitMiniCalendar
                  month={viewMonth}
                  days={habitData.calendar?.days || []}
                  lang={lang}
                />
              </>
            ) : (
              <div className="stack" aria-hidden="true">
                <Skeleton w="50%" h={22} />
                <Skeleton w="100%" h={54} r={10} />
                <Skeleton w="100%" h={130} r={10} />
              </div>
            )}
          </section>

          <section className="card" aria-labelledby="journal-prefs-heading">
            <div className="card-head card-head-between">
              <h2 id="journal-prefs-heading">{t('journalPrefsTitle')}</h2>
              <Link className="text-link" to="/settings">
                {t('edit')}
              </Link>
            </div>
            <div className="pref-row">
              <div>
                <div className="pref-label">{t('journalPrefEmail')}</div>
                <div className="pref-value">{user?.email}</div>
              </div>
              <span className="chip">{t('journalLocked')}</span>
            </div>
            <div className="pref-row">
              <div>
                <div className="pref-label">{t('journalPrefTimezone')}</div>
                <div className="pref-value">{timezone}</div>
              </div>
              <span className="chip chip-green">{t('journalValid')}</span>
            </div>
            <div className="pref-row">
              <div>
                <div className="pref-label">{t('journalPrefLanguage')}</div>
                <div className="pref-value">{lang === 'fr' ? 'Français' : 'English'}</div>
              </div>
              <Link className="btn btn-secondary btn-sm" to="/settings">
                {t('journalChange')}
              </Link>
            </div>
          </section>

          <section className="card" aria-labelledby="journal-privacy-heading">
            <div className="card-head">
              <h2 id="journal-privacy-heading">{t('journalPrivacyTitle')}</h2>
            </div>
            <p className="privacy-note" style={{ marginTop: 0 }}>
              <i className="fa-solid fa-lock" aria-hidden="true" />
              <span>{t('journalPrivacyBody')}</span>
            </p>
            <p className="privacy-note">
              <i className="fa-solid fa-clock" aria-hidden="true" />
              <span>{t('journalRolloverNote')}</span>
            </p>
          </section>
        </div>
      </div>

      {confirm?.kind === 'delete' ? (
        <ConfirmDialog
          title={t('journalDeleteConfirmTitle')}
          message={t('journalDeleteConfirmBody', { date: formatLongDay(selectedDay, lang) })}
          confirmLabel={t('journalDeleteEntry')}
          cancelLabel={t('cancel')}
          loadingText={t('deleting')}
          danger
          loading={confirmBusy}
          onConfirm={handleConfirm}
          onClose={() => {
            if (!confirmBusy) setConfirm(null)
          }}
        />
      ) : null}

      {confirm?.kind === 'discard' ? (
        <ConfirmDialog
          title={t('journalDiscardTitle')}
          message={t('journalDiscardBody')}
          confirmLabel={t('journalDiscardConfirm')}
          cancelLabel={t('cancel')}
          loadingText={t('saving')}
          danger
          onConfirm={handleConfirm}
          onClose={() => setConfirm(null)}
        />
      ) : null}
    </div>
  )
}

function JournalCalendar({ month, entriesByDay, selectedDay, diaryDay, lang, loading, onSelectDay }) {
  const { t } = useI18n()
  if (!month) return null
  if (loading) {
    return (
      <div className="journal-day-grid" aria-hidden="true">
        {Array.from({ length: 35 }).map((_, index) => (
          <Skeleton key={index} w="100%" h={44} r={10} />
        ))}
      </div>
    )
  }

  const total = daysInMonth(month)
  const offset = monthStartOffsetMonday(month)
  const cellCount = Math.ceil((offset + total) / 7) * 7
  const prevMonth = addMonthsToMonth(month, -1)
  const prevTotal = daysInMonth(prevMonth)
  const cells = []

  for (let i = 0; i < offset; i += 1) {
    const dayNum = prevTotal - offset + 1 + i
    cells.push(
      <span key={`prev-${i}`} className="journal-day is-outside" aria-hidden="true">
        {dayNum}
      </span>,
    )
  }

  for (let dayNum = 1; dayNum <= total; dayNum += 1) {
    const day = buildDay(month, dayNum)
    const hasEntry = entriesByDay.has(day)
    const selected = day === selectedDay
    const isToday = day === diaryDay
    const future = day > diaryDay
    const dateLabel = formatFullDay(day, lang)
    const ariaLabel = `${dateLabel}${hasEntry ? ` · ${t('journalDayHasEntry')}` : ''}`
    cells.push(
      <button
        key={day}
        type="button"
        className={`journal-day ${hasEntry ? 'has-entry' : ''} ${selected ? 'selected' : ''} ${isToday ? 'is-today' : ''}`}
        aria-label={ariaLabel}
        aria-pressed={selected}
        aria-current={isToday ? 'date' : undefined}
        disabled={future}
        onClick={() => onSelectDay(day)}
      >
        <span>{dayNum}</span>
        {hasEntry ? <span className="journal-day-dot" aria-hidden="true" /> : null}
      </button>,
    )
  }

  const trailing = cellCount - offset - total
  for (let i = 1; i <= trailing; i += 1) {
    cells.push(
      <span key={`next-${i}`} className="journal-day is-outside" aria-hidden="true">
        {i}
      </span>,
    )
  }

  return (
    <div className="journal-day-grid" role="grid" aria-label={t('journalCalendarLabel', { month: formatMonthYear(month, lang) })}>
      {cells}
    </div>
  )
}

function JournalHabitMiniCalendar({ month, days, lang }) {
  const { t } = useI18n()
  const total = daysInMonth(month)
  const offset = monthStartOffsetMonday(month)
  const dayMap = new Map(days.map((item) => [item.day, item]))
  const cells = []
  for (let i = 0; i < offset; i += 1) {
    cells.push(<span key={`blank-${i}`} className="cal-cell before" aria-hidden="true" />)
  }
  for (let dayNum = 1; dayNum <= total; dayNum += 1) {
    const day = buildDay(month, dayNum)
    const info = dayMap.get(day)
    const state = info?.state || 'future'
    const stateLabel = t(STATE_LABELS[state] || 'pendingLabel')
    cells.push(
      <span
        key={day}
        className={`cal-cell ${state}`}
        role="img"
        aria-label={`${formatShortDate(day, lang)} — ${stateLabel}`}
        title={`${formatShortDate(day, lang)} — ${stateLabel}`}
      >
        {dayNum}
      </span>,
    )
  }
  return (
    <div className="cal-grid" role="grid" aria-label={t('habitCalendarLabel', { month: formatMonthYear(month, lang) })}>
      {cells}
    </div>
  )
}
