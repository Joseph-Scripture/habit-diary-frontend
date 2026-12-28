import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import LanguageToggle from '../components/LanguageToggle.jsx'
import NewHabitModal from '../components/NewHabitModal.jsx'
import ShimmerBar from '../components/ShimmerBar.jsx'
import { TodaySkeleton } from '../components/Skeleton.jsx'
import TodayHabitCard from '../components/TodayHabitCard.jsx'
import { AiCard, JournalCard, MilestonesCard, TasksCard } from '../components/TodayCards.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, checkInsApi, habitsApi, tasksApi, todayApi } from '../lib/api.js'
import { describeApiError } from '../lib/errors.js'
import { displayNameFor, formatLongDate, greetingKey } from '../lib/format.js'
import { useI18n } from '../lib/i18n.jsx'

const SKELETON_DELAY_MS = 120

function mergeTodayData(today, habitList) {
  const todayHabits = Array.isArray(today?.habits) ? today.habits : []
  const allHabits = Array.isArray(habitList?.habits) ? habitList.habits : []
  const seen = new Set(todayHabits.map((habit) => habit.id))
  const extras = allHabits
    .filter((habit) => !seen.has(habit.id))
    .map((habit) => ({
      ...habit,
      expected: false,
      todayCheckIn: null,
      skipBudget: null,
    }))
  return {
    diaryDay: today.diaryDay,
    timezone: today.timezone,
    habits: [...todayHabits, ...extras],
    tasks: Array.isArray(today.tasks) ? today.tasks : [],
    journalEntry: today.journalEntry || null,
    milestones: today.highlights?.milestones || {
      total: 0,
      completed: 0,
      overdue: [],
      dueToday: [],
      upcoming: [],
    },
  }
}

function applyCheckInLocally(habit, nextCheckIn) {
  const budget = habit.skipBudget
  const wasSkipped = habit.todayCheckIn?.status === 'skipped'
  const willSkip = nextCheckIn?.status === 'skipped'
  let skipBudget = budget
  if (budget && wasSkipped !== willSkip) {
    const limit = Math.max(0, Number(budget.limit) || 0)
    const usedPrev = Number.isFinite(Number(budget.used))
      ? Number(budget.used)
      : Math.max(0, limit - (Number(budget.remaining) || 0))
    const used = Math.max(0, Math.min(limit, usedPrev + (willSkip ? 1 : -1)))
    skipBudget = {
      ...budget,
      limit,
      used,
      remaining: Math.max(limit - used, 0),
    }
  }
  return { ...habit, todayCheckIn: nextCheckIn, skipBudget }
}

