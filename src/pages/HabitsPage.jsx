import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import EmptyState from '../components/EmptyState.jsx'
import ErrorState from '../components/ErrorState.jsx'
import LanguageToggle from '../components/LanguageToggle.jsx'
import NewHabitModal from '../components/NewHabitModal.jsx'
import ShimmerBar from '../components/ShimmerBar.jsx'
import { WorkspaceSkeleton } from '../components/Skeleton.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, goalsApi, habitsApi, todayApi } from '../lib/api.js'
import { describeApiError } from '../lib/errors.js'
import {
  formatAmount,
  formatLongDay,
  formatMonthShort,
  formatMonthYear,
  habitAccentFor,
  habitIconFor,
  monthOfDay,
} from '../lib/format.js'
import { useI18n } from '../lib/i18n.jsx'

export default function HabitsPage() {
  const { t, lang } = useI18n()
  const { refresh } = useAuth()

  const [today, setToday] = useState(null)
  const [goals, setGoals] = useState([])
  const [habits, setHabits] = useState([])
  const [progressMap, setProgressMap] = useState({})
  const [status, setStatus] = useState('loading')
  const [loadError, setLoadError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [filter, setFilter] = useState('all')
  const [pendingId, setPendingId] = useState(null)
  const [newOpen, setNewOpen] = useState(false)

  const handleUnauthorized = useCallback(() => {
    refresh().catch(() => {})
  }, [refresh])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for the habits list
    setStatus('loading')
    setLoadError(null)
    ;(async () => {
      try {
        const [todayData, habitResult, goalResult] = await Promise.all([
          todayApi.get(controller.signal),
          habitsApi.list({ includeArchived: true, signal: controller.signal }),
          goalsApi.list({ archived: false, limit: 100, signal: controller.signal }).catch(() => null),
        ])
        if (!active) return
        setToday(todayData)
        setHabits(Array.isArray(habitResult?.habits) ? habitResult.habits : [])
        setGoals(Array.isArray(goalResult?.items) ? goalResult.items : [])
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

  const activeHabits = useMemo(() => habits.filter((habit) => !habit.archivedAt), [habits])

  useEffect(() => {
    let active = true
    if (status !== 'ready' || activeHabits.length === 0) {
      // oxlint-disable-next-line react/set-state-in-effect -- clear progress data when no habits are active
      setProgressMap({})
      return () => {
        active = false
      }
    }
    ;(async () => {
      const results = await Promise.allSettled(activeHabits.map((habit) => habitsApi.getProgress(habit.id)))
      if (!active) return
      const next = {}
      results.forEach((result, index) => {
        if (result.status === 'fulfilled' && result.value) {
          next[activeHabits[index].id] = result.value
        }
      })
      setProgressMap(next)
    })()
    return () => {
      active = false
    }
  }, [activeHabits, status, reloadToken])

  const currentMonth = today?.diaryDay ? monthOfDay(today.diaryDay) : ''
  const todayHabits = Array.isArray(today?.habits) ? today.habits : []

  const counts = useMemo(() => {
    let activeCount = 0
    let pausedCount = 0
    let archivedCount = 0
    for (const habit of habits) {
      if (habit.archivedAt) archivedCount += 1
      else if (habit.currentSchedule?.paused) pausedCount += 1
      else activeCount += 1
    }
    return { active: activeCount, paused: pausedCount, archived: archivedCount }
  }, [habits])

  const filtered = useMemo(() => {
    if (filter === 'archived') return habits.filter((habit) => habit.archivedAt)
    if (filter === 'paused') {
      return habits.filter((habit) => !habit.archivedAt && habit.currentSchedule?.paused)
    }
    if (filter === 'active') {
      return habits.filter((habit) => !habit.archivedAt && !habit.currentSchedule?.paused)
    }
    return habits
  }, [habits, filter])

  const monthSummary = useMemo(() => {
    const totals = { expected: 0, done: 0, skipped: 0, missed: 0, pending: 0, covered: 0 }
    for (const habit of activeHabits) {
      const summary = progressMap[habit.id]?.month
      if (!summary) continue
      totals.expected += Number(summary.expected) || 0
      totals.done += Number(summary.done) || 0
      totals.skipped += Number(summary.skipped) || 0
      totals.missed += Number(summary.missed) || 0
      totals.pending += Number(summary.pending) || 0
      totals.covered += Number(summary.covered) || 0
    }
    const percent = totals.expected > 0 ? Math.round((totals.covered / totals.expected) * 100) : 0
    return { ...totals, percent }
  }, [activeHabits, progressMap])

  const archivedHabits = useMemo(() => habits.filter((habit) => habit.archivedAt), [habits])

  const handleCreated = (created) => {
    setNewOpen(false)
    setActionError(null)
    if (created && created.id) {
      setHabits((prev) => [...prev, created])
      setNotice({ key: 'newHabitSuccess', vars: { title: created.title } })
    }
    setReloadToken((value) => value + 1)
  }

  const handleRestore = async (habit) => {
    if (pendingId) return
    setPendingId(habit.id)
    setActionError(null)
    setNotice(null)
    const previous = habits
    setHabits((prev) =>
      prev.map((item) => (item.id === habit.id ? { ...item, archivedAt: null } : item)),
    )
    try {
      const result = await habitsApi.update(habit.id, { archived: false })
      const updated = result?.habit
      if (updated) {
        setHabits((prev) => prev.map((item) => (item.id === habit.id ? { ...item, ...updated } : item)))
      }
      setNotice({ key: 'habitUnarchivedToast', vars: { title: habit.title } })
    } catch (err) {
      setHabits(previous)
      if (err instanceof ApiError && err.status === 401) handleUnauthorized()
      else setActionError(err)
    } finally {
      setPendingId(null)
    }
  }

  const actionMessage = actionError ? describeApiError(actionError, t).banner : null

  return (
    <div className="page workspace-page habits-page">
      <ShimmerBar active={Boolean(pendingId)} />

      <header className="page-topbar">
        <div>
          <p className="eyebrow">
            <i className="fa-solid fa-list-check" aria-hidden="true" />
            <span>{t('habitsEyebrow', { active: counts.active, paused: counts.paused })}</span>
          </p>
          <h1>{t('habitsTitle')}</h1>
          <p className="sub">{t('habitsSubtitle')}</p>
        </div>
        <div className="top-actions">
          <span className="desktop-only">
            <LanguageToggle />
          </span>
          <Button variant="soft" icon="fa-plus" onClick={() => setNewOpen(true)}>
            {t('newHabit')}
          </Button>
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

      {status === 'loading' ? (
        <WorkspaceSkeleton label={t('loadingHabits')} variant="list" />
      ) : status === 'error' ? (
        <ErrorState
          title={t('errorLoadHabits')}
          message={loadError ? describeApiError(loadError, t).banner : t('errUnknown')}
          onRetry={() => setReloadToken((value) => value + 1)}
        />
      ) : (
        <div className="grid-main">
          <div>
            <div className="filter-bar">
              <div className="filter-row" role="group" aria-label={t('habitsFilterLabel')}>
                {[
                  { value: 'all', label: t('habitFilterAll'), count: habits.length },
                  { value: 'active', label: t('habitFilterActive'), count: counts.active },
                  { value: 'paused', label: t('habitFilterPaused'), count: counts.paused },
                  { value: 'archived', label: t('habitFilterArchived'), count: counts.archived },
                ].map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`filter-chip ${filter === option.value ? 'active' : ''}`}
                    aria-pressed={filter === option.value}
                    onClick={() => setFilter(option.value)}
                  >
                    <span>{option.label}</span>
                    <span className="chip">{option.count}</span>
                  </button>
                ))}
              </div>
              <span className="small muted" style={{ fontWeight: 500 }}>
                {t('habitsShown', { count: filtered.length })}
              </span>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={filter === 'archived' ? 'fa-box-archive' : 'fa-list-check'}
                title={
                  filter === 'archived'
                    ? t('habitsArchivedEmptyTitle')
                    : filter === 'all'
                      ? t('habitsEmptyTitle')
                      : t('habitsFilterEmptyTitle')
                }
                body={filter === 'archived' ? t('habitsArchivedEmptyBody') : t('habitsEmptyBody')}
                action={
                  filter === 'archived' ? (
                    <Button variant="secondary" onClick={() => setFilter('all')}>
                      {t('habitFilterAll')}
                    </Button>
                  ) : (
                    <Button icon="fa-plus" onClick={() => setNewOpen(true)}>
                      {t('createFirstHabit')}
                    </Button>
                  )
                }
              />
            ) : (
              <div className="stack">
                {filtered.map((habit) => (
                  <HabitCard
                    key={habit.id}
                    habit={habit}
                    lang={lang}
                    currentMonth={currentMonth}
                    todayInfo={todayHabits.find((item) => item.id === habit.id) || null}
                    progress={progressMap[habit.id] || null}
                    pending={pendingId === habit.id}
                    onRestore={handleRestore}
                  />
                ))}
              </div>
            )}
          </div>

          <div className="stack">
            <section className="card" aria-labelledby="habit-month-summary-heading">
              <div className="card-head">
                <h2 id="habit-month-summary-heading">{t('habitSummaryTitle')}</h2>
                {currentMonth ? <span className="chip">{formatMonthYear(currentMonth, lang)}</span> : null}
              </div>
              <div className="stat-grid">
                <div className="stat">
                  <strong>{monthSummary.done}</strong>
                  <span>{t('habitSummaryDone')}</span>
                </div>
                <div className="stat">
                  <strong>{monthSummary.skipped}</strong>
                  <span>{t('habitSummarySkipped')}</span>
                </div>
                <div className="stat">
                  <strong>{monthSummary.missed}</strong>
                  <span>{t('habitSummaryMissed')}</span>
                </div>
                <div className="stat">
                  <strong>{monthSummary.pending}</strong>
                  <span>{t('habitSummaryPending')}</span>
                </div>
              </div>
              <div className="progress-line" aria-hidden="true" style={{ marginTop: 10 }}>
                <span style={{ width: `${monthSummary.percent}%` }} />
              </div>
              <p className="privacy-note" style={{ marginTop: 10 }}>
                <i className="fa-solid fa-chart-line" aria-hidden="true" />
                <span>{t('habitSummaryCovered', { percent: monthSummary.percent })}</span>
              </p>
            </section>

            {archivedHabits.length > 0 ? (
              <section className="card" aria-labelledby="archived-habits-heading">
                <div className="card-head">
                  <h2 id="archived-habits-heading">{t('habitArchivedTitle')}</h2>
                  <span className="chip">{archivedHabits.length}</span>
                </div>
                {archivedHabits.map((habit) => (
                  <div className="mini-goal-row" key={habit.id}>
                    <div className="g-body">
                      <div className="g-name">{habit.title}</div>
                      <div className="g-meta">
                        {t('habitArchivedMeta', { date: formatLongDay(habit.archivedAt, lang) })}
                      </div>
                    </div>
                    <Button
                      variant="secondary"
                      className="btn-sm"
                      loading={pendingId === habit.id}
                      loadingText={t('saving')}
                      onClick={() => handleRestore(habit)}
                    >
                      {t('habitRestore')}
                    </Button>
                  </div>
                ))}
              </section>
            ) : null}

            <section className="card ai-card" aria-labelledby="habit-ai-heading">
              <div className="ai-head">
                <div className="ai-icon" aria-hidden="true">
                  <i className="fa-solid fa-wand-magic-sparkles" />
                </div>
                <div>
                  <h2 id="habit-ai-heading">{t('habitIdeasTitle')}</h2>
                  <p className="sub" style={{ marginTop: 0 }}>
                    {t('habitIdeasBody')}
                  </p>
                </div>
              </div>
              <Link className="btn btn-primary btn-block" to="/ai">
                {t('habitIdeasCta')}
              </Link>
            </section>
          </div>
        </div>
      )}

      {newOpen ? (
        <NewHabitModal
          goals={goals}
          onClose={() => setNewOpen(false)}
          onCreated={handleCreated}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}
    </div>
  )
}

