import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import EmptyState from '../components/EmptyState.jsx'
import ErrorState from '../components/ErrorState.jsx'
import GoalFormModal from '../components/GoalFormModal.jsx'
import LanguageToggle from '../components/LanguageToggle.jsx'
import SegmentedControl from '../components/SegmentedControl.jsx'
import ShimmerBar from '../components/ShimmerBar.jsx'
import YearDropdown from '../components/YearDropdown.jsx'
import { WorkspaceSkeleton } from '../components/Skeleton.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, goalsApi, todayApi } from '../lib/api.js'
import { describeApiError } from '../lib/errors.js'
import { useI18n } from '../lib/i18n.jsx'

const PAGE_LIMIT = 12

export default function GoalsPage() {
  const { t } = useI18n()
  const { refresh } = useAuth()

  const [tab, setTab] = useState('active')
  const [year, setYear] = useState('all')
  const [items, setItems] = useState([])
  const [knownYears, setKnownYears] = useState([])
  const [nextCursor, setNextCursor] = useState(null)
  const [status, setStatus] = useState('loading')
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadError, setLoadError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [today, setToday] = useState(null)
  const [reloadToken, setReloadToken] = useState(0)
  const [pendingId, setPendingId] = useState(null)
  const [modal, setModal] = useState(null)

  const handleUnauthorized = useCallback(() => {
    refresh().catch(() => {})
  }, [refresh])

  useEffect(() => {
    let active = true
    todayApi
      .get()
      .then((data) => {
        if (active) setToday(data)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for tab/year filters
    setStatus('loading')
    setLoadError(null)
    setItems([])
    setNextCursor(null)

    ;(async () => {
      try {
        const result = await goalsApi.list({
          archived: tab === 'archived',
          year: year === 'all' ? undefined : year,
          limit: PAGE_LIMIT,
          signal: controller.signal,
        })
        if (!active) return
        const responseItems = Array.isArray(result?.items) ? result.items : []
        setItems(responseItems)
        if (responseItems.length > 0) {
          setKnownYears((prev) => {
            const merged = new Set(prev)
            for (const goal of responseItems) if (goal.year) merged.add(goal.year)
            const next = [...merged].sort((a, b) => b - a)
            return next.length === prev.length ? prev : next
          })
        }
        setNextCursor(result?.nextCursor || null)
        setStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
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
  }, [tab, year, reloadToken, handleUnauthorized])

  const loadMore = async () => {
    if (!nextCursor || loadingMore) return
    setLoadingMore(true)
    setActionError(null)
    try {
      const result = await goalsApi.list({
        archived: tab === 'archived',
        year: year === 'all' ? undefined : year,
        limit: PAGE_LIMIT,
        cursor: nextCursor,
      })
      setItems((prev) => [
        ...prev,
        ...(Array.isArray(result?.items) ? result.items.filter((g) => !prev.some((p) => p.id === g.id)) : []),
      ])
      setNextCursor(result?.nextCursor || null)
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        handleUnauthorized()
      } else {
        setActionError(err)
      }
    } finally {
      setLoadingMore(false)
    }
  }

  const diaryYear = today?.diaryDay ? Number(String(today.diaryDay).slice(0, 4)) : null

  const yearOptions = useMemo(() => {
    const years = new Set(knownYears)
    if (diaryYear) years.add(diaryYear)
    for (const goal of items) if (goal.year) years.add(goal.year)
    return [...years].sort((a, b) => b - a)
  }, [knownYears, items, diaryYear])

  const totals = useMemo(() => {
    const sum = { goals: items.length, milestones: 0, habits: 0, tasks: 0 }
    for (const goal of items) {
      sum.milestones += Number(goal.counts?.milestones) || 0
      sum.habits += Number(goal.counts?.habits) || 0
      sum.tasks += Number(goal.counts?.tasks) || 0
    }
    return sum
  }, [items])

  const handleSaved = (goal, mode) => {
    setModal(null)
    setActionError(null)
    if (mode === 'updated') {
      setItems((prev) => prev.map((item) => (item.id === goal.id ? { ...item, ...goal } : item)))
      setNotice({ key: 'goalUpdatedToast', vars: { title: goal.title } })
    } else {
      setNotice({ key: 'goalCreatedToast', vars: { title: goal.title } })
      setReloadToken((value) => value + 1)
    }
  }

  const handleUnarchive = async (goal) => {
    if (pendingId) return
    setActionError(null)
    setNotice(null)
    setPendingId(goal.id)
    const previous = items
    setItems((prev) => prev.filter((item) => item.id !== goal.id))
    try {
      const result = await goalsApi.update(goal.id, { archived: false })
      const updated = result?.goal
      setNotice({ key: 'goalUnarchivedToast', vars: { title: updated?.title || goal.title } })
    } catch (err) {
      setItems(previous)
      if (err instanceof ApiError && err.status === 401) {
        handleUnauthorized()
      } else {
        setActionError(err)
      }
    } finally {
      setPendingId(null)
    }
  }

  const actionMessage = actionError ? describeApiError(actionError, t).banner : null

  return (
    <div className="page workspace-page goals-page">
      <ShimmerBar active={loadingMore || Boolean(pendingId)} />

      <header className="page-topbar">
        <div>
          <p className="eyebrow">
            <i className="fa-solid fa-bullseye" aria-hidden="true" />
            <span>
              {t('goalsEyebrow', { count: totals.goals })}{diaryYear ? ` · ${diaryYear}` : ''}
            </span>
          </p>
          <h1>{t('goalsTitle')}</h1>
          <p className="sub">{t('goalsSubtitle')}</p>
        </div>
        <div className="top-actions">
          <span className="desktop-only">
            <LanguageToggle />
          </span>
          <Button icon="fa-plus" onClick={() => setModal({ type: 'create' })}>
            {t('goalNew')}
          </Button>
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

      {status === 'loading' ? (
        <WorkspaceSkeleton label={t('loadingGoals')} variant="grid" />
      ) : status === 'error' ? (
        <ErrorState
          title={t('errorLoadGoals')}
          message={loadError ? describeApiError(loadError, t).banner : t('errUnknown')}
          onRetry={() => setReloadToken((value) => value + 1)}
        />
      ) : (
        <>
          <section className="summary-grid" aria-label={t('goalsOverviewLabel')}>
            <div className="stat-card">
              <div className="stat-icon" aria-hidden="true">
                <i className="fa-solid fa-bullseye" />
              </div>
              <div>
                <strong>{totals.goals}</strong>
                <span>{tab === 'archived' ? t('goalSummaryArchived') : t('goalSummaryActive')}</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon amber" aria-hidden="true">
                <i className="fa-solid fa-flag-checkered" />
              </div>
              <div>
                <strong>{totals.milestones}</strong>
                <span>{t('goalSummaryMilestones')}</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon" aria-hidden="true">
                <i className="fa-solid fa-list-check" />
              </div>
              <div>
                <strong>{totals.habits}</strong>
                <span>{t('goalSummaryHabits')}</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon coral" aria-hidden="true">
                <i className="fa-solid fa-clipboard-check" />
              </div>
              <div>
                <strong>{totals.tasks}</strong>
                <span>{t('goalSummaryTasks')}</span>
              </div>
            </div>
          </section>

          <div className="grid-main">
            <div>
              <div className="filter-bar">
                <SegmentedControl
                  label={t('goalFilterLabel')}
                  value={tab}
                  onChange={(next) => {
                    setTab(next)
                    setNotice(null)
                    setActionError(null)
                  }}
                  options={[
                    { value: 'active', label: t('goalFilterActive'), icon: 'fa-bullseye' },
                    { value: 'archived', label: t('goalFilterArchived'), icon: 'fa-box-archive' },
                  ]}
                />
                <YearDropdown
                  value={year}
                  years={yearOptions}
                  onChange={(next) => {
                    setYear(next)
                    setNotice(null)
                  }}
                  label={t('goalYearFilter')}
                  allLabel={t('goalAllYears')}
                />
              </div>

              {items.length === 0 ? (
                <EmptyState
                  icon={tab === 'archived' ? 'fa-box-archive' : 'fa-bullseye'}
                  title={tab === 'archived' ? t('goalArchivedEmptyTitle') : t('goalEmptyTitle')}
                  body={tab === 'archived' ? t('goalArchivedEmptyBody') : t('goalEmptyBody')}
                  action={
                    tab === 'archived' ? (
                      <Button variant="secondary" onClick={() => setTab('active')}>
                        {t('goalFilterActive')}
                      </Button>
                    ) : (
                      <Button icon="fa-plus" onClick={() => setModal({ type: 'create' })}>
                        {t('goalCreateFirst')}
                      </Button>
                    )
                  }
                />
              ) : (
                <div className="goal-grid">
                  {items.map((goal) => (
                    <GoalCard
                      key={goal.id}
                      goal={goal}
                      pending={pendingId === goal.id}
                      onUnarchive={handleUnarchive}
                      onEdit={() => setModal({ type: 'edit', goal })}
                    />
                  ))}
                  {tab === 'active' ? (
                    <button type="button" className="goal-card goal-create-tile" onClick={() => setModal({ type: 'create' })}>
                      <span className="stat-icon" aria-hidden="true">
                        <i className="fa-solid fa-plus" />
                      </span>
                      <span>
                        <strong>{t('goalCreateTileTitle')}</strong>
                        <small>{t('goalCreateTileBody')}</small>
                      </span>
                    </button>
                  ) : null}
                </div>
              )}

              {nextCursor ? (
                <div className="load-more-row">
                  <Button variant="secondary" icon="fa-chevron-down" loading={loadingMore} loadingText={t('loadingMore')} onClick={loadMore}>
                    {t('goalLoadMore')}
                  </Button>
                </div>
              ) : null}
            </div>

            <div className="stack">
              <section className="card ai-card" aria-labelledby="goal-ai-heading">
                <div className="ai-head">
                  <div className="ai-icon" aria-hidden="true">
                    <i className="fa-solid fa-wand-magic-sparkles" />
                  </div>
                  <div>
                    <h2 id="goal-ai-heading">{t('goalsAiTitle')}</h2>
                    <p className="sub ai-sub">{t('goalsAiBody')}</p>
                  </div>
                </div>
                <Link className="btn btn-primary btn-block" to="/ai">
                  <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
                  <span>{t('goalsAiCta')}</span>
                </Link>
                <p className="privacy-note">
                  <i className="fa-solid fa-circle-info" aria-hidden="true" />
                  <span>{t('aiPrivacy')}</span>
                </p>
              </section>
            </div>
          </div>
        </>
      )}

      {modal ? (
        <GoalFormModal
          goal={modal.type === 'edit' ? modal.goal : null}
          defaultYear={diaryYear}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
          onUnauthorized={handleUnauthorized}
        />
      ) : null}
    </div>
  )
}

function GoalCard({ goal, pending, onUnarchive, onEdit }) {
  const { t } = useI18n()
  const archived = Boolean(goal.archivedAt)
  const counts = goal.counts || {}
  const dueLabel = archived ? t('goalArchivedLabel') : t('goalOpenHint')

  return (
    <article className={`goal-card ${archived ? 'archived' : ''}`}>
      <div className="goal-card-head">
        <h2>{goal.title}</h2>
        <span className={`chip ${archived ? '' : 'chip-green'}`}>{goal.year}</span>
      </div>
      <p className="goal-desc">{goal.description || t('goalNoDescription')}</p>

      <div className="goal-counts">
        <span className="goal-count">
          <i className="fa-solid fa-flag-checkered" aria-hidden="true" />
          {t('goalCountMilestones', { count: counts.milestones || 0 })}
        </span>
        <span className="goal-count">
          <i className="fa-solid fa-list-check" aria-hidden="true" />
          {t('goalCountHabits', { count: counts.habits || 0 })}
        </span>
        <span className="goal-count">
          <i className="fa-solid fa-clipboard-check" aria-hidden="true" />
          {t('goalCountTasks', { count: counts.tasks || 0 })}
        </span>
      </div>

      <div className="goal-footer">
        {archived ? (
          <>
            <span className="chip chip-green">{t('goalArchivedLabel')}</span>
            <div className="inline-actions">
              <Button
                variant="secondary"
                className="btn-sm"
                icon="fa-rotate-left"
                loading={pending}
                loadingText={t('saving')}
                onClick={() => onUnarchive(goal)}
              >
                {t('goalUnarchive')}
              </Button>
              <Link className="text-link" to={`/goals/${goal.id}`}>
                {t('goalOpen')}
              </Link>
            </div>
          </>
        ) : (
          <>
            <span className="small muted">{dueLabel}</span>
            <div className="inline-actions">
              <button
                type="button"
                className="btn-link-icon"
                aria-label={t('goalEditAria', { title: goal.title })}
                title={t('edit')}
                onClick={onEdit}
              >
                <i className="fa-solid fa-pen" aria-hidden="true" />
              </button>
              <Link className="open-link" to={`/goals/${goal.id}`}>
                {t('goalOpen')}
                <i className="fa-solid fa-chevron-right" aria-hidden="true" />
              </Link>
            </div>
          </>
        )}
      </div>
    </article>
  )
}
