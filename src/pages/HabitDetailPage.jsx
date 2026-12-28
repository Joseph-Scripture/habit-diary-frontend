import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import ErrorState from '../components/ErrorState.jsx'
import LanguageToggle from '../components/LanguageToggle.jsx'
import Modal from '../components/Modal.jsx'
import SegmentedControl from '../components/SegmentedControl.jsx'
import ShimmerBar from '../components/ShimmerBar.jsx'
import { Skeleton, WorkspaceSkeleton } from '../components/Skeleton.jsx'
import TextField from '../components/TextField.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, checkInsApi, habitsApi, todayApi } from '../lib/api.js'
import { describeApiError, focusFirstInvalid } from '../lib/errors.js'
import {
  addDaysToDay,
  addMonthsToMonth,
  buildDay,
  daysInMonth,
  formatAmount,
  formatLongDay,
  formatMonthYear,
  formatShortDate,
  habitAccentFor,
  habitIconFor,
  monthOfDay,
  monthStartOffsetMonday,
  weekdayShortLabels,
} from '../lib/format.js'
import { useI18n } from '../lib/i18n.jsx'

const TIMES_OPTIONS = [1, 2, 3, 4, 5, 6, 7]
const SKIP_OPTIONS = Array.from({ length: 16 }, (_, i) => i)

const STATE_KEYS = {
  done: 'doneLabel',
  skipped: 'skippedLabel',
  missed: 'missedLabel',
  pending: 'pendingLabel',
  paused: 'pausedChip',
  future: 'futureLabel',
  before_start: 'beforeStartLabel',
  archived: 'habitArchivedLabel',
}

