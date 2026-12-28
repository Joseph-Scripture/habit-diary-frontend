import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import ErrorState from '../components/ErrorState.jsx'
import GoalFormModal from '../components/GoalFormModal.jsx'
import LanguageToggle from '../components/LanguageToggle.jsx'
import Modal from '../components/Modal.jsx'
import NewHabitModal from '../components/NewHabitModal.jsx'
import SegmentedControl from '../components/SegmentedControl.jsx'
import ShimmerBar from '../components/ShimmerBar.jsx'
import TextField from '../components/TextField.jsx'
import { WorkspaceSkeleton } from '../components/Skeleton.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, goalsApi, milestonesApi, tasksApi, todayApi } from '../lib/api.js'
import { describeApiError, focusFirstInvalid } from '../lib/errors.js'
import { daysBetween, formatShortDate, habitAccentFor, habitIconFor } from '../lib/format.js'
import { useI18n } from '../lib/i18n.jsx'

export default function GoalDetailPage() {
  const { goalId } = useParams()
  const navigate = useNavigate()
  const { t, lang } = useI18n()
  const { refresh } = useAuth()

  const [goal, setGoal] = useState(null)
  const [diaryDay, setDiaryDay] = useState(null)
  const [status, setStatus] = useState('loading')
  const [loadError, setLoadError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [pendingMilestones, setPendingMilestones] = useState({})
  const [pendingTasks, setPendingTasks] = useState({})
  const [reordering, setReordering] = useState(false)
  const [bannerBusy, setBannerBusy] = useState(false)
  const [taskFilter, setTaskFilter] = useState('all')
  const [modal, setModal] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [confirmBusy, setConfirmBusy] = useState(false)
  const goalRef = useRef(goal)
  useEffect(() => {
    goalRef.current = goal
  }, [goal])

  const handleUnauthorized = useCallback(() => {
    refresh().catch(() => {})
  }, [refresh])

  useEffect(() => {
    let active = true
    todayApi
      .get()
      .then((data) => {
        if (active) setDiaryDay(data?.diaryDay || null)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for the selected goal
    setStatus('loading')
    setLoadError(null)
    ;(async () => {
      try {
        const result = await goalsApi.get(goalId, controller.signal)
        if (!active) return
        setGoal(result?.goal ?? null)
        setStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) handleUnauthorized()
        if (!active) return
        setLoadError(err)
        setStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [goalId, reloadToken, handleUnauthorized])

  const refreshGoal = useCallback(async () => {
    const result = await goalsApi.get(goalId)
    setGoal(result?.goal ?? null)
    return result?.goal ?? null
  }, [goalId])

  const derived = useMemo(() => {
    if (!goal) return null
    const milestones = Array.isArray(goal.milestones) ? goal.milestones : []
    const tasks = Array.isArray(goal.tasks) ? goal.tasks : []
    const habits = Array.isArray(goal.habits) ? goal.habits : []
    const activeHabits = habits.filter((habit) => !habit.archivedAt)
    const doneMilestones = milestones.filter((m) => m.completedAt).length
    const doneTasks = tasks.filter((task) => task.completedAt).length
    return {
      milestones,
      tasks,
      habits,
      activeHabits,
      doneMilestones,
      doneTasks,
      milestonePercent: milestones.length ? Math.round((doneMilestones / milestones.length) * 100) : 0,
      taskPercent: tasks.length ? Math.round((doneTasks / tasks.length) * 100) : 0,
    }
  }, [goal])

  const filteredTasks = useMemo(() => {
    if (!derived) return []
    if (taskFilter === 'open') return derived.tasks.filter((task) => !task.completedAt)
    if (taskFilter === 'completed') return derived.tasks.filter((task) => Boolean(task.completedAt))
    return derived.tasks
  }, [derived, taskFilter])

  const toggleMilestone = async (milestone) => {
    if (pendingMilestones[milestone.id]) return
    const nextCompleted = !milestone.completedAt
    const rollback = { completedAt: milestone.completedAt, updatedAt: milestone.updatedAt }
    setActionError(null)
    setNotice(null)
    setPendingMilestones((prev) => ({ ...prev, [milestone.id]: true }))
    setGoal((prev) =>
      prev
        ? {
            ...prev,
            milestones: prev.milestones.map((m) =>
              m.id === milestone.id
                ? { ...m, completedAt: nextCompleted ? new Date().toISOString() : null }
                : m,
            ),
          }
        : prev,
    )
    try {
      const result = await milestonesApi.update(milestone.id, { completed: nextCompleted })
      const updated = result?.milestone
      if (updated) {
        setGoal((prev) =>
          prev
            ? {
                ...prev,
                milestones: prev.milestones.map((m) => (m.id === milestone.id ? { ...m, ...updated } : m)),
              }
            : prev,
        )
      }
      if (nextCompleted) setNotice({ key: 'goalMilestoneCompletedToast', vars: { title: milestone.title } })
    } catch (err) {
      setGoal((prev) =>
        prev
          ? {
              ...prev,
              milestones: prev.milestones.map((m) => (m.id === milestone.id ? { ...m, ...rollback } : m)),
            }
          : prev,
      )
      if (err instanceof ApiError && err.status === 401) handleUnauthorized()
      else setActionError(err)
    } finally {
      setPendingMilestones((prev) => {
        const next = { ...prev }
        delete next[milestone.id]
        return next
      })
    }
  }

  const moveMilestone = async (index, direction) => {
    if (reordering) return
    const current = goalRef.current
    if (!current) return
    const list = [...current.milestones]
    const targetIndex = index + direction
    if (targetIndex < 0 || targetIndex >= list.length) return
    const previous = list
    const next = [...list]
    ;[next[index], next[targetIndex]] = [next[targetIndex], next[index]]
    setActionError(null)
    setNotice(null)
    setReordering(true)
    setGoal((prev) => (prev ? { ...prev, milestones: next } : prev))
    try {
      const result = await milestonesApi.reorder(goalId, next.map((m) => m.id))
      if (Array.isArray(result?.milestones)) {
        setGoal((prev) => (prev ? { ...prev, milestones: result.milestones } : prev))
      }
    } catch (err) {
      setGoal((prev) => (prev ? { ...prev, milestones: previous } : prev))
      if (err instanceof ApiError && err.status === 401) handleUnauthorized()
      else setActionError(err)
    } finally {
      setReordering(false)
    }
  }

  const toggleTask = async (task) => {
    if (pendingTasks[task.id]) return
    const nextCompleted = !task.completedAt
    const rollback = { completedAt: task.completedAt, updatedAt: task.updatedAt }
    setActionError(null)
    setNotice(null)
    setPendingTasks((prev) => ({ ...prev, [task.id]: true }))
    setGoal((prev) =>
      prev
        ? {
            ...prev,
            tasks: prev.tasks.map((row) =>
              row.id === task.id
                ? { ...row, completedAt: nextCompleted ? new Date().toISOString() : null }
                : row,
            ),
          }
        : prev,
    )
    try {
      const result = await tasksApi.update(task.id, { completed: nextCompleted })
      const updated = result?.task
      if (updated) {
        setGoal((prev) =>
          prev
            ? {
                ...prev,
                tasks: prev.tasks.map((row) => (row.id === task.id ? { ...row, ...updated } : row)),
              }
            : prev,
        )
      }
      if (nextCompleted) setNotice({ key: 'goalTaskCompletedToast', vars: { title: task.title } })
    } catch (err) {
      setGoal((prev) =>
        prev
          ? {
              ...prev,
              tasks: prev.tasks.map((row) => (row.id === task.id ? { ...row, ...rollback } : row)),
            }
          : prev,
      )
      if (err instanceof ApiError && err.status === 401) handleUnauthorized()
      else setActionError(err)
    } finally {
      setPendingTasks((prev) => {
        const next = { ...prev }
        delete next[task.id]
        return next
      })
    }
  }

  const handleGoalSaved = (updated) => {
    setModal(null)
    setGoal((prev) => ({ ...(prev || {}), ...updated }))
    setNotice({ key: 'goalUpdatedToast', vars: { title: updated.title } })
  }

  const handleMilestoneSaved = (milestone, mode) => {
    setModal(null)
    setActionError(null)
    setGoal((prev) => {
      if (!prev) return prev
      if (mode === 'updated') {
        return {
          ...prev,
          milestones: prev.milestones.map((m) => (m.id === milestone.id ? { ...m, ...milestone } : m)),
        }
      }
      return { ...prev, milestones: [...prev.milestones, milestone] }
    })
    setNotice({
      key: mode === 'updated' ? 'goalMilestoneUpdatedToast' : 'goalMilestoneCreatedToast',
      vars: { title: milestone.title },
    })
  }

  const handleTaskSaved = (task, mode) => {
    setModal(null)
    setActionError(null)
    setGoal((prev) => {
      if (!prev) return prev
      if (mode === 'updated') {
        return { ...prev, tasks: prev.tasks.map((row) => (row.id === task.id ? { ...row, ...task } : row)) }
      }
      return { ...prev, tasks: [...prev.tasks, task] }
    })
    setNotice({
      key: mode === 'updated' ? 'goalTaskUpdatedToast' : 'goalTaskCreatedToast',
      vars: { title: task.title },
    })
  }

  const runConfirm = async () => {
    if (!confirm || confirmBusy) return
    setConfirmBusy(true)
    setActionError(null)
    try {
      if (confirm.kind === 'deleteGoal') {
        await goalsApi.remove(goalId)
        setConfirm(null)
        navigate('/goals', { replace: true })
        return
      }
      if (confirm.kind === 'archive' || confirm.kind === 'unarchive') {
        const archived = confirm.kind === 'archive'
        const result = await goalsApi.update(goalId, { archived })
        setGoal((prev) => ({ ...(prev || {}), ...(result?.goal || {}), archived }))
        setNotice({
          key: archived ? 'goalArchivedToast' : 'goalUnarchivedToast',
          vars: { title: goal?.title || '' },
        })
      } else if (confirm.kind === 'deleteMilestone') {
        const target = confirm.milestone
        await milestonesApi.remove(target.id)
        setGoal((prev) =>
          prev ? { ...prev, milestones: prev.milestones.filter((m) => m.id !== target.id) } : prev,
        )
        setNotice({ key: 'goalMilestoneDeletedToast', vars: { title: target.title } })
      } else if (confirm.kind === 'deleteTask') {
        const target = confirm.task
        await tasksApi.remove(target.id)
        setGoal((prev) => (prev ? { ...prev, tasks: prev.tasks.filter((task) => task.id !== target.id) } : prev))
        setNotice({ key: 'goalTaskDeletedToast', vars: { title: target.title } })
      }
      setConfirm(null)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleUnauthorized()
        setConfirm(null)
      } else {
        setActionError(err)
        setConfirm(null)
      }
    } finally {
      setConfirmBusy(false)
    }
  }

  const handleHabitCreated = async () => {
    setModal(null)
    setBannerBusy(true)
    setActionError(null)
    try {
      await refreshGoal()
      setNotice({ key: 'goalHabitAddedToast', vars: {} })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) handleUnauthorized()
      else setActionError(err)
    } finally {
      setBannerBusy(false)
    }
  }

  if (status === 'loading') {
    return <WorkspaceSkeleton label={t('loadingGoal')} variant="detail" />
  }

  if (status === 'error' || !goal || !derived) {
    return (
      <div className="page workspace-page">
        <Link className="back-line" to="/goals">
          <i className="fa-solid fa-arrow-left" aria-hidden="true" />
          {t('goalDetailBack')}
        </Link>
        <ErrorState
          title={t('errorLoadGoal')}
          message={loadError ? describeApiError(loadError, t).banner : t('errUnknown')}
          onRetry={() => setReloadToken((value) => value + 1)}
        />
      </div>
    )
  }

  const archived = Boolean(goal.archivedAt)
  const actionMessage = actionError ? describeApiError(actionError, t).banner : null

  return (
    <div className="page workspace-page goal-detail-page">
      <ShimmerBar active={bannerBusy || reordering || confirmBusy} />
      <Link className="back-line" to="/goals">
        <i className="fa-solid fa-arrow-left" aria-hidden="true" />
        {t('goalDetailBack')}
      </Link>

      <header className="page-topbar detail-topbar">
        <div className="detail-head-main">
          <div className="detail-icon" aria-hidden="true">
            <i className="fa-solid fa-bullseye" />
          </div>
          <div className="detail-copy">
            <div className="detail-title">
              <h1>{goal.title}</h1>
              <span className="chip chip-green">{goal.year}</span>
              {archived ? (
                <span className="chip chip-amber">{t('goalArchivedLabel')}</span>
              ) : (
                <span className="chip chip-green">{t('goalActiveLabel')}</span>
              )}
            </div>
            {goal.description ? (
              <p className="sub" style={{ maxWidth: 620 }}>
                {goal.description}
              </p>
            ) : null}
          </div>
        </div>
        <div className="top-actions">
          <span className="desktop-only">
            <LanguageToggle />
          </span>
          <Button variant="secondary" icon="fa-pen" onClick={() => setModal({ type: 'editGoal' })}>
            {t('edit')}
          </Button>
          {archived ? (
            <Button
              variant="soft"
              icon="fa-rotate-left"
              disabled={confirmBusy}
              onClick={() => setConfirm({ kind: 'unarchive' })}
            >
              {t('goalUnarchive')}
            </Button>
          ) : (
            <Button
              variant="secondary"
              icon="fa-box-archive"
              disabled={confirmBusy}
              onClick={() => setConfirm({ kind: 'archive' })}
            >
              {t('goalArchive')}
            </Button>
          )}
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

      <section className="summary-grid" aria-label={t('goalProgressLabel')}>
        <div className="stat-card">
          <div className="stat-icon amber" aria-hidden="true">
            <i className="fa-solid fa-flag-checkered" />
          </div>
          <div>
            <strong>
              {derived.doneMilestones} / {derived.milestones.length}
            </strong>
            <span>{t('goalSummaryMilestonesDone')}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon coral" aria-hidden="true">
            <i className="fa-solid fa-clipboard-check" />
          </div>
          <div>
            <strong>
              {derived.doneTasks} / {derived.tasks.length}
            </strong>
            <span>{t('goalSummaryTasksDone')}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon" aria-hidden="true">
            <i className="fa-solid fa-list-check" />
          </div>
          <div>
            <strong>{derived.activeHabits.length}</strong>
            <span>{t('goalSummaryHabits')}</span>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon sky" aria-hidden="true">
            <i className="fa-solid fa-arrow-trend-up" />
          </div>
          <div>
            <strong>{derived.milestonePercent}%</strong>
            <span>{t('goalSummaryMilestoneProgress')}</span>
          </div>
        </div>
      </section>

      <div className="grid-main">
        <div className="stack-lg">
          <section className="card" aria-labelledby="goal-milestones-heading">
            <div className="card-head card-head-between">
              <div>
                <h2 id="goal-milestones-heading">{t('goalMilestonesTitle')}</h2>
                <p className="card-sub">
                  {t('goalMilestonesHint', {
                    done: derived.doneMilestones,
                    total: derived.milestones.length,
                  })}
                </p>
              </div>
              <Button
                variant="soft"
                className="btn-sm"
                icon="fa-plus"
                disabled={archived}
                onClick={() => setModal({ type: 'createMilestone' })}
              >
                {t('goalMilestoneAdd')}
              </Button>
            </div>
            <div className="progress-line" aria-hidden="true" style={{ marginBottom: 12 }}>
              <span style={{ width: `${derived.milestonePercent}%` }} />
            </div>

            {derived.milestones.length === 0 ? (
              <div className="empty-inline">
                <span className="empty-inline-icon" aria-hidden="true">
                  <i className="fa-solid fa-flag-checkered" />
                </span>
                <p className="empty-inline-title">{t('goalMilestoneEmptyTitle')}</p>
                <p className="empty-inline-body">{t('goalMilestoneEmptyBody')}</p>
                {!archived ? (
                  <Button variant="soft" icon="fa-plus" onClick={() => setModal({ type: 'createMilestone' })}>
                    {t('goalMilestoneAdd')}
                  </Button>
                ) : null}
              </div>
            ) : (
              <ul className="milestone-list">
                {derived.milestones.map((milestone, index) => {
                  const done = Boolean(milestone.completedAt)
                  const pending = Boolean(pendingMilestones[milestone.id])
                  const chip = milestoneDueChip(milestone, t, lang, diaryDay)
                  return (
                    <li
                      key={milestone.id}
                      className={`milestone-item ${done ? 'is-completed' : ''}`}
                    >
                      <button
                        type="button"
                        className="check-circle-btn"
                        aria-pressed={done}
                        disabled={pending || archived}
                        aria-label={
                          done
                            ? t('goalMilestoneReopenAria', { title: milestone.title })
                            : t('goalMilestoneCompleteAria', { title: milestone.title })
                        }
                        aria-busy={pending || undefined}
                        onClick={() => toggleMilestone(milestone)}
                      >
                        <span className={`check-circle ${done ? 'checked' : ''}`} aria-hidden="true">
                          {pending ? (
                            <i className="fa-solid fa-circle-notch fa-spin" />
                          ) : (
                            <i className="fa-solid fa-check" />
                          )}
                        </span>
                      </button>
                      <div className="row-body">
                        <div className="ms-title-row">
                          <span className="ms-title">{milestone.title}</span>
                          {done ? <span className="chip chip-green">{t('goalMilestoneDoneLabel')}</span> : null}
                        </div>
                        {milestone.description ? <p className="ms-desc">{milestone.description}</p> : null}
                        {chip ? (
                          <div className="ms-meta">
                            <span className={chip.className}>
                              <i className={`fa-solid ${chip.icon}`} aria-hidden="true" />
                              {chip.label}
                            </span>
                          </div>
                        ) : null}
                      </div>
                      <div className="inline-actions">
                        {!archived ? (
                          <>
                            <div className="ms-move">
                              <button
                                type="button"
                                className="btn-link-icon"
                                aria-label={t('goalMilestoneMoveUp', { title: milestone.title })}
                                title={t('goalMilestoneMoveUpShort')}
                                disabled={index === 0 || reordering}
                                onClick={() => moveMilestone(index, -1)}
                              >
                                <i className="fa-solid fa-arrow-up" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                className="btn-link-icon"
                                aria-label={t('goalMilestoneMoveDown', { title: milestone.title })}
                                title={t('goalMilestoneMoveDownShort')}
                                disabled={index === derived.milestones.length - 1 || reordering}
                                onClick={() => moveMilestone(index, 1)}
                              >
                                <i className="fa-solid fa-arrow-down" aria-hidden="true" />
                              </button>
                            </div>
                            <button
                              type="button"
                              className="btn-link-icon"
                              aria-label={t('goalMilestoneEditAria', { title: milestone.title })}
                              title={t('edit')}
                              onClick={() => setModal({ type: 'editMilestone', milestone })}
                            >
                              <i className="fa-solid fa-pen" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              className="btn-link-icon danger"
                              aria-label={t('goalMilestoneDeleteAria', { title: milestone.title })}
                              title={t('delete')}
                              onClick={() => setConfirm({ kind: 'deleteMilestone', milestone })}
                            >
                              <i className="fa-solid fa-trash-can" aria-hidden="true" />
                            </button>
                          </>
                        ) : null}
                      </div>
                    </li>
                  )
                })}
              </ul>
            )}
          </section>

          <section className="card" aria-labelledby="goal-tasks-heading">
            <div className="card-head card-head-between">
              <div>
                <h2 id="goal-tasks-heading">{t('goalTasksTitle')}</h2>
                <p className="card-sub">
                  {t('goalTasksHint', { done: derived.doneTasks, total: derived.tasks.length })}
                </p>
              </div>
              <Button
                variant="soft"
                className="btn-sm"
                icon="fa-plus"
                disabled={archived}
                onClick={() => setModal({ type: 'createTask' })}
              >
                {t('goalTaskAdd')}
              </Button>
            </div>

            {derived.tasks.length > 2 ? (
              <div className="task-filter-row">
                <SegmentedControl
                  size="sm"
                  label={t('goalTaskFilterLabel')}
                  value={taskFilter}
                  onChange={setTaskFilter}
                  options={[
                    { value: 'all', label: t('goalTaskFilterAll') },
                    { value: 'open', label: t('goalTaskFilterOpen') },
                    { value: 'completed', label: t('goalTaskFilterCompleted') },
                  ]}
                />
              </div>
            ) : null}

            {derived.tasks.length === 0 ? (
              <div className="empty-inline">
                <span className="empty-inline-icon" aria-hidden="true">
                  <i className="fa-solid fa-clipboard-list" />
                </span>
                <p className="empty-inline-title">{t('goalTaskEmptyTitle')}</p>
                <p className="empty-inline-body">{t('goalTaskEmptyBody')}</p>
                {!archived ? (
                  <Button variant="soft" icon="fa-plus" onClick={() => setModal({ type: 'createTask' })}>
                    {t('goalTaskAdd')}
                  </Button>
                ) : null}
              </div>
            ) : filteredTasks.length === 0 ? (
              <p className="empty-inline-body" style={{ textAlign: 'center', padding: '12px 0' }}>
                {t('goalTaskNoMatch')}
              </p>
            ) : (
              <ul className="task-list">
                {filteredTasks.map((task) => {
                  const completed = Boolean(task.completedAt)
                  const pending = Boolean(pendingTasks[task.id])
                  const milestone = task.milestoneId
                    ? derived.milestones.find((m) => m.id === task.milestoneId)
                    : null
                  const chip = taskDueChip(task, t, lang, diaryDay)
                  return (
                    <li key={task.id} className={`task-item ${completed ? 'is-completed' : ''}`}>
                      <button
                        type="button"
                        className="check-circle-btn"
                        aria-pressed={completed}
                        disabled={pending}
                        aria-label={
                          completed
                            ? t('goalTaskReopenAria', { title: task.title })
                            : t('goalTaskCompleteAria', { title: task.title })
                        }
                        aria-busy={pending || undefined}
                        onClick={() => toggleTask(task)}
                      >
                        <span className={`check-circle ${completed ? 'checked' : ''}`} aria-hidden="true">
                          {pending ? (
                            <i className="fa-solid fa-circle-notch fa-spin" />
                          ) : (
                            <i className="fa-solid fa-check" />
                          )}
                        </span>
                      </button>
                      <div className="row-body">
                        <div className={`row-title ${completed ? 'completed' : ''}`}>{task.title}</div>
                        <div className="row-meta">
                          {chip ? (
                            <span className={chip.className}>
                              <i className={`fa-solid ${chip.icon}`} aria-hidden="true" />
                              {chip.label}
                            </span>
                          ) : (
                            <span>{t('goalTaskNoDue')}</span>
                          )}
                          {milestone ? <span className="row-meta-sep">{milestone.title}</span> : null}
                        </div>
                      </div>
                      {!archived ? (
                        <div className="task-actions">
                          <button
                            type="button"
                            className="btn-link-icon"
                            aria-label={t('goalTaskEditAria', { title: task.title })}
                            title={t('edit')}
                            onClick={() => setModal({ type: 'editTask', task })}
                          >
                            <i className="fa-solid fa-pen" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="btn-link-icon danger"
                            aria-label={t('goalTaskDeleteAria', { title: task.title })}
                            title={t('delete')}
                            onClick={() => setConfirm({ kind: 'deleteTask', task })}
                          >
                            <i className="fa-solid fa-trash-can" aria-hidden="true" />
                          </button>
                        </div>
                      ) : null}
                    </li>
                  )
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="stack">
          <section className="card" aria-labelledby="goal-habits-heading">
            <div className="card-head">
              <h2 id="goal-habits-heading">{t('goalHabitsTitle')}</h2>
              <span className="chip">{derived.habits.length}</span>
            </div>
            {derived.habits.length === 0 ? (
              <div className="empty-inline">
                <span className="empty-inline-icon" aria-hidden="true">
                  <i className="fa-solid fa-list-check" />
                </span>
                <p className="empty-inline-title">{t('goalHabitsEmptyTitle')}</p>
                <p className="empty-inline-body">{t('goalHabitsEmptyBody')}</p>
              </div>
            ) : (
              <div>
                {derived.habits.map((habit) => {
                  const schedule = habit.currentSchedule
                  const times = !schedule
                    ? t('habitNoSchedule')
                    : schedule.timesPerWeek === 7
                      ? t('dailyChip')
                      : t('timesPerWeekChip', { count: schedule.timesPerWeek })
                  return (
                    <Link key={habit.id} className="goal-habit-row" to={`/habits/${habit.id}`}>
                      <span className={`habit-icon ${habitAccentFor(habit.id)}`} aria-hidden="true">
                        <i className={`fa-solid ${habitIconFor(habit.id)}`} />
                      </span>
                      <span className="g-body">
                        <span className="g-name">{habit.title}</span>
                        <span className="g-meta">
                          {times}
                          {schedule?.paused ? ` · ${t('habitPausedChip')}` : ''}
                          {habit.archivedAt ? ` · ${t('goalArchivedLabel')}` : ''}
                        </span>
                      </span>
                      <span className="g-side">
                        <i className="fa-solid fa-chevron-right small muted" aria-hidden="true" />
                      </span>
                    </Link>
                  )
                })}
              </div>
            )}
            {!archived ? (
              <Button
                variant="soft"
                className="btn-block"
                icon="fa-plus"
                style={{ marginTop: derived.habits.length ? 12 : 0 }}
                onClick={() => setModal({ type: 'createHabit' })}
              >
                {t('goalHabitAdd')}
              </Button>
            ) : null}
          </section>

          {!archived ? (
            <section className="card ai-card" aria-labelledby="goal-ai-heading">
              <div className="ai-head">
                <div className="ai-icon" aria-hidden="true">
                  <i className="fa-solid fa-wand-magic-sparkles" />
                </div>
                <div>
                  <h2 id="goal-ai-heading">{t('goalAiTitle')}</h2>
                  <p className="sub ai-sub">{t('goalAiBody')}</p>
                </div>
              </div>
              <Link
                className="btn btn-primary btn-block"
                to={`/ai?goalId=${encodeURIComponent(goal.id)}&kind=plan_goal`}
              >
                <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
                <span>{t('goalAiCta')}</span>
              </Link>
              <p className="privacy-note">
                <i className="fa-solid fa-circle-info" aria-hidden="true" />
                <span>{t('aiPrivacy')}</span>
              </p>
            </section>
          ) : null}

          <section className="card danger-zone" aria-labelledby="goal-danger-heading">
            <div className="card-head" style={{ marginBottom: 6 }}>
              <h2 id="goal-danger-heading">{t('goalDangerTitle')}</h2>
            </div>
            <p className="danger-note">{t('goalDangerBody')}</p>
            <div className="proposal-actions inline-actions" style={{ marginTop: 12 }}>
              {archived ? (
                <Button
                  variant="secondary"
                  className="btn-sm"
                  icon="fa-rotate-left"
                  disabled={confirmBusy}
                  onClick={() => setConfirm({ kind: 'unarchive' })}
                >
                  {t('goalUnarchive')}
                </Button>
              ) : (
                <Button
                  variant="secondary"
                  className="btn-sm"
                  icon="fa-box-archive"
                  disabled={confirmBusy}
                  onClick={() => setConfirm({ kind: 'archive' })}
                >
                  {t('goalArchive')}
                </Button>
              )}
              <Button
                variant="danger"
                className="btn-sm"
                icon="fa-trash-can"
                disabled={confirmBusy}
                onClick={() => setConfirm({ kind: 'deleteGoal' })}
              >
                {t('goalDelete')}
              </Button>
            </div>
          </section>
        </div>
      </div>

      {modal?.type === 'editGoal' ? (
        <GoalFormModal
          goal={goal}
          defaultYear={goal.year}
          onClose={() => setModal(null)}
          onSaved={handleGoalSaved}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}

      {modal?.type === 'createMilestone' || modal?.type === 'editMilestone' ? (
        <MilestoneFormModal
          goalId={goalId}
          milestone={modal.type === 'editMilestone' ? modal.milestone : null}
          onClose={() => setModal(null)}
          onSaved={handleMilestoneSaved}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}

      {modal?.type === 'createTask' || modal?.type === 'editTask' ? (
        <TaskFormModal
          goalId={goalId}
          task={modal.type === 'editTask' ? modal.task : null}
          milestones={derived.milestones}
          onClose={() => setModal(null)}
          onSaved={handleTaskSaved}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}

      {modal?.type === 'createHabit' ? (
        <NewHabitModal
          goals={[goal]}
          defaultGoalId={goal.id}
          lockGoal
          milestones={derived.milestones}
          onClose={() => setModal(null)}
          onCreated={handleHabitCreated}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}

      {confirm ? (
        <ConfirmDialog
          title={confirmTitle(confirm, t)}
          message={confirmMessage(confirm, goal, t)}
          confirmLabel={confirmLabel(confirm, t)}
          cancelLabel={t('cancel')}
          loadingText={t(confirm.kind === 'deleteTask' || confirm.kind === 'deleteMilestone' || confirm.kind === 'deleteGoal' ? 'deleting' : 'saving')}
          danger={confirm.kind === 'deleteGoal' || confirm.kind === 'deleteMilestone' || confirm.kind === 'deleteTask' || confirm.kind === 'archive'}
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

function milestoneDueChip(milestone, t, lang, today) {
  if (milestone.completedAt || !milestone.dueDate) return null
  const date = formatShortDate(milestone.dueDate, lang)
  const diff = daysBetween(today, milestone.dueDate)
  if (diff !== null && diff < 0) {
    return { className: 'chip chip-coral', icon: 'fa-clock', label: t('milestoneOverdueChip', { date }) }
  }
  if (diff === 0) return { className: 'chip chip-amber', icon: 'fa-calendar', label: t('milestoneDueTodayChip') }
  if (diff === 1) {
    return { className: 'chip chip-amber', icon: 'fa-calendar', label: t('milestoneDueTomorrowChip', { date }) }
  }
  if (diff !== null && diff <= 7) {
    return { className: 'chip chip-amber', icon: 'fa-calendar', label: t('milestoneDueInChip', { days: diff, date }) }
  }
  return { className: 'chip', icon: 'fa-calendar', label: t('milestoneUpcomingChip', { date }) }
}

function taskDueChip(task, t, lang, today) {
  if (!task.dueDate) return null
  const date = formatShortDate(task.dueDate, lang)
  const diff = daysBetween(today, task.dueDate)
  if (task.completedAt) {
    return { className: 'chip', icon: 'fa-calendar', label: t('goalTaskDueOn', { date }) }
  }
  if (diff !== null && diff < 0) {
    return { className: 'chip chip-coral', icon: 'fa-clock', label: t('overdueChip', { date }) }
  }
  if (diff === 0) return { className: 'chip chip-amber', icon: 'fa-calendar', label: t('dueTodayChip') }
  if (diff === 1) {
    return { className: 'chip chip-amber', icon: 'fa-calendar', label: t('dueTomorrowChip', { date }) }
  }
  return { className: 'chip', icon: 'fa-calendar', label: t('goalTaskDueOn', { date }) }
}

function confirmTitle(confirm, t) {
  switch (confirm.kind) {
    case 'deleteGoal':
      return t('goalDeleteConfirmTitle')
    case 'archive':
      return t('goalArchiveConfirmTitle')
    case 'unarchive':
      return t('goalUnarchiveConfirmTitle')
    case 'deleteMilestone':
      return t('goalMilestoneDeleteConfirmTitle')
    case 'deleteTask':
      return t('goalTaskDeleteConfirmTitle')
    default:
      return t('confirm')
  }
}

function confirmMessage(confirm, goal, t) {
  switch (confirm.kind) {
    case 'deleteGoal':
      return t(goal.habits?.some((habit) => !habit.archivedAt) ? 'goalDeleteConfirmBodyLinked' : 'goalDeleteConfirmBody', { title: goal.title })
    case 'archive':
      return t('goalArchiveConfirmBody', { title: goal.title })
    case 'unarchive':
      return t('goalUnarchiveConfirmBody', { title: goal.title })
    case 'deleteMilestone':
      return t('goalMilestoneDeleteConfirmBody', { title: confirm.milestone.title })
    case 'deleteTask':
      return t('goalTaskDeleteConfirmBody', { title: confirm.task.title })
    default:
      return ''
  }
}

function confirmLabel(confirm, t) {
  switch (confirm.kind) {
    case 'deleteGoal':
      return t('goalDelete')
    case 'archive':
      return t('goalArchive')
    case 'unarchive':
      return t('goalUnarchive')
    case 'deleteMilestone':
    case 'deleteTask':
      return t('delete')
    default:
      return t('confirm')
  }
}

function MilestoneFormModal({ goalId, milestone, onClose, onSaved, onUnauthorized }) {
  const { t } = useI18n()
  const editing = Boolean(milestone?.id)
  const formRef = useRef(null)
  const [title, setTitle] = useState(milestone?.title || '')
  const [description, setDescription] = useState(milestone?.description || '')
  const [dueDate, setDueDate] = useState(milestone?.dueDate || '')
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setBanner(null)
    const next = {}
    const trimmedTitle = title.trim()
    if (!trimmedTitle) next.title = t('errTitleRequired')
    else if (trimmedTitle.length > 200) next.title = t('errTitleLong')
    if (description.trim().length > 2000) next.description = t('errDescriptionLong')
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) next.dueDate = t('errDueDateInvalid')
    setErrors(next)
    if (Object.keys(next).length) {
      focusFirstInvalid(formRef)
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        title: trimmedTitle,
        description: description.trim() || null,
        dueDate: dueDate || null,
      }
      const result = editing
        ? await milestonesApi.update(milestone.id, payload)
        : await milestonesApi.create(goalId, payload)
      await onSaved?.(result?.milestone ?? result, editing ? 'updated' : 'created')
    } catch (err) {
      if (err?.status === 401) {
        await onUnauthorized?.()
        return
      }
      const described = describeApiError(err, t)
      const f = described.fieldErrors || {}
      setErrors({ title: f.title, description: f.description, dueDate: f.dueDate })
      setBanner(described.banner)
      focusFirstInvalid(formRef)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title={editing ? t('goalMilestoneEdit') : t('goalMilestoneAdd')}
      subtitle={t('goalMilestoneFormSubtitle')}
      onClose={onClose}
      busy={submitting}
      closeLabel={t('closeDialog')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t('cancel')}
          </Button>
          <Button type="submit" form="milestone-form" loading={submitting} loadingText={t('saving')} icon="fa-check">
            {editing ? t('saveChanges') : t('goalMilestoneAdd')}
          </Button>
        </>
      }
    >
      {banner ? (
        <Alert variant="error" title={t('errorSummary')}>
          {banner}
        </Alert>
      ) : null}
      <form id="milestone-form" ref={formRef} className="auth-form modal-form" onSubmit={submit} noValidate>
        <TextField
          label={t('goalMilestoneTitleLabel')}
          id="milestone-title"
          name="title"
          placeholder={t('goalMilestoneTitlePlaceholder')}
          icon="fa-flag-checkered"
          required
          maxLength={200}
          value={title}
          error={errors.title}
          data-autofocus="true"
          onChange={(event) => {
            setTitle(event.target.value)
            setErrors((prev) => ({ ...prev, title: undefined }))
          }}
        />
        <div className={`field ${errors.description ? 'has-error' : ''}`}>
          <label htmlFor="milestone-description" className="field-label">
            <span>{t('goalMilestoneDescLabel')}</span>
            <span className="field-optional">{t('optional')}</span>
          </label>
          <textarea
            id="milestone-description"
            className="input"
            rows={3}
            maxLength={2000}
            placeholder={t('goalMilestoneDescPlaceholder')}
            value={description}
            aria-invalid={errors.description ? 'true' : undefined}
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
        <TextField
          label={t('goalMilestoneDueLabel')}
          id="milestone-due"
          name="dueDate"
          type="date"
          value={dueDate}
          error={errors.dueDate}
          hint={t('goalMilestoneDueHint')}
          onChange={(event) => {
            setDueDate(event.target.value)
            setErrors((prev) => ({ ...prev, dueDate: undefined }))
          }}
        />
      </form>
    </Modal>
  )
}

function TaskFormModal({ goalId, task, milestones, onClose, onSaved, onUnauthorized }) {
  const { t } = useI18n()
  const editing = Boolean(task?.id)
  const formRef = useRef(null)
  const [title, setTitle] = useState(task?.title || '')
  const [dueDate, setDueDate] = useState(task?.dueDate || '')
  const [milestoneId, setMilestoneId] = useState(task?.milestoneId ? String(task.milestoneId) : '')
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setBanner(null)
    const next = {}
    const trimmedTitle = title.trim()
    if (!trimmedTitle) next.title = t('errTitleRequired')
    else if (trimmedTitle.length > 200) next.title = t('errTitleLong')
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) next.dueDate = t('errDueDateInvalid')
    setErrors(next)
    if (Object.keys(next).length) {
      focusFirstInvalid(formRef)
      return
    }
    setSubmitting(true)
    try {
      const payload = {
        title: trimmedTitle,
        dueDate: dueDate || null,
        milestoneId: milestoneId ? Number(milestoneId) : null,
      }
      const result = editing
        ? await tasksApi.update(task.id, payload)
        : await tasksApi.create(goalId, payload)
      await onSaved?.(result?.task ?? result, editing ? 'updated' : 'created')
    } catch (err) {
      if (err?.status === 401) {
        await onUnauthorized?.()
        return
      }
      const described = describeApiError(err, t)
      const f = described.fieldErrors || {}
      setErrors({ title: f.title, dueDate: f.dueDate, milestoneId: f.milestoneId })
      setBanner(described.banner)
      focusFirstInvalid(formRef)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Modal
      title={editing ? t('goalTaskEdit') : t('goalTaskAdd')}
      subtitle={t('goalTaskFormSubtitle')}
      onClose={onClose}
      busy={submitting}
      closeLabel={t('closeDialog')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {t('cancel')}
          </Button>
          <Button type="submit" form="task-form" loading={submitting} loadingText={t('saving')} icon="fa-check">
            {editing ? t('saveChanges') : t('goalTaskAdd')}
          </Button>
        </>
      }
    >
      {banner ? (
        <Alert variant="error" title={t('errorSummary')}>
          {banner}
        </Alert>
      ) : null}
      <form id="task-form" ref={formRef} className="auth-form modal-form" onSubmit={submit} noValidate>
        <TextField
          label={t('goalTaskTitleLabel')}
          id="task-title"
          name="title"
          placeholder={t('goalTaskTitlePlaceholder')}
          icon="fa-clipboard-check"
          required
          maxLength={200}
          value={title}
          error={errors.title}
          data-autofocus="true"
          onChange={(event) => {
            setTitle(event.target.value)
            setErrors((prev) => ({ ...prev, title: undefined }))
          }}
        />
        <div className="form-row-2">
          <TextField
            label={t('goalTaskDueLabel')}
            id="task-due"
            name="dueDate"
            type="date"
            value={dueDate}
            error={errors.dueDate}
            onChange={(event) => {
              setDueDate(event.target.value)
              setErrors((prev) => ({ ...prev, dueDate: undefined }))
            }}
          />
          <div className={`field ${errors.milestoneId ? 'has-error' : ''}`}>
            <label htmlFor="task-milestone" className="field-label">
              <span>{t('goalTaskMilestoneLabel')}</span>
              <span className="field-optional">{t('optional')}</span>
            </label>
            <select
              id="task-milestone"
              className="input"
              value={milestoneId}
              onChange={(event) => {
                setMilestoneId(event.target.value)
                setErrors((prev) => ({ ...prev, milestoneId: undefined }))
              }}
            >
              <option value="">{t('goalTaskNoMilestone')}</option>
              {milestones.map((milestone) => (
                <option key={milestone.id} value={milestone.id}>
                  {milestone.title}
                </option>
              ))}
            </select>
            {errors.milestoneId ? (
              <p className="field-error" role="alert">
                <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                <span>{errors.milestoneId}</span>
              </p>
            ) : null}
          </div>
        </div>
      </form>
    </Modal>
  )
}