export default function TodayPage() {
  const { t, lang } = useI18n()
  const { user, refresh } = useAuth()

  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading')
  const [showSkeleton, setShowSkeleton] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [announcement, setAnnouncement] = useState('')
  const [reloadToken, setReloadToken] = useState(0)
  const [pendingHabits, setPendingHabits] = useState({})
  const [pendingTasks, setPendingTasks] = useState({})
  const [refreshing, setRefreshing] = useState(false)
  const [newHabitOpen, setNewHabitOpen] = useState(false)
  const dataRef = useRef(data)
  useEffect(() => {
    dataRef.current = data
  }, [data])

  const handleUnauthorized = useCallback(() => {
    refresh().catch(() => {})
  }, [refresh])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for today data
    setStatus('loading')
    setLoadError(null)
    setShowSkeleton(false)

    const timer = window.setTimeout(() => {
      if (active) setShowSkeleton(true)
    }, SKELETON_DELAY_MS)

    ;(async () => {
      try {
        const [today, habitList] = await Promise.all([
          todayApi.get(controller.signal),
          habitsApi.list({ signal: controller.signal }),
        ])
        if (!active) return
        setData(mergeTodayData(today, habitList))
        setStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          try {
            await refresh()
          } catch {
            // fall through to the error state if the session could not be refreshed
          }
          if (!active) return
          setLoadError(err)
          setStatus('error')
          return
        }
        if (!active) return
        setLoadError(err)
        setStatus('error')
      } finally {
        window.clearTimeout(timer)
        if (active) setShowSkeleton(false)
      }
    })()

    return () => {
      active = false
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [reloadToken, refresh])

  const refreshData = useCallback(async () => {
    const [today, habitList] = await Promise.all([todayApi.get(), habitsApi.list()])
    const merged = mergeTodayData(today, habitList)
    setData(merged)
    setStatus('ready')
    return merged
  }, [])

  const updateHabit = useCallback((habitId, updater) => {
    setData((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        habits: prev.habits.map((habit) => (habit.id === habitId ? updater(habit) : habit)),
      }
    })
  }, [])

  const applyCheckIn = useCallback(
    async (habit, pendingKey, payload, optimisticCheckIn, announce) => {
      const current = dataRef.current
      if (!current) return false
      const diaryDay = current.diaryDay
      const previousHabit = habit

      setActionError(null)
      setNotice(null)
      setPendingHabits((prev) => ({ ...prev, [habit.id]: pendingKey }))
      updateHabit(habit.id, () => applyCheckInLocally(habit, optimisticCheckIn))

      try {
        let savedCheckIn = null
        if (payload) {
          const result = await checkInsApi.upsert(habit.id, diaryDay, payload)
          savedCheckIn = result?.checkIn ?? optimisticCheckIn
        } else {
          await checkInsApi.remove(habit.id, diaryDay)
          savedCheckIn = null
        }
        updateHabit(habit.id, (h) => ({
          ...h,
          todayCheckIn: savedCheckIn ? { ...(h.todayCheckIn || {}), ...savedCheckIn } : null,
        }))
        setAnnouncement(t(announce.key, announce.vars))
        return true
      } catch (err) {
        updateHabit(habit.id, () => previousHabit)
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
          return false
        }
        setActionError(err)
        return false
      } finally {
        setPendingHabits((prev) => {
          if (!(habit.id in prev)) return prev
          const next = { ...prev }
          delete next[habit.id]
          return next
        })
      }
    },
    [handleUnauthorized, t, updateHabit],
  )

  const markDone = useCallback(
    async (habit, amount) => {
      const current = dataRef.current
      if (!current || habit.todayCheckIn?.status) return false
      const payload = { status: 'done' }
      if (amount !== undefined && amount !== null) payload.amount = amount
      const optimisticCheckIn = {
        habitId: habit.id,
        day: current.diaryDay,
        status: 'done',
        amount: amount ?? null,
      }
      return applyCheckIn(habit, 'done', payload, optimisticCheckIn, {
        key: 'checkInAnnounceDone',
        vars: { title: habit.title },
      })
    },
    [applyCheckIn],
  )

  const clearCheckIn = useCallback(
    async (habit) => {
      if (!habit.todayCheckIn?.status) return false
      return applyCheckIn(habit, 'clear', null, null, {
        key: 'checkInAnnounceCleared',
        vars: { title: habit.title },
      })
    },
    [applyCheckIn],
  )

  const toggleSkip = useCallback(
    async (habit) => {
      if (habit.todayCheckIn?.status) return false
      const current = dataRef.current
      if (!current) return false
      const optimisticCheckIn = {
        habitId: habit.id,
        day: current.diaryDay,
        status: 'skipped',
        amount: null,
      }
      return applyCheckIn(habit, 'skip', { status: 'skipped' }, optimisticCheckIn, {
        key: 'checkInAnnounceSkipped',
        vars: { title: habit.title },
      })
    },
    [applyCheckIn],
  )

  const toggleTask = useCallback(
    async (task) => {
      const nextCompleted = !task.completedAt
      const rollback = { completedAt: task.completedAt, updatedAt: task.updatedAt }
      setActionError(null)
      setNotice(null)
      setPendingTasks((prev) => ({ ...prev, [task.id]: true }))
      setData((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          tasks: prev.tasks.map((row) =>
            row.id === task.id
              ? { ...row, completedAt: nextCompleted ? new Date().toISOString() : null }
              : row,
          ),
        }
      })

      try {
        const result = await tasksApi.update(task.id, { completed: nextCompleted })
        const updated = result?.task
        if (updated) {
          setData((prev) => {
            if (!prev) return prev
            return {
              ...prev,
              tasks: prev.tasks.map((row) =>
                row.id === task.id ? { ...row, ...updated } : row,
              ),
            }
          })
        }
        if (nextCompleted) {
          setAnnouncement(t('taskCompletedAnnounce', { title: task.title }))
        }
      } catch (err) {
        setData((prev) => {
          if (!prev) return prev
          return {
            ...prev,
            tasks: prev.tasks.map((row) =>
              row.id === task.id ? { ...row, ...rollback } : row,
            ),
          }
        })
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
          return
        }
        setActionError(err)
      } finally {
        setPendingTasks((prev) => {
          if (!(task.id in prev)) return prev
          const next = { ...prev }
          delete next[task.id]
          return next
        })
      }
    },
    [handleUnauthorized, t],
  )

  const handleCreated = useCallback(
    async (habit) => {
      setNewHabitOpen(false)
      setActionError(null)
      const title = habit?.title || ''
      setNotice({ key: 'newHabitSuccess', vars: { title } })

      if (habit?.id) {
        const schedule = habit.currentSchedule || null
        const canExpect = Boolean(schedule) && !schedule.paused
        setData((prev) => {
          if (!prev) return prev
          if (prev.habits.some((h) => h.id === habit.id)) return prev
          return {
            ...prev,
            habits: [
              ...prev.habits,
              {
                ...habit,
                expected: canExpect,
                todayCheckIn: null,
                skipBudget:
                  canExpect && schedule
                    ? {
                        month: String(prev.diaryDay || '').slice(0, 7),
                        limit: schedule.skipsPerMonth,
                        used: 0,
                        remaining: schedule.skipsPerMonth,
                      }
                    : null,
              },
            ],
          }
        })
      }

      setRefreshing(true)
      try {
        await refreshData()
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
        } else {
          setActionError(err)
        }
      } finally {
        setRefreshing(false)
      }
    },
    [handleUnauthorized, refreshData],
  )

  const derived = useMemo(() => {
    if (!data) return null
    const expectedHabits = data.habits.filter((habit) => habit.expected)
    const doneCount = expectedHabits.filter((habit) => habit.todayCheckIn?.status === 'done').length
    const skippedCount = expectedHabits.filter((habit) => habit.todayCheckIn?.status === 'skipped').length
    const pendingCount = Math.max(0, expectedHabits.length - doneCount - skippedCount)
    const openTasks = data.tasks.filter((task) => !task.completedAt)
    const dueTasks = openTasks.filter((task) => !task.dueDate || task.dueDate <= data.diaryDay)
    const milestones = data.milestones || {}
    const dueSoonMilestones =
      (milestones.overdue?.length || 0) +
      (milestones.dueToday?.length || 0) +
      (milestones.upcoming?.length || 0)
    return {
      expected: expectedHabits.length,
      doneCount,
      skippedCount,
      pendingCount,
      openTaskCount: dueTasks.length,
      dueSoonMilestones,
      percent: expectedHabits.length > 0 ? Math.round((doneCount / expectedHabits.length) * 100) : 0,
    }
  }, [data])

  const closeNewHabit = useCallback(() => setNewHabitOpen(false), [])

  if (status === 'loading') {
    if (showSkeleton) return <TodaySkeleton />
    return (
      <div className="page today-page today-loading" aria-busy="true">
        <ShimmerBar active />
        <span className="sr-only" role="status" aria-live="polite">
          {t('loadingToday')}
        </span>
      </div>
    )
  }

  if (status === 'error' || !data || !derived) {
    const message = loadError ? describeApiError(loadError, t).banner : t('errUnknown')
    return (
      <div className="page today-page">
        <header className="page-topbar">
          <div>
            <h1>{t('navToday')}</h1>
          </div>
          <div className="top-actions">
            <span className="desktop-only">
              <LanguageToggle />
            </span>
          </div>
        </header>
        <div className="card error-card" role="alert">
          <div className="error-card-icon" aria-hidden="true">
            <i className="fa-solid fa-cloud-bolt" />
          </div>
          <h2>{t('errorLoadTitle')}</h2>
          <p>{message}</p>
          <Button icon="fa-rotate-right" onClick={() => setReloadToken((value) => value + 1)}>
            {t('retry')}
          </Button>
        </div>
      </div>
    )
  }

  const {
    expected,
    doneCount,
    pendingCount,
    openTaskCount,
    dueSoonMilestones,
    percent,
  } = derived

  const name = displayNameFor(user)
  const habitCountText =
    pendingCount === 1 ? t('habitCountOne') : t('habitCountMany', { count: pendingCount })
  const taskCountText =
    openTaskCount === 1 ? t('taskCountOne') : t('taskCountMany', { count: openTaskCount })

  let subtitle = t('todaySubtitleClear')
  if (data.habits.length === 0) {
    subtitle = t('todaySubtitleEmpty')
  } else if (pendingCount > 0 && openTaskCount > 0) {
    subtitle = t('todaySubtitleBoth', { habits: habitCountText, tasks: taskCountText })
  } else if (pendingCount > 0) {
    subtitle = t('todaySubtitleHabitsOnly', { habits: habitCountText })
  } else if (openTaskCount > 0) {
    subtitle = t('todaySubtitleTasksOnly', { tasks: taskCountText })
  }

  let momentum = t('todayMomentumEmpty')
  if (expected > 0) {
    momentum =
      doneCount === expected
        ? t('todayMomentumDone', { expected })
        : t('todayMomentumProgress', { percent })
  }

  const habitsHint =
    expected === 0
      ? t('todayHabitsHintEmpty')
      : t('todayHabitsHint', { done: doneCount, expected, pending: pendingCount })

  const actionErrorMessage = actionError ? describeApiError(actionError, t).banner : null

  return (
    <div className="page today-page">
      <ShimmerBar active={refreshing} />

      <header className="page-topbar">
        <div>
          <p className="eyebrow">
            <i className="fa-solid fa-calendar" aria-hidden="true" />
            <span>
              {formatLongDate(data.diaryDay, lang)} · {t('dayRollover')}
            </span>
          </p>
          <h1>{t(greetingKey(), { name })}</h1>
          <p className="sub">{subtitle}</p>
        </div>
        <div className="top-actions">
          <span className="desktop-only">
            <LanguageToggle />
          </span>
          <Button variant="soft" icon="fa-plus" onClick={() => setNewHabitOpen(true)}>
            {t('newHabit')}
          </Button>
        </div>
      </header>

      {notice ? (
        <Alert
          variant="success"
          onDismiss={() => setNotice(null)}
          dismissLabel={t('dismiss')}
        >
          {t(notice.key, notice.vars)}
        </Alert>
      ) : null}

      {actionErrorMessage ? (
        <Alert
          variant="error"
          title={t('errorSummary')}
          onDismiss={() => setActionError(null)}
          dismissLabel={t('dismiss')}
        >
          {actionErrorMessage}
        </Alert>
      ) : null}

      <section className="hero" aria-label={t('todayMomentumTitle')}>
        <div
          className="ring"
          style={{ '--p': percent }}
          role="img"
          aria-label={t('metaHabits', { done: doneCount, expected })}
        >
          <div className="ring-inner">
            <div>
              {doneCount}
              <small>
                {t('ringOf')} {expected}
              </small>
            </div>
          </div>
        </div>
        <div className="hero-copy">
          <h2>{t('todayMomentumTitle')}</h2>
          <p>{momentum}</p>
          <div className="hero-meta">
            <span className="meta-item">
              <i className="fa-solid fa-circle-check" aria-hidden="true" />
              <span>{t('metaHabits', { done: doneCount, expected })}</span>
            </span>
            {openTaskCount > 0 ? (
              <span className="meta-item">
                <i className="fa-solid fa-clipboard-check" aria-hidden="true" />
                <span>
                  {openTaskCount === 1
                    ? t('metaTasksOne')
                    : t('metaTasksMany', { count: openTaskCount })}
                </span>
              </span>
            ) : null}
            {dueSoonMilestones > 0 ? (
              <span className="meta-item">
                <i className="fa-solid fa-flag" aria-hidden="true" />
                <span>
                  {dueSoonMilestones === 1
                    ? t('metaMilestonesOne')
                    : t('metaMilestonesMany', { count: dueSoonMilestones })}
                </span>
              </span>
            ) : null}
          </div>
        </div>
      </section>

      <div className="grid-main">
        <div>
          <div className="section-title">
            <h2>{t('todayHabitsTitle')}</h2>
            <span className="hint">{habitsHint}</span>
          </div>

          {data.habits.length === 0 ? (
            <div className="card empty-state">
              <div className="empty-state-icon" aria-hidden="true">
                <i className="fa-solid fa-seedling" />
              </div>
              <h3>{t('noHabitsTitle')}</h3>
              <p>{t('noHabitsBody')}</p>
              <Button icon="fa-plus" onClick={() => setNewHabitOpen(true)}>
                {t('createFirstHabit')}
              </Button>
            </div>
          ) : (
            <div className="stack">
              {data.habits.map((habit) => (
                <TodayHabitCard
                  key={habit.id}
                  habit={habit}
                  pendingAction={pendingHabits[habit.id] || null}
                  onMarkDone={markDone}
                  onClearCheckIn={clearCheckIn}
                  onToggleSkip={toggleSkip}
                />
              ))}
            </div>
          )}
        </div>

        <div className="stack">
          <TasksCard
            tasks={data.tasks}
            diaryDay={data.diaryDay}
            pendingTasks={pendingTasks}
            onToggleTask={toggleTask}
          />
          <MilestonesCard highlights={data.milestones} diaryDay={data.diaryDay} />
          <JournalCard entry={data.journalEntry} />
          <AiCard />
        </div>
      </div>

      <p className="sr-only" role="status" aria-live="polite">
        {announcement}
      </p>

      {newHabitOpen ? (
        <NewHabitModal
          onClose={closeNewHabit}
          onCreated={handleCreated}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}
    </div>
  )
}