export default function HabitDetailPage() {
  const { habitId } = useParams()
  const navigate = useNavigate()
  const { t, lang } = useI18n()
  const { refresh } = useAuth()

  const [habit, setHabit] = useState(null)
  const [today, setToday] = useState(null)
  const [status, setStatus] = useState('loading')
  const [loadError, setLoadError] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [viewMonth, setViewMonth] = useState('')
  const [progress, setProgress] = useState(null)
  const [calendar, setCalendar] = useState(null)
  const [monthStatus, setMonthStatus] = useState('loading')
  const [monthError, setMonthError] = useState(null)
  const [monthReloadToken, setMonthReloadToken] = useState(0)
  const [notice, setNotice] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [pendingAction, setPendingAction] = useState(null)
  const [pendingMonths, setPendingMonths] = useState({})
  const [modal, setModal] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [confirmBusy, setConfirmBusy] = useState(false)
  const [selectedDay, setSelectedDay] = useState(null)
  const [scheduleBusy, setScheduleBusy] = useState(false)
  const loadedHabitIdRef = useRef(null)

  const handleUnauthorized = useCallback(() => {
    refresh().catch(() => {})
  }, [refresh])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    const isInitial = loadedHabitIdRef.current !== habitId
    if (isInitial) {
      setStatus('loading')
      setLoadError(null)
    }
    ;(async () => {
      try {
        const [habitResult, todayData] = await Promise.all([
          habitsApi.get(habitId, controller.signal),
          todayApi.get(controller.signal),
        ])
        if (!active) return
        loadedHabitIdRef.current = habitId
        setHabit(habitResult?.habit ?? null)
        setToday(todayData)
        const diaryDay = todayData?.diaryDay || ''
        if (diaryDay) setViewMonth((prev) => prev || monthOfDay(diaryDay))
        setStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
          return
        }
        if (!active) return
        if (loadedHabitIdRef.current === habitId) {
          setActionError(err)
          return
        }
        setLoadError(err)
        setStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [habitId, reloadToken, handleUnauthorized])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    if (!viewMonth) return () => { active = false }
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for the calendar month
    setMonthStatus('loading')
    setMonthError(null)
    ;(async () => {
      try {
        const [progressData, calendarData] = await Promise.all([
          habitsApi.getProgress(habitId, { month: viewMonth, signal: controller.signal }),
          habitsApi.getCalendar(habitId, { month: viewMonth, signal: controller.signal }),
        ])
        if (!active) return
        setProgress(progressData)
        setCalendar(calendarData)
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
  }, [habitId, viewMonth, monthReloadToken, reloadToken, handleUnauthorized])

  const diaryDay = today?.diaryDay || ''
  const currentMonth = monthOfDay(diaryDay)
  const archived = Boolean(habit?.archivedAt)
  const currentSchedule = habit?.currentSchedule || null
  const paused = Boolean(currentSchedule?.paused)
  const measurable = currentSchedule?.targetAmount !== null && currentSchedule?.targetAmount !== undefined
  const schedules = useMemo(() => (Array.isArray(habit?.schedules) ? habit.schedules : []), [habit])
  const startDay = useMemo(() => {
    if (schedules.length === 0) return ''
    return [...schedules].sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? -1 : 1))[0].effectiveFrom
  }, [schedules])

  const reloadAll = useCallback(() => {
    setReloadToken((value) => value + 1)
  }, [])

  const openBackfill = (day) => {
    setSelectedDay(day)
    setModal({ type: 'backfill', day })
  }

  const togglePause = async () => {
    if (!habit || !currentSchedule || !diaryDay || pendingAction) return
    const nextPaused = !currentSchedule.paused
    const previous = habit
    const hasTodayVersion = schedules.some((schedule) => schedule.effectiveFrom === diaryDay)
    setActionError(null)
    setNotice(null)
    setPendingAction('pause')
    setHabit((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        currentSchedule: { ...currentSchedule, paused: nextPaused },
        schedules: hasTodayVersion
          ? prev.schedules.map((schedule) =>
              schedule.effectiveFrom === diaryDay ? { ...schedule, paused: nextPaused } : schedule,
            )
          : prev.schedules,
      }
    })
    try {
      if (hasTodayVersion) {
        await habitsApi.updateSchedule(habit.id, diaryDay, { paused: nextPaused })
      } else {
        const payload = {
          effectiveFrom: diaryDay,
          timesPerWeek: currentSchedule.timesPerWeek,
          skipsPerMonth: currentSchedule.skipsPerMonth,
          paused: nextPaused,
        }
        if (measurable) payload.targetAmount = currentSchedule.targetAmount
        await habitsApi.addSchedule(habit.id, payload)
      }
      setNotice({ key: nextPaused ? 'habitPausedToast' : 'habitResumedToast', vars: {} })
      reloadAll()
    } catch (err) {
      setHabit(previous)
      if (err instanceof ApiError && err.status === 401) handleUnauthorized()
      else setActionError(err)
    } finally {
      setPendingAction(null)
    }
  }

  const toggleMonth = async (month) => {
    if (!habit || pendingMonths[month.id] || archived) return
    const nextCompleted = !month.completedAt
    const rollback = { completedAt: month.completedAt, updatedAt: month.updatedAt }
    setActionError(null)
    setNotice(null)
    setPendingMonths((prev) => ({ ...prev, [month.id]: true }))
    setHabit((prev) =>
      prev
        ? {
            ...prev,
            months: prev.months.map((item) =>
              item.id === month.id
                ? { ...item, completedAt: nextCompleted ? item.updatedAt || 'optimistic' : null }
                : item,
            ),
          }
        : prev,
    )
    try {
      const result = await habitsApi.updateMonth(habit.id, month.id, { completed: nextCompleted })
      const updated = result?.month
      if (updated) {
        setHabit((prev) =>
          prev
            ? {
                ...prev,
                months: prev.months.map((item) => (item.id === month.id ? { ...item, ...updated } : item)),
              }
            : prev,
        )
      }
      setNotice({
        key: nextCompleted ? 'habitPlanCompletedToast' : 'habitPlanReopenedToast',
        vars: { month: formatMonthYear(month.month, lang) },
      })
    } catch (err) {
      setHabit((prev) =>
        prev
          ? {
              ...prev,
              months: prev.months.map((item) => (item.id === month.id ? { ...item, ...rollback } : item)),
            }
          : prev,
      )
      if (err instanceof ApiError && err.status === 401) handleUnauthorized()
      else setActionError(err)
    } finally {
      setPendingMonths((prev) => {
        const next = { ...prev }
        delete next[month.id]
        return next
      })
    }
  }

  const handleMonthUpdated = (updated) => {
    setModal(null)
    setActionError(null)
    if (updated) {
      setHabit((prev) =>
        prev
          ? {
              ...prev,
              months: prev.months.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)),
            }
          : prev,
      )
      setNotice({ key: 'habitPlanSavedToast', vars: { month: formatMonthYear(updated.month, lang) } })
    }
  }

  const handleRenamed = (updated) => {
    setModal(null)
    setActionError(null)
    if (updated) {
      setHabit((prev) => (prev ? { ...prev, ...updated } : prev))
      setNotice({ key: 'habitRenamedToast', vars: { title: updated.title } })
    }
  }

  const handleScheduleSaved = (key, vars = {}) => {
    setActionError(null)
    setNotice({ key, vars })
    reloadAll()
  }

  const handleBackfillSaved = ({ day, cleared }) => {
    setModal(null)
    setSelectedDay(null)
    setActionError(null)
    const date = formatLongDay(day, lang)
    setNotice({
      key: cleared ? 'backfillClearedToast' : 'backfillSavedToast',
      vars: { date },
    })
    reloadAll()
  }

  const runConfirm = async () => {
    if (!confirm || confirmBusy || !habit) return
    setConfirmBusy(true)
    setActionError(null)
    try {
      if (confirm.kind === 'delete') {
        await habitsApi.remove(habit.id)
        setConfirm(null)
        navigate('/habits', { replace: true })
        return
      }
      const nextArchived = confirm.kind === 'archive'
      const result = await habitsApi.update(habit.id, { archived: nextArchived })
      if (result?.habit) setHabit((prev) => ({ ...prev, ...result.habit }))
      setNotice({
        key: nextArchived ? 'habitArchivedToast' : 'habitUnarchivedToast',
        vars: { title: habit.title },
      })
      setConfirm(null)
      reloadAll()
    } catch (err) {
      setConfirm(null)
      if (err instanceof ApiError && err.status === 401) handleUnauthorized()
      else setActionError(err)
    } finally {
      setConfirmBusy(false)
    }
  }

  if (status === 'loading') {
    return <WorkspaceSkeleton label={t('loadingHabit')} variant="detail" />
  }

  if (status === 'error' || !habit || !today) {
    return (
      <div className="page workspace-page">
        <Link className="back-line" to="/habits">
          <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          {t('habitDetailBack')}
        </Link>
        <ErrorState
          title={t('errorLoadHabit')}
          message={loadError ? describeApiError(loadError, t).banner : t('errUnknown')}
          onRetry={reloadAll}
        />
      </div>
    )
  }

  const actionMessage = actionError ? describeApiError(actionError, t).banner : null
  const months = [...(habit.months || [])].sort((a, b) => (a.month < b.month ? -1 : a.month > b.month ? 1 : 0))
  const doneMonths = months.filter((month) => month.completedAt).length
  const dayMap = new Map((calendar?.days || []).map((day) => [day.day, day]))
  const progressMonth = progress?.month || null
  const calendarPending = monthStatus === 'loading'

  return (
    <div className="page workspace-page habit-detail-page">
      <ShimmerBar active={Boolean(pendingAction) || confirmBusy || scheduleBusy || monthStatus === 'loading'} />
      <Link className="back-line" to="/habits">
        <i className="fa-solid fa-arrow-left" aria-hidden="true" />
        {t('habitDetailBack')}
      </Link>

      <header className="page-topbar detail-topbar">
        <div className="detail-head-main">
          <div className={`detail-icon ${habitAccentFor(habit.id)}`} aria-hidden="true">
            <i className={`fa-solid ${habitIconFor(habit.id)}`} />
          </div>
          <div className="detail-copy">
            <div className="detail-title">
              <h1>{habit.title}</h1>
              {archived ? (
                <span className="chip">{t('habitArchivedLabel')}</span>
              ) : paused ? (
                <span className="chip chip-amber">{t('habitPausedChip')}</span>
              ) : (
                <span className="chip chip-green">{t('habitActiveLabel')}</span>
              )}
              {currentSchedule ? (
                <span className="chip">
                  {currentSchedule.timesPerWeek === 7
                    ? t('dailyChip')
                    : t('timesPerWeekChip', { count: currentSchedule.timesPerWeek })}
                </span>
              ) : null}
              {measurable ? (
                <span className="chip">
                  {t('habitTargetChip', {
                    amount: formatAmount(currentSchedule.targetAmount),
                    unit: currentSchedule.unit || '',
                  })}
                </span>
              ) : null}
            </div>
            {habit.goal ? (
              <Link className="goal-link" to={`/goals/${habit.goal.id}`}>
                <i className="fa-solid fa-bullseye" aria-hidden="true" />
                {habit.goal.title}
              </Link>
            ) : (
              <p className="sub">{t('habitGoalNone')}</p>
            )}
          </div>
        </div>
        <div className="top-actions">
          <span className="desktop-only">
            <LanguageToggle />
          </span>
          <button
            type="button"
            className="icon-btn"
            aria-label={t('habitEditTitleAria', { title: habit.title })}
            title={t('habitRename')}
            onClick={() => setModal({ type: 'rename' })}
          >
            <i className="fa-solid fa-pen" aria-hidden="true" />
          </button>
          {!archived ? (
            <Button
              variant="secondary"
              icon={paused ? 'fa-play' : 'fa-pause'}
              loading={pendingAction === 'pause'}
              loadingText={t('saving')}
              disabled={Boolean(pendingAction)}
              onClick={togglePause}
            >
              {paused ? t('habitResume') : t('habitPause')}
            </Button>
          ) : null}
          <button
            type="button"
            className="icon-btn"
            aria-label={archived ? t('habitUnarchive') : t('habitArchive')}
            title={archived ? t('habitUnarchive') : t('habitArchive')}
            disabled={confirmBusy}
            onClick={() => setConfirm({ kind: archived ? 'unarchive' : 'archive' })}
          >
            <i className={`fa-solid ${archived ? 'fa-rotate-left' : 'fa-box-archive'}`} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="icon-btn icon-btn-danger"
            aria-label={t('habitDelete')}
            title={t('habitDelete')}
            disabled={confirmBusy}
            onClick={() => setConfirm({ kind: 'delete' })}
          >
            <i className="fa-solid fa-trash-can" aria-hidden="true" />
          </button>
        </div>
      </header>

      {notice ? (
        <Alert variant="success" onDismiss={() => setNotice(null)} dismissLabel={t('dismiss')}>
          {t(notice.key, notice.vars)}
        </Alert>
      ) : null}
      {actionMessage ? (
        <Alert
          variant="error"
          title={t('errorSummary')}
          onDismiss={() => setActionError(null)}
          dismissLabel={t('dismiss')}
        >
          {actionMessage}
        </Alert>
      ) : null}
      {archived ? (
        <Alert variant="info">
          <span>{t('habitArchivedNotice')}</span>
        </Alert>
      ) : null}

      {monthStatus === 'error' ? (
        <div style={{ marginBottom: 14 }}>
          <ErrorState
            title={t('errorLoadHabitData')}
            message={monthError ? describeApiError(monthError, t).banner : t('errUnknown')}
            onRetry={() => setMonthReloadToken((value) => value + 1)}
          />
        </div>
      ) : null}

      <div className="grid-main">
        <div className="stack-lg">
          <section className="card" aria-labelledby="habit-progress-heading">
            <div className="card-head">
              <h2 id="habit-progress-heading">{t('habitProgressTitle')}</h2>
              {viewMonth ? <span className="chip chip-green">{formatMonthYear(viewMonth, lang)}</span> : null}
            </div>

            {progress ? (
              <>
                <div className="streak-row">
                  <div className="streak-flame" aria-hidden="true">
                    <i className="fa-solid fa-fire" />
                  </div>
                  <div className="streak-copy">
                    <strong>
                      {t(progress.streak.unit === 'weeks' ? 'habitStreakWeeks' : 'habitStreakDays', {
                        count: progress.streak.current,
                      })}
                    </strong>
                    <span>
                      {currentSchedule
                        ? [
                            currentSchedule.timesPerWeek === 7
                              ? t('dailyChip')
                              : t('timesPerWeekChip', { count: currentSchedule.timesPerWeek }),
                            measurable
                              ? t('habitTargetChip', {
                                  amount: formatAmount(currentSchedule.targetAmount),
                                  unit: currentSchedule.unit || '',
                                })
                              : null,
                            t('habitSkipsLine', { count: currentSchedule.skipsPerMonth }),
                          ]
                            .filter(Boolean)
                            .join(' · ')
                        : t('habitNoSchedule')}
                    </span>
                  </div>
                  <div className="inline-actions">
                    <Button
                      variant="ghost"
                      className="btn-sm"
                      icon="fa-calendar-plus"
                      disabled={archived || !diaryDay}
                      onClick={() => openBackfill(diaryDay)}
                    >
                      {t('habitBackfill')}
                    </Button>
                  </div>
                </div>

                <div className="stat-grid">
                  <div className="stat">
                    <strong>{progressMonth?.done ?? 0}</strong>
                    <span>{t('doneLabel')}</span>
                  </div>
                  <div className="stat">
                    <strong>{progressMonth?.skipped ?? 0}</strong>
                    <span>{t('skippedLabel')}</span>
                  </div>
                  <div className="stat">
                    <strong>{progressMonth?.missed ?? 0}</strong>
                    <span>{t('habitStatsMissed')}</span>
                  </div>
                  <div className="stat">
                    <strong>{progressMonth?.pending ?? 0}</strong>
                    <span>{t('habitStatsPending')}</span>
                  </div>
                </div>
              </>
            ) : (
              <div className="stack" style={{ marginBottom: 14 }}>
                <Skeleton w="42%" h={22} />
                <Skeleton w="100%" h={54} r={10} />
              </div>
            )}

            <div className="calendar-card-head">
              <div>
                <h3>{formatMonthYear(viewMonth, lang)}</h3>
                <p className="card-sub">
                  {progressMonth
                    ? t('habitCalendarSummary', {
                        done: progressMonth.done,
                        expected: progressMonth.expected,
                      })
                    : t('loading')}
                </p>
              </div>
              <div className="calendar-nav">
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={t('calendarPrevMonth')}
                  title={t('calendarPrevMonth')}
                  onClick={() => setViewMonth((month) => addMonthsToMonth(month, -1))}
                >
                  <i className="fa-solid fa-chevron-left" aria-hidden="true" />
                </button>
                <span className="calendar-month-label">{formatMonthYear(viewMonth, lang)}</span>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={t('calendarNextMonth')}
                  title={t('calendarNextMonth')}
                  onClick={() => setViewMonth((month) => addMonthsToMonth(month, 1))}
                >
                  <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                </button>
              </div>
            </div>

            <HabitCalendar
              month={viewMonth}
              dayMap={dayMap}
              diaryDay={diaryDay}
              lang={lang}
              loading={calendarPending && !calendar}
              archived={archived}
              selectedDay={selectedDay}
              onSelectDay={openBackfill}
            />
            <div className="legend" aria-label={t('calendarLegendLabel')}>
              <span>
                <span className="dot done" />
                {t('doneLabel')}
              </span>
              <span>
                <span className="dot skipped" />
                {t('skippedLabel')}
              </span>
              <span>
                <span className="dot missed" />
                {t('habitStatsMissed')}
              </span>
              <span>
                <span className="dot pending" />
                {t('habitLegendPendingToday')}
              </span>
              <span>
                <span className="dot paused" />
                {t('pausedChip')}
              </span>
              <span>
                <span className="dot future" />
                {t('futureLabel')}
              </span>
            </div>
          </section>

          <section className="card" aria-labelledby="habit-plan-heading">
            <div className="card-head card-head-between">
              <div>
                <h2 id="habit-plan-heading">{t('habitPlanTitle')}</h2>
                <p className="card-sub">{t('habitPlanSubtitle')}</p>
              </div>
              <span className="chip chip-green">
                {t('habitPlanCompletedChip', { done: doneMonths, total: months.length })}
              </span>
            </div>
            {months.length === 0 ? (
              <p className="card-sub">{t('habitPlanEmpty')}</p>
            ) : (
              <div className="month-plan-list">
                {months.map((month) => {
                  const monthKey = String(month.month || '').slice(0, 7)
                  const isCurrent = monthKey === currentMonth
                  const isDone = Boolean(month.completedAt)
                  const pending = Boolean(pendingMonths[month.id])
                  const label = formatMonthYear(monthKey, lang)
                  return (
                    <div
                      key={month.id}
                      className={`month-plan-row ${isCurrent ? 'current' : ''} ${pending ? 'is-pending' : ''}`}
                    >
                      <button
                        type="button"
                        className="check-circle-btn"
                        aria-pressed={isDone}
                        aria-label={
                          isDone
                            ? t('habitPlanReopenAria', { month: label })
                            : t('habitPlanCompleteAria', { month: label })
                        }
                        aria-busy={pending || undefined}
                        disabled={pending || archived}
                        onClick={() => toggleMonth(month)}
                      >
                        <span className={`check-circle ${isDone ? 'checked' : ''}`} aria-hidden="true">
                          {pending ? (
                            <i className="fa-solid fa-circle-notch fa-spin" />
                          ) : (
                            <i className="fa-solid fa-check" />
                          )}
                        </span>
                      </button>
                      <div className="month-plan-body">
                        <div className="month-plan-title">
                          <span>{label}</span>
                          {isCurrent ? <span className="chip chip-green">{t('habitPlanCurrentChip')}</span> : null}
                          {isDone ? <span className="chip chip-green">{t('habitPlanCompletedLabel')}</span> : null}
                        </div>
                        <p className="month-plan-text">{month.description || t('habitPlanNoDescription')}</p>
                      </div>
                      <div className="month-plan-actions">
                        <button
                          type="button"
                          className="icon-btn"
                          aria-label={t('habitPlanEditAria', { month: label })}
                          title={t('edit')}
                          disabled={archived}
                          onClick={() => setModal({ type: 'editMonth', month })}
                        >
                          <i className="fa-solid fa-pen" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="card" aria-labelledby="habit-schedule-heading">
            <div className="card-head card-head-between">
              <h2 id="habit-schedule-heading">{t('habitScheduleTitle')}</h2>
              <span className={`chip ${paused ? 'chip-amber' : 'chip-green'}`}>
                {paused ? t('habitPausedChip') : t('habitScheduleTodayChip')}
              </span>
            </div>
            {currentSchedule ? (
              <>
                <div className="pref-row">
                  <div>
                    <div className="pref-label">{t('habitScheduleFrequencyLabel')}</div>
                    <div className="pref-value">
                      {currentSchedule.timesPerWeek === 7
                        ? t('dailyChip')
                        : t('habitScheduleDaysValue', { count: currentSchedule.timesPerWeek })}
                    </div>
                  </div>
                  <span className="chip">
                    {currentSchedule.timesPerWeek === 7 ? t('habitDailyScheduleChip') : t('habitWeeklyScheduleChip')}
                  </span>
                </div>
                <div className="pref-row">
                  <div>
                    <div className="pref-label">{t('habitScheduleTargetLabel')}</div>
                    <div className="pref-value">
                      {measurable
                        ? t('habitScheduleTargetValue', {
                            amount: formatAmount(currentSchedule.targetAmount),
                            unit: currentSchedule.unit || '',
                          })
                        : t('habitScheduleTargetYesNo')}
                    </div>
                  </div>
                  {measurable ? <span className="chip">{t('habitScheduleLockedUnit')}</span> : null}
                </div>
                <div className="pref-row">
                  <div>
                    <div className="pref-label">{t('habitScheduleSkipsLabel')}</div>
                    <div className="pref-value">
                      {t('habitScheduleSkipsValue', {
                        count: currentSchedule.skipsPerMonth,
                        remaining: progressMonth
                          ? Math.max(currentSchedule.skipsPerMonth - progressMonth.skipped, 0)
                          : currentSchedule.skipsPerMonth,
                      })}
                    </div>
                  </div>
                  <span className="chip chip-amber">
                    {t('habitSkipsLeftChip', { count: currentSchedule.skipsPerMonth })}
                  </span>
                </div>
                <div className="pref-row">
                  <div>
                    <div className="pref-label">{t('habitScheduleStatusLabel')}</div>
                    <div className="pref-value">
                      {startDay ? t('habitScheduleActiveSince', { date: formatLongDay(startDay, lang) }) : ''}
                    </div>
                  </div>
                  <span className={`chip ${archived || paused ? 'chip-amber' : 'chip-green'}`}>
                    {archived ? t('habitArchivedLabel') : paused ? t('habitPausedChip') : t('habitActiveLabel')}
                  </span>
                </div>

                {!archived ? (
                  <TodayScheduleForm
                    key={`${habit.id}-${diaryDay}-${currentSchedule.effectiveFrom}-${currentSchedule.paused}-${currentSchedule.timesPerWeek}-${currentSchedule.skipsPerMonth}-${currentSchedule.targetAmount}`}
                    habitId={habit.id}
                    diaryDay={diaryDay}
                    currentSchedule={currentSchedule}
                    hasTodayVersion={schedules.some((schedule) => schedule.effectiveFrom === diaryDay)}
                    measurable={measurable}
                    onBusy={setScheduleBusy}
                    onSaved={(schedule) => {
                      setScheduleBusy(false)
                      const key =
                        currentSchedule.paused !== schedule.paused
                          ? schedule.paused
                            ? 'habitPausedToast'
                            : 'habitResumedToast'
                          : 'habitScheduleSavedToast'
                      handleScheduleSaved(key, {})
                    }}
                    onUnauthorized={handleUnauthorized}
                  />
                ) : null}
              </>
            ) : (
              <p className="card-sub">{t('habitNoSchedule')}</p>
            )}
          </section>

          <section className="card" aria-labelledby="habit-history-heading">
            <div className="card-head">
              <h2 id="habit-history-heading">{t('habitScheduleHistoryTitle')}</h2>
              <Button
                variant="soft"
                className="btn-sm"
                icon="fa-plus"
                disabled={archived}
                onClick={() => setModal({ type: 'scheduleFuture' })}
              >
                {t('habitScheduleFutureButton')}
              </Button>
            </div>
            {schedules.length === 0 ? (
              <p className="card-sub">{t('habitNoSchedule')}</p>
            ) : (
              <div className="schedule-list">
                {schedules.map((schedule) => {
                  const effective = schedule.effectiveFrom
                  const isFuture = effective > diaryDay
                  const currentEffective = schedules
                    .filter((item) => item.effectiveFrom <= diaryDay)
                    .sort((a, b) => (a.effectiveFrom < b.effectiveFrom ? 1 : -1))[0]?.effectiveFrom
                  const chip = isFuture
                    ? { label: t('habitScheduleScheduledChip'), className: 'chip' }
                    : effective === currentEffective
                      ? { label: t('habitScheduleCurrentChip'), className: 'chip chip-green' }
                      : { label: t('habitSchedulePastChip'), className: 'chip' }
                  const targetText =
                    schedule.targetAmount !== null && schedule.targetAmount !== undefined
                      ? `${formatAmount(schedule.targetAmount)} ${schedule.unit || ''}`.trim()
                      : t('habitScheduleTargetYesNo')
                  return (
                    <div className="schedule-row" key={`${effective}-${schedule.createdAt || ''}`}>
                      <div>
                        <div className="s-date">
                          {t('habitScheduleFrom', { date: formatShortDate(effective, lang) })}
                        </div>
                        <div className="s-meta">
                          {t('habitScheduleMeta', {
                            times:
                              schedule.timesPerWeek === 7
                                ? t('dailyChip')
                                : t('timesPerWeekChip', { count: schedule.timesPerWeek }),
                            target: targetText,
                            skips: schedule.skipsPerMonth,
                          })}
                          {schedule.paused ? ` · ${t('habitPausedChip')}` : ''}
                        </div>
                      </div>
                      <span className={chip.className}>{chip.label}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </section>

          <section className="card danger-zone" aria-labelledby="habit-danger-heading">
            <div className="card-head" style={{ marginBottom: 6 }}>
              <h2 id="habit-danger-heading">{t('habitDangerTitle')}</h2>
            </div>
            <p className="danger-note">{t('habitDangerBody')}</p>
            <div className="inline-actions" style={{ marginTop: 12 }}>
              <Button
                variant="secondary"
                className="btn-sm"
                icon={archived ? 'fa-rotate-left' : 'fa-box-archive'}
                disabled={confirmBusy}
                onClick={() => setConfirm({ kind: archived ? 'unarchive' : 'archive' })}
              >
                {archived ? t('habitUnarchive') : t('habitArchive')}
              </Button>
              <Button
                variant="danger"
                className="btn-sm"
                icon="fa-trash-can"
                disabled={confirmBusy}
                onClick={() => setConfirm({ kind: 'delete' })}
              >
                {t('habitDelete')}
              </Button>
            </div>
          </section>
        </div>
      </div>

      {modal?.type === 'backfill' ? (
        <BackfillModal
          habit={habit}
          diaryDay={diaryDay}
          startDay={startDay}
          initialDay={modal.day || diaryDay}
          onClose={() => {
            setModal(null)
            setSelectedDay(null)
          }}
          onSuccess={handleBackfillSaved}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}

      {modal?.type === 'editMonth' ? (
        <MonthEditModal
          habitId={habit.id}
          month={modal.month}
          onClose={() => setModal(null)}
          onSaved={handleMonthUpdated}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}

      {modal?.type === 'rename' ? (
        <RenameHabitModal
          habit={habit}
          onClose={() => setModal(null)}
          onSaved={handleRenamed}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}

      {modal?.type === 'scheduleFuture' ? (
        <ScheduleVersionModal
          habitId={habit.id}
          diaryDay={diaryDay}
          baseSchedule={schedules[0] || currentSchedule}
          measurable={measurable}
          onClose={() => setModal(null)}
          onSaved={(schedule) => {
            setModal(null)
            handleScheduleSaved('habitScheduleFutureToast', { date: formatLongDay(schedule.effectiveFrom, lang) })
          }}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}

      {confirm ? (
        <ConfirmDialog
          title={
            confirm.kind === 'delete'
              ? t('habitDeleteConfirmTitle')
              : confirm.kind === 'archive'
                ? t('habitArchiveConfirmTitle')
                : t('habitUnarchiveConfirmTitle')
          }
          message={
            confirm.kind === 'delete'
              ? t('habitDeleteConfirmBody', { title: habit.title })
              : confirm.kind === 'archive'
                ? t('habitArchiveConfirmBody', { title: habit.title })
                : t('habitUnarchiveConfirmBody', { title: habit.title })
          }
          confirmLabel={
            confirm.kind === 'delete'
              ? t('habitDelete')
              : confirm.kind === 'archive'
                ? t('habitArchive')
                : t('habitUnarchive')
          }
          cancelLabel={t('cancel')}
          loadingText={confirm.kind === 'delete' ? t('deleting') : t('saving')}
          danger={confirm.kind !== 'unarchive'}
          loading={confirmBusy}
          onConfirm={runConfirm}
          onClose={() => {
            if (!confirmBusy) setConfirm(null)
          }}
        />
      ) : null}
    </div>
  )
}

function HabitCalendar({ month, dayMap, diaryDay, lang, loading, archived, selectedDay, onSelectDay }) {
  const { t } = useI18n()
  if (loading) {
    return (
      <div className="cal-grid large" aria-hidden="true">
        {Array.from({ length: 31 }).map((_, index) => (
          <Skeleton key={index} w="100%" h={40} r={8} />
        ))}
      </div>
    )
  }
  if (!month) return null
  const total = daysInMonth(month)
  const offset = monthStartOffsetMonday(month)
  const weekdays = weekdayShortLabels(lang)
  const cells = []
  for (let i = 0; i < offset; i += 1) {
    cells.push(<span key={`blank-${i}`} className="cal-blank" aria-hidden="true" />)
  }
  for (let dayNum = 1; dayNum <= total; dayNum += 1) {
    const day = buildDay(month, dayNum)
    const info = dayMap.get(day) || { day, state: day > diaryDay ? 'future' : 'before_start' }
    const state = info.state
    const canClick = !archived && day <= diaryDay && state !== 'future' && state !== 'before_start'
    const stateLabel = t(STATE_KEYS[state] || 'pendingLabel')
    const aria = t('habitCalendarDayAria', { date: formatLongDay(day, lang), state: stateLabel })
    const cls = `cal-cell ${state} ${day === diaryDay ? 'today' : ''} ${selectedDay === day ? 'selected' : ''} ${canClick ? 'clickable' : ''}`
    if (canClick) {
      cells.push(
        <button key={day} type="button" className={cls} aria-label={aria} title={aria} onClick={() => onSelectDay(day)}>
          {dayNum}
        </button>,
      )
    } else {
      cells.push(
        <span key={day} className={cls} role="img" aria-label={aria} title={aria}>
          {dayNum}
        </span>,
      )
    }
  }
  return (
    <>
      <div className="cal-weekdays" aria-hidden="true">
        {weekdays.map((label, index) => (
          <span key={`${label}-${index}`} className="cal-dow">
            {label}
          </span>
        ))}
      </div>
      <div className="cal-grid large" role="grid" aria-label={t('habitCalendarLabel', { month: formatMonthYear(month, lang) })}>
        {cells}
      </div>
    </>
  )
}

function TodayScheduleForm({ habitId, diaryDay, currentSchedule, hasTodayVersion, measurable, onBusy, onSaved, onUnauthorized }) {
  const { t } = useI18n()
  const formRef = useRef(null)
  const [timesPerWeek, setTimesPerWeek] = useState(String(currentSchedule.timesPerWeek))
  const [skipsPerMonth, setSkipsPerMonth] = useState(String(currentSchedule.skipsPerMonth))
  const [targetAmount, setTargetAmount] = useState(
    currentSchedule.targetAmount !== null && currentSchedule.targetAmount !== undefined
      ? formatAmount(currentSchedule.targetAmount)
      : '',
  )
  const [paused, setPaused] = useState(Boolean(currentSchedule.paused))
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState(null)
  const [saving, setSaving] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (saving) return
    setBanner(null)
    const next = {}
    const times = Number(timesPerWeek)
    if (!Number.isInteger(times) || times < 1 || times > 7) next.timesPerWeek = t('errTimesPerWeek')
    const skips = Number(skipsPerMonth)
    if (!Number.isInteger(skips) || skips < 0 || skips > 31) next.skipsPerMonth = t('errSkipsPerMonth')
    let targetNumber = null
    if (measurable) {
      const text = String(targetAmount).trim()
      if (!text) next.targetAmount = t('errTargetRequired')
      else if (!/^\d+(\.\d{1,2})?$/.test(text) || Number(text) <= 0 || Number(text) > 9999999999.99) {
        next.targetAmount = t('errTargetInvalid')
      } else {
        targetNumber = Number(text)
      }
    }
    setErrors(next)
    if (Object.keys(next).length > 0) {
      focusFirstInvalid(formRef)
      return
    }
    setSaving(true)
    onBusy?.(true)
    try {
      const payload = { timesPerWeek: times, skipsPerMonth: skips, paused }
      if (measurable) payload.targetAmount = targetNumber
      const result = hasTodayVersion
        ? await habitsApi.updateSchedule(habitId, diaryDay, payload)
        : await habitsApi.addSchedule(habitId, { effectiveFrom: diaryDay, ...payload })
      const schedule = result?.schedule
      onSaved(schedule || payload)
    } catch (err) {
      onBusy?.(false)
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.()
        return
      }
      const described = describeApiError(err, t)
      const f = described.fieldErrors || {}
      setErrors({
        timesPerWeek: f.timesPerWeek || f['schedule.timesPerWeek'],
        skipsPerMonth: f.skipsPerMonth || f['schedule.skipsPerMonth'],
        targetAmount: f.targetAmount || f['schedule.targetAmount'],
        paused: f.paused,
      })
      setBanner(described.banner)
      focusFirstInvalid(formRef)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form ref={formRef} className="schedule-form" onSubmit={submit} noValidate>
      {banner ? (
        <Alert variant="error" title={t('errorSummary')}>
          {banner}
        </Alert>
      ) : null}
      <div className="form-grid">
        <div className={`field ${errors.timesPerWeek ? 'has-error' : ''}`}>
          <label htmlFor="schedule-times" className="field-label">
            <span>{t('timesPerWeekLabel')}</span>
          </label>
          <select
            id="schedule-times"
            className="input"
            value={timesPerWeek}
            aria-invalid={errors.timesPerWeek ? 'true' : undefined}
            onChange={(event) => {
              setTimesPerWeek(event.target.value)
              setErrors((prev) => ({ ...prev, timesPerWeek: undefined }))
            }}
          >
            {TIMES_OPTIONS.map((count) => (
              <option key={count} value={count}>
                {count === 7 ? t('dailyChip') : t('timesPerWeekOption', { count })}
              </option>
            ))}
          </select>
          {errors.timesPerWeek ? (
            <p className="field-error" role="alert">
              <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
              <span>{errors.timesPerWeek}</span>
            </p>
          ) : null}
        </div>
        <div className={`field ${errors.skipsPerMonth ? 'has-error' : ''}`}>
          <label htmlFor="schedule-skips" className="field-label">
            <span>{t('skipsPerMonthLabel')}</span>
          </label>
          <select
            id="schedule-skips"
            className="input"
            value={skipsPerMonth}
            aria-invalid={errors.skipsPerMonth ? 'true' : undefined}
            onChange={(event) => {
              setSkipsPerMonth(event.target.value)
              setErrors((prev) => ({ ...prev, skipsPerMonth: undefined }))
            }}
          >
            {SKIP_OPTIONS.map((count) => (
              <option key={count} value={count}>
                {count}
              </option>
            ))}
          </select>
          {errors.skipsPerMonth ? (
            <p className="field-error" role="alert">
              <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
              <span>{errors.skipsPerMonth}</span>
            </p>
          ) : null}
        </div>
      </div>
      {measurable ? (
        <TextField
          label={t('habitScheduleTargetInputLabel', { unit: currentSchedule.unit || '' })}
          id="schedule-target"
          name="targetAmount"
          type="text"
          inputMode="decimal"
          value={targetAmount}
          error={errors.targetAmount}
          onChange={(event) => {
            setTargetAmount(event.target.value)
            setErrors((prev) => ({ ...prev, targetAmount: undefined }))
          }}
        />
      ) : null}
      <label className="checkbox-row">
        <input
          type="checkbox"
          checked={paused}
          onChange={(event) => {
            setPaused(event.target.checked)
            setErrors((prev) => ({ ...prev, paused: undefined }))
          }}
        />
        <span>{t('habitSchedulePausedFormLabel')}</span>
      </label>
      <Button type="submit" variant="primary" className="btn-block" loading={saving} loadingText={t('saving')} icon="fa-check">
        {t('habitScheduleSaveToday')}
      </Button>
      <p className="privacy-note" style={{ marginTop: 0 }}>
        <i className="fa-solid fa-circle-info" aria-hidden="true" />
        <span>{t('habitScheduleEditHint')}</span>
      </p>
    </form>
  )
}

function BackfillModal({ habit, diaryDay, startDay, initialDay, onClose, onSuccess, onUnauthorized }) {
  const { t, lang } = useI18n()
  const formRef = useRef(null)
  const [day, setDay] = useState(initialDay)
  const [entryStatus, setEntryStatus] = useState('loading')
  const [existing, setExisting] = useState(null)
  const [daySchedule, setDaySchedule] = useState(null)
  const [skipBudget, setSkipBudget] = useState(null)
  const [loadError, setLoadError] = useState(null)
  const [choice, setChoice] = useState('done')
  const [amount, setAmount] = useState('')
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)

  useEffect(() => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '')) {
      // oxlint-disable-next-line react/set-state-in-effect -- surface local validation error for an invalid day
      setEntryStatus('error')
      setLoadError(new ApiError({ status: 422, code: 'validation_error', fieldErrors: { day: ['Invalid date.'] } }))
      return undefined
    }
    const controller = new AbortController()
    let active = true
    setEntryStatus('loading')
    setLoadError(null)
    setErrors({})
    setBanner(null)
    ;(async () => {
      try {
        const [listResult, scheduleResult] = await Promise.all([
          habitsApi.listCheckIns(habit.id, { from: day, to: day, signal: controller.signal }),
          habitsApi.getEffectiveSchedule(habit.id, { day, signal: controller.signal }),
        ])
        if (!active) return
        const checkIn = Array.isArray(listResult?.checkIns) && listResult.checkIns[0] ? listResult.checkIns[0] : null
        setExisting(checkIn)
        setSkipBudget(listResult?.skipBudget || null)
        setDaySchedule(scheduleResult?.schedule || null)
        if (checkIn) {
          setChoice(checkIn.status === 'skipped' ? 'skipped' : 'done')
          setAmount(
            checkIn.amount !== null && checkIn.amount !== undefined ? formatAmount(checkIn.amount) : '',
          )
        } else {
          setChoice('done')
          setAmount('')
        }
        setEntryStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          onUnauthorized?.()
          return
        }
        if (!active) return
        setLoadError(err)
        setEntryStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [day, habit.id, reloadToken, onUnauthorized])

  const measurable = daySchedule?.targetAmount !== null && daySchedule?.targetAmount !== undefined
  const statusOptions = [
    { value: 'done', label: t('doneLabel'), icon: 'fa-circle-check' },
    { value: 'skipped', label: t('skippedLabel'), icon: 'fa-circle-minus' },
  ]
  if (existing) statusOptions.push({ value: 'clear', label: t('backfillStatusClear'), icon: 'fa-eraser' })

  const submit = async (event) => {
    event?.preventDefault?.()
    if (submitting || entryStatus !== 'ready') return
    setBanner(null)
    const next = {}
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day || '')) next.day = t('errDueDateInvalid')
    if (day > diaryDay) next.day = t('errCheckInDate')
    if (choice === 'done' && measurable) {
      const text = String(amount).trim()
      if (!text) next.amount = t('amountRequired')
      else if (!/^\d+(\.\d{1,2})?$/.test(text) || Number(text) <= 0 || Number(text) > 9999999999.99) {
        next.amount = t('amountInvalid')
      }
    }
    setErrors(next)
    if (Object.keys(next).length > 0) {
      focusFirstInvalid(formRef)
      return
    }
    setSubmitting(true)
    try {
      if (choice === 'clear') {
        if (existing) await checkInsApi.remove(habit.id, day)
        onSuccess({ day, cleared: true })
        return
      }
      const payload = { status: choice }
      if (choice === 'done' && measurable) payload.amount = Number(String(amount).trim())
      await checkInsApi.upsert(habit.id, day, payload)
      onSuccess({ day, cleared: false })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.()
        return
      }
      const described = describeApiError(err, t)
      const f = described.fieldErrors || {}
      setErrors({ day: f.day, amount: f.amount })
      setBanner(described.banner)
      focusFirstInvalid(formRef)
    } finally {
      setSubmitting(false)
    }
  }

  const busy = submitting || entryStatus === 'loading'
  return (
    <Modal
      title={t('backfillTitle', { date: formatLongDay(day, lang) })}
      subtitle={t('backfillSubtitle')}
      onClose={onClose}
      busy={submitting}
      closeLabel={t('closeDialog')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t('cancel')}
          </Button>
          <Button
            type="submit"
            form="backfill-form"
            variant={choice === 'clear' ? 'danger' : 'primary'}
            loading={submitting}
            loadingText={t('saving')}
            disabled={busy}
            icon={choice === 'clear' ? 'fa-eraser' : 'fa-check'}
          >
            {choice === 'clear' ? t('backfillStatusClear') : t('backfillSave')}
          </Button>
        </>
      }
    >
      {banner ? (
        <Alert variant="error" title={t('errorSummary')}>
          {banner}
        </Alert>
      ) : null}
      <form id="backfill-form" ref={formRef} className="auth-form modal-form" onSubmit={submit} noValidate>
        <TextField
          label={t('backfillDateLabel')}
          id="backfill-day"
          name="day"
          type="date"
          value={day}
          min={startDay || undefined}
          max={diaryDay || undefined}
          hint={t('backfillDateHint', {
            min: startDay ? formatLongDay(startDay, lang) : '',
            max: formatLongDay(diaryDay, lang),
          })}
          error={errors.day}
          data-autofocus="true"
          onChange={(event) => {
            setDay(event.target.value)
            setErrors((prev) => ({ ...prev, day: undefined }))
          }}
        />
        {entryStatus === 'loading' ? (
          <div className="stack" aria-live="polite">
            <Skeleton w="100%" h={44} r={10} />
            <Skeleton w="70%" h={12} r={99} />
          </div>
        ) : entryStatus === 'error' ? (
          <Alert variant="error" title={t('errorSummary')}>
            <p>{loadError ? describeApiError(loadError, t).banner : t('errUnknown')}</p>
            <Button
              variant="secondary"
              className="btn-sm"
              icon="fa-rotate-right"
              onClick={() => setReloadToken((value) => value + 1)}
              style={{ marginTop: 8 }}
            >
              {t('retry')}
            </Button>
          </Alert>
        ) : (
          <>
            {daySchedule ? (
              <div className="readonly-value">
                <span>
                  {daySchedule.timesPerWeek === 7
                    ? t('dailyChip')
                    : t('timesPerWeekChip', { count: daySchedule.timesPerWeek })}
                  {' · '}
                  {measurable
                    ? t('habitTargetChip', {
                        amount: formatAmount(daySchedule.targetAmount),
                        unit: daySchedule.unit || '',
                      })
                    : t('habitScheduleTargetYesNo')}
                </span>
                {daySchedule.paused ? <span className="chip chip-amber">{t('habitPausedChip')}</span> : null}
              </div>
            ) : (
              <Alert variant="warning">{t('notScheduledNote')}</Alert>
            )}
            <div className="field">
              <span className="field-label">
                <span>{t('backfillStatusLabel')}</span>
              </span>
              <SegmentedControl
                label={t('backfillStatusLabel')}
                value={choice}
                onChange={(value) => {
                  setChoice(value)
                  setErrors((prev) => ({ ...prev, amount: undefined }))
                }}
                options={statusOptions}
              />
            </div>
            {choice === 'skipped' && skipBudget ? (
              <p className="privacy-note" style={{ marginTop: 0 }}>
                <i className="fa-solid fa-circle-info" aria-hidden="true" />
                <span>
                  {skipBudget.remaining > 0
                    ? t('skipBudgetLeft', { remaining: skipBudget.remaining, limit: skipBudget.limit })
                    : t('skipBudgetNone')}
                </span>
              </p>
            ) : null}
            {choice === 'done' && measurable ? (
              <TextField
                label={t('amountLabel', { unit: daySchedule?.unit || '' })}
                id="backfill-amount"
                name="amount"
                type="text"
                inputMode="decimal"
                placeholder={t('amountPlaceholder', {
                  amount: formatAmount(daySchedule?.targetAmount || 1),
                })}
                value={amount}
                error={errors.amount}
                onChange={(event) => {
                  setAmount(event.target.value)
                  setErrors((prev) => ({ ...prev, amount: undefined }))
                }}
              />
            ) : null}
            {existing ? (
              <p className="field-hint">
                {t('backfillExistingHint', {
                  status: existing.status === 'done' ? t('doneLabel') : t('skippedLabel'),
                })}
              </p>
            ) : (
              <p className="field-hint">{t('backfillNewHint')}</p>
            )}
          </>
        )}
      </form>
    </Modal>
  )
}

function MonthEditModal({ habitId, month, onClose, onSaved, onUnauthorized }) {
  const { t, lang } = useI18n()
  const formRef = useRef(null)
  const [description, setDescription] = useState(month.description || '')
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const label = formatMonthYear(month.month, lang)

  const submit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setBanner(null)
    const trimmed = description.trim()
    if (!trimmed) {
      setErrors({ description: t('errPlanDescriptionRequired') })
      focusFirstInvalid(formRef)
      return
    }
    if (trimmed.length > 2000) {
      setErrors({ description: t('errDescriptionLong') })
      focusFirstInvalid(formRef)
      return
    }
    setErrors({})
    setSubmitting(true)
    try {
      const result = await habitsApi.updateMonth(habitId, month.id, { description: trimmed })
      onSaved(result?.month ?? { ...month, description: trimmed })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.()
        return
      }
      const described = describeApiError(err, t)
      const f = described.fieldErrors || {}
      setErrors({ description: f.description })
      setBanner(described.banner)
      focusFirstInvalid(formRef)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title={t('habitPlanEditTitle', { month: label })}
      subtitle={t('habitPlanEditSubtitle')}
      onClose={onClose}
      busy={submitting}
      closeLabel={t('closeDialog')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t('cancel')}
          </Button>
          <Button type="submit" form="month-edit-form" loading={submitting} loadingText={t('saving')} icon="fa-check">
            {t('saveChanges')}
          </Button>
        </>
      }
    >
      {banner ? (
        <Alert variant="error" title={t('errorSummary')}>
          {banner}
        </Alert>
      ) : null}
      <form id="month-edit-form" ref={formRef} className="auth-form modal-form" onSubmit={submit} noValidate>
        <div className={`field ${errors.description ? 'has-error' : ''}`}>
          <label htmlFor="month-description" className="field-label">
            <span>{t('habitPlanDescLabel')}</span>
          </label>
          <textarea
            id="month-description"
            className="input"
            rows={3}
            maxLength={2000}
            value={description}
            data-autofocus="true"
            aria-invalid={errors.description ? 'true' : undefined}
            placeholder={t('habitPlanDescPlaceholder')}
            onChange={(event) => {
              setDescription(event.target.value)
              setErrors((prev) => ({ ...prev, description: undefined }))
            }}
          />
          {errors.description ? (
            <p className="field-error" role="alert">
              <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
              <span>{errors.description}</span>
            </p>
          ) : null}
        </div>
      </form>
    </Modal>
  )
}

function RenameHabitModal({ habit, onClose, onSaved, onUnauthorized }) {
  const { t } = useI18n()
  const formRef = useRef(null)
  const [title, setTitle] = useState(habit.title || '')
  const [error, setError] = useState(null)
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setBanner(null)
    const trimmed = title.trim()
    if (!trimmed) {
      setError(t('errTitleRequired'))
      focusFirstInvalid(formRef)
      return
    }
    if (trimmed.length > 200) {
      setError(t('errTitleLong'))
      focusFirstInvalid(formRef)
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const result = await habitsApi.update(habit.id, { title: trimmed })
      onSaved(result?.habit ?? { ...habit, title: trimmed })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.()
        return
      }
      const described = describeApiError(err, t)
      setError(described.fieldErrors?.title)
      setBanner(described.banner)
      focusFirstInvalid(formRef)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title={t('habitRenameTitle')}
      subtitle={t('habitRenameSubtitle')}
      onClose={onClose}
      busy={submitting}
      closeLabel={t('closeDialog')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t('cancel')}
          </Button>
          <Button type="submit" form="rename-habit-form" loading={submitting} loadingText={t('saving')} icon="fa-check">
            {t('saveChanges')}
          </Button>
        </>
      }
    >
      {banner ? (
        <Alert variant="error" title={t('errorSummary')}>
          {banner}
        </Alert>
      ) : null}
      <form id="rename-habit-form" ref={formRef} className="auth-form modal-form" onSubmit={submit} noValidate>
        <TextField
          label={t('habitTitleLabel')}
          id="rename-habit-title"
          name="title"
          type="text"
          maxLength={200}
          value={title}
          error={error}
          data-autofocus="true"
          onChange={(event) => {
            setTitle(event.target.value)
            setError(null)
          }}
        />
      </form>
    </Modal>
  )
}

function ScheduleVersionModal({ habitId, diaryDay, baseSchedule, measurable, onClose, onSaved, onUnauthorized }) {
  const { t } = useI18n()
  const formRef = useRef(null)
  const tomorrow = diaryDay ? addDaysToDay(diaryDay, 1) : ''
  const [effectiveFrom, setEffectiveFrom] = useState(tomorrow)
  const [timesPerWeek, setTimesPerWeek] = useState(String(baseSchedule?.timesPerWeek ?? 7))
  const [skipsPerMonth, setSkipsPerMonth] = useState(String(baseSchedule?.skipsPerMonth ?? 2))
  const [targetAmount, setTargetAmount] = useState(
    baseSchedule?.targetAmount !== null && baseSchedule?.targetAmount !== undefined
      ? formatAmount(baseSchedule.targetAmount)
      : '',
  )
  const [paused, setPaused] = useState(Boolean(baseSchedule?.paused))
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setBanner(null)
    const next = {}
    if (!/^\d{4}-\d{2}-\d{2}$/.test(effectiveFrom || '')) next.effectiveFrom = t('errDueDateInvalid')
    else if (effectiveFrom < diaryDay) next.effectiveFrom = t('errSchedulePast')
    const times = Number(timesPerWeek)
    if (!Number.isInteger(times) || times < 1 || times > 7) next.timesPerWeek = t('errTimesPerWeek')
    const skips = Number(skipsPerMonth)
    if (!Number.isInteger(skips) || skips < 0 || skips > 31) next.skipsPerMonth = t('errSkipsPerMonth')
    let targetNumber = null
    if (measurable) {
      const text = String(targetAmount).trim()
      if (!text) next.targetAmount = t('errTargetRequired')
      else if (!/^\d+(\.\d{1,2})?$/.test(text) || Number(text) <= 0 || Number(text) > 9999999999.99) {
        next.targetAmount = t('errTargetInvalid')
      } else {
        targetNumber = Number(text)
      }
    }
    setErrors(next)
    if (Object.keys(next).length > 0) {
      focusFirstInvalid(formRef)
      return
    }
    setSubmitting(true)
    try {
      const payload = { effectiveFrom, timesPerWeek: times, skipsPerMonth: skips, paused }
      if (measurable) payload.targetAmount = targetNumber
      const result = await habitsApi.addSchedule(habitId, payload)
      onSaved(result?.schedule ?? payload)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.()
        return
      }
      const described = describeApiError(err, t)
      const f = described.fieldErrors || {}
      setErrors({
        effectiveFrom: f.effectiveFrom || f['schedule.effectiveFrom'],
        timesPerWeek: f.timesPerWeek || f['schedule.timesPerWeek'],
        skipsPerMonth: f.skipsPerMonth || f['schedule.skipsPerMonth'],
        targetAmount: f.targetAmount || f['schedule.targetAmount'],
      })
      setBanner(described.banner)
      focusFirstInvalid(formRef)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title={t('habitScheduleFutureTitle')}
      subtitle={t('habitScheduleFutureSubtitle')}
      onClose={onClose}
      busy={submitting}
      closeLabel={t('closeDialog')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t('cancel')}
          </Button>
          <Button type="submit" form="schedule-version-form" loading={submitting} loadingText={t('saving')} icon="fa-check">
            {t('habitScheduleFutureSubmit')}
          </Button>
        </>
      }
    >
      {banner ? (
        <Alert variant="error" title={t('errorSummary')}>
          {banner}
        </Alert>
      ) : null}
      <form id="schedule-version-form" ref={formRef} className="auth-form modal-form" onSubmit={submit} noValidate>
        <TextField
          label={t('habitScheduleFutureDateLabel')}
          id="schedule-version-date"
          name="effectiveFrom"
          type="date"
          value={effectiveFrom}
          min={diaryDay || undefined}
          hint={t('habitScheduleFutureDateHint')}
          error={errors.effectiveFrom}
          data-autofocus="true"
          onChange={(event) => {
            setEffectiveFrom(event.target.value)
            setErrors((prev) => ({ ...prev, effectiveFrom: undefined }))
          }}
        />
        <div className="form-grid">
          <div className={`field ${errors.timesPerWeek ? 'has-error' : ''}`}>
            <label htmlFor="schedule-version-times" className="field-label">
              <span>{t('timesPerWeekLabel')}</span>
            </label>
            <select
              id="schedule-version-times"
              className="input"
              value={timesPerWeek}
              onChange={(event) => {
                setTimesPerWeek(event.target.value)
                setErrors((prev) => ({ ...prev, timesPerWeek: undefined }))
              }}
            >
              {TIMES_OPTIONS.map((count) => (
                <option key={count} value={count}>
                  {count === 7 ? t('dailyChip') : t('timesPerWeekOption', { count })}
                </option>
              ))}
            </select>
            {errors.timesPerWeek ? (
              <p className="field-error" role="alert">
                <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                <span>{errors.timesPerWeek}</span>
              </p>
            ) : null}
          </div>
          <div className={`field ${errors.skipsPerMonth ? 'has-error' : ''}`}>
            <label htmlFor="schedule-version-skips" className="field-label">
              <span>{t('skipsPerMonthLabel')}</span>
            </label>
            <select
              id="schedule-version-skips"
              className="input"
              value={skipsPerMonth}
              onChange={(event) => {
                setSkipsPerMonth(event.target.value)
                setErrors((prev) => ({ ...prev, skipsPerMonth: undefined }))
              }}
            >
              {SKIP_OPTIONS.map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </select>
            {errors.skipsPerMonth ? (
              <p className="field-error" role="alert">
                <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                <span>{errors.skipsPerMonth}</span>
              </p>
            ) : null}
          </div>
        </div>
        {measurable ? (
          <TextField
            label={t('habitScheduleTargetInputLabel', { unit: baseSchedule?.unit || '' })}
            id="schedule-version-target"
            name="targetAmount"
            type="text"
            inputMode="decimal"
            value={targetAmount}
            error={errors.targetAmount}
            onChange={(event) => {
              setTargetAmount(event.target.value)
              setErrors((prev) => ({ ...prev, targetAmount: undefined }))
            }}
          />
        ) : null}
        <label className="checkbox-row">
          <input type="checkbox" checked={paused} onChange={(event) => setPaused(event.target.checked)} />
          <span>{t('habitSchedulePausedFormLabel')}</span>
        </label>
        <p className="card-sub">{t('habitScheduleFutureUnitHint', { unit: baseSchedule?.unit || '' })}</p>
      </form>
    </Modal>
  )
}