function HabitCard({ habit, lang, currentMonth, todayInfo, progress, pending, onRestore }) {
  const { t } = useI18n()
  const archived = Boolean(habit.archivedAt)
  const schedule = habit.currentSchedule || null
  const paused = Boolean(schedule?.paused)
  const measurable = schedule?.targetAmount !== null && schedule?.targetAmount !== undefined
  const todayCheckIn = todayInfo?.todayCheckIn || null
  const status = todayCheckIn?.status || null
  const skipBudget = todayInfo?.skipBudget || null
  const streak = progress?.streak?.current ?? 0
  const streakUnit = progress?.streak?.unit || 'days'

  let todayLabel = t('habitTodayPending')
  let todayIcon = 'fa-hourglass-half'
  let todayClass = ''
  if (archived) {
    todayLabel = t('habitTodayArchived')
    todayIcon = 'fa-box-archive'
    todayClass = 'status-paused'
  } else if (paused) {
    todayLabel = t('habitTodayPaused')
    todayIcon = 'fa-pause'
    todayClass = 'status-paused'
  } else if (!todayInfo) {
    todayLabel = t('habitTodayNotScheduled')
    todayIcon = 'fa-circle-minus'
    todayClass = 'status-paused'
  } else if (status === 'done') {
    todayLabel = measurable && todayCheckIn?.amount !== null && todayCheckIn?.amount !== undefined
      ? t('habitTodayDone', { amount: `${formatAmount(todayCheckIn.amount)} ${schedule?.unit || ''}`.trim() })
      : t('habitTodayDonePlain')
    todayIcon = 'fa-circle-check'
    todayClass = 'status-done'
  } else if (status === 'skipped') {
    todayLabel = skipBudget
      ? t('habitTodaySkippedLeft', { remaining: skipBudget.remaining, limit: skipBudget.limit })
      : t('habitTodaySkipped')
    todayIcon = 'fa-circle-minus'
    todayClass = 'status-skipped'
  }

  const months = Array.isArray(habit.months) ? habit.months : []

  return (
    <article className={`habit habit-card ${archived ? 'is-archived' : ''}`}>
      <div className={`habit-icon ${habitAccentFor(habit.id)}`} aria-hidden="true">
        <i className={`fa-solid ${habitIconFor(habit.id)}`} />
      </div>
      <div className="habit-info">
        <h2>
          <span className="g-name">{habit.title}</span>
          {schedule ? (
            <span className="chip chip-green">
              {schedule.timesPerWeek === 7
                ? t('dailyChip')
                : t('timesPerWeekChip', { count: schedule.timesPerWeek })}
            </span>
          ) : (
            <span className="chip">{t('habitNoSchedule')}</span>
          )}
          {measurable ? (
            <span className="chip">
              {t('habitTargetChip', {
                amount: formatAmount(schedule.targetAmount),
                unit: schedule.unit || '',
              })}
            </span>
          ) : null}
          {paused && !archived ? <span className="chip chip-amber">{t('habitPausedChip')}</span> : null}
          {archived ? <span className="chip">{t('habitArchivedLabel')}</span> : null}
        </h2>
        <p>
          {habit.goal?.title || t('habitGoalNone')} ·{' '}
          {schedule ? t('habitSkipsLine', { count: schedule.skipsPerMonth }) : t('habitNoSchedule')}
        </p>
        {months.length > 0 ? (
          <>
            <div
              className="month-dots"
              role="img"
              aria-label={t('habitPlanDotsAria', {
                done: months.filter((month) => month.completedAt).length,
                total: months.length,
              })}
            >
              {months.map((month) => {
                const monthKey = String(month.month || '').slice(0, 7)
                const cls = month.completedAt ? 'done' : monthKey === currentMonth ? 'current' : ''
                return <span key={month.id || monthKey} className={`month-dot ${cls}`} />
              })}
            </div>
            <div className="month-labels" aria-hidden="true">
              {months.map((month) => (
                <span key={`label-${month.id || month.month}`}>
                  {formatMonthShort(String(month.month || '').slice(0, 7), lang)}
                </span>
              ))}
            </div>
          </>
        ) : null}
        <div className={`habit-today ${todayClass}`}>
          <i className={`fa-solid ${todayIcon}`} aria-hidden="true" />
          <span>{todayLabel}</span>
        </div>
      </div>
      <div className="habit-card-side">
        {streak > 0 && !archived ? (
          <span className={`chip ${streakUnit === 'weeks' ? 'chip-amber' : 'chip-green'}`}>
            <i className="fa-solid fa-fire" aria-hidden="true" />
            {t(streakUnit === 'weeks' ? 'habitStreakWeeks' : 'habitStreakDays', { count: streak })}
          </span>
        ) : null}
        {archived ? (
          <div className="inline-actions">
            <Button
              variant="secondary"
              className="btn-sm"
              icon="fa-rotate-left"
              loading={pending}
              loadingText={t('saving')}
              onClick={() => onRestore(habit)}
            >
              {t('habitRestore')}
            </Button>
            <Link className="btn btn-soft btn-sm" to={`/habits/${habit.id}`}>
              {t('habitHistory')}
            </Link>
          </div>
        ) : (
          <Link className="btn btn-soft btn-sm" to={`/habits/${habit.id}`}>
            {t('habitHistory')}
          </Link>
        )}
      </div>
    </article>
  )
}
