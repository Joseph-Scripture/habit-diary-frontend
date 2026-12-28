import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import EmptyState from '../components/EmptyState.jsx'
import LanguageToggle from '../components/LanguageToggle.jsx'
import ShimmerBar from '../components/ShimmerBar.jsx'
import { Skeleton } from '../components/Skeleton.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, aiApi, goalsApi, habitsApi, milestonesApi, tasksApi } from '../lib/api.js'
import { describeApiError } from '../lib/errors.js'
import { formatAmount } from '../lib/format.js'
import { useI18n } from '../lib/i18n.jsx'

const KINDS = [
  { value: 'plan_goal', icon: 'fa-diagram-project', titleKey: 'aiKindPlanTitle', descKey: 'aiKindPlanDesc' },
  {
    value: 'break_down_milestone',
    icon: 'fa-list-check',
    titleKey: 'aiKindBreakdownTitle',
    descKey: 'aiKindBreakdownDesc',
  },
  { value: 'suggest_habits', icon: 'fa-repeat', titleKey: 'aiKindHabitsTitle', descKey: 'aiKindHabitsDesc' },
]

const GROUPS_BY_KIND = {
  plan_goal: [
    { key: 'milestones', type: 'milestone', labelKey: 'aiGroupMilestones', typeLabelKey: 'aiTypeMilestone' },
    { key: 'habits', type: 'habit', labelKey: 'aiGroupHabits', typeLabelKey: 'aiTypeHabit' },
  ],
  break_down_milestone: [
    { key: 'tasks', type: 'task', labelKey: 'aiGroupTasks', typeLabelKey: 'aiTypeTask' },
    { key: 'habits', type: 'habit', labelKey: 'aiGroupHabits', typeLabelKey: 'aiTypeHabit' },
  ],
  suggest_habits: [
    { key: 'habits', type: 'habit', labelKey: 'aiGroupHabits', typeLabelKey: 'aiTypeHabit' },
  ],
}

const TYPE_LABEL_KEYS = {
  milestone: 'aiTypeMilestone',
  task: 'aiTypeTask',
  habit: 'aiTypeHabit',
}

function retryText(seconds, t) {
  if (seconds >= 3600) {
    return t('aiRetryHours', { count: Math.ceil(seconds / 3600) })
  }
  if (seconds >= 60) {
    return t('aiRetryMinutes', { count: Math.ceil(seconds / 60) })
  }
  return t('aiRetrySeconds', { count: Math.max(1, seconds) })
}

export default function AiPage() {
  const { t } = useI18n()
  const { refresh } = useAuth()
  const [searchParams] = useSearchParams()

  const requestedKind = searchParams.get('kind')
  const requestedGoalId = searchParams.get('goalId') || ''
  const initialKind = KINDS.some((item) => item.value === requestedKind) ? requestedKind : 'plan_goal'
  const initialGoalId = /^\d+$/.test(requestedGoalId) ? requestedGoalId : ''

  const [goals, setGoals] = useState([])
  const [goalsStatus, setGoalsStatus] = useState('loading')
  const [goalsError, setGoalsError] = useState(null)
  const [goalsReload, setGoalsReload] = useState(0)

  const [kind, setKind] = useState(initialKind)
  const [goalId, setGoalId] = useState(initialGoalId)
  const [milestones, setMilestones] = useState([])
  const [milestonesStatus, setMilestonesStatus] = useState('idle')
  const [milestonesReload, setMilestonesReload] = useState(0)
  const [milestoneId, setMilestoneId] = useState('')

  const [generating, setGenerating] = useState(false)
  const [requestError, setRequestError] = useState(null)
  const [fieldErrors, setFieldErrors] = useState({})
  const [retryLeft, setRetryLeft] = useState(0)

  const [proposals, setProposals] = useState([])
  const [resultsMeta, setResultsMeta] = useState(null)
  const [emptyResult, setEmptyResult] = useState(false)
  const [accepting, setAccepting] = useState(false)
  const [acceptNotice, setAcceptNotice] = useState(null)
  const [acceptError, setAcceptError] = useState(null)

  const kindRefs = useRef({})
  const resultRef = useRef(null)

  const handleUnauthorized = useCallback(() => {
    refresh().catch(() => {})
  }, [refresh])

  // Active goals (paginated through all pages).
  useEffect(() => {
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for active goals
    setGoalsStatus('loading')
    setGoalsError(null)
    ;(async () => {
      try {
        const items = []
        let cursor
        for (let page = 0; page < 10; page += 1) {
          const result = await goalsApi.list({ archived: false, limit: 100, cursor, signal: controller.signal })
          const pageItems = Array.isArray(result?.items) ? result.items : []
          items.push(...pageItems)
          cursor = result?.nextCursor || null
          if (!cursor) break
        }
        if (!active) return
        setGoals(items)
        setGoalId((prev) => {
          if (prev && items.some((goal) => String(goal.id) === String(prev))) return prev
          return items[0] ? String(items[0].id) : ''
        })
        setGoalsStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
          return
        }
        if (!active) return
        setGoalsError(err)
        setGoalsStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [goalsReload, handleUnauthorized])

  // Milestones of the selected goal when breaking one down.
  useEffect(() => {
    if (kind !== 'break_down_milestone' || !goalId) {
      // oxlint-disable-next-line react/set-state-in-effect -- clear milestones when not breaking one down
      setMilestones([])
      setMilestonesStatus('idle')
      return undefined
    }
    const controller = new AbortController()
    let active = true
    setMilestonesStatus('loading')
    setMilestoneId('')
    ;(async () => {
      try {
        const result = await goalsApi.get(goalId, controller.signal)
        if (!active) return
        const list = Array.isArray(result?.goal?.milestones) ? result.goal.milestones : []
        setMilestones(list)
        setMilestonesStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
          return
        }
        if (!active) return
        setMilestonesStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [kind, goalId, milestonesReload, handleUnauthorized])

  // Retry-After countdown.
  useEffect(() => {
    if (retryLeft <= 0) return undefined
    const timer = window.setTimeout(() => setRetryLeft((value) => Math.max(0, value - 1)), 1000)
    return () => window.clearTimeout(timer)
  }, [retryLeft])

  const selectedGoal = useMemo(
    () => goals.find((goal) => String(goal.id) === String(goalId)) || null,
    [goals, goalId],
  )

  const clearResults = () => {
    setProposals([])
    setResultsMeta(null)
    setEmptyResult(false)
    setAcceptNotice(null)
    setAcceptError(null)
  }

  const changeKind = (value) => {
    if (value === kind || generating || accepting) return
    setKind(value)
    setFieldErrors({})
    setRequestError(null)
    clearResults()
    if (value !== 'break_down_milestone') {
      setMilestoneId('')
      setMilestones([])
      setMilestonesStatus('idle')
    }
  }

  const changeGoal = (value) => {
    if (generating || accepting) return
    setGoalId(value)
    setMilestoneId('')
    setFieldErrors({})
    setRequestError(null)
    clearResults()
  }

  const submit = async (event) => {
    event.preventDefault()
    if (generating || accepting || retryLeft > 0) return
    const nextErrors = {}
    if (!goalId) nextErrors.goalId = t('aiGoalRequired')
    if (kind === 'break_down_milestone' && !milestoneId) nextErrors.milestoneId = t('aiMilestoneRequired')
    setFieldErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setRequestError(null)
    clearResults()
    setGenerating(true)
    try {
      const payload = { kind, goalId: Number(goalId) }
      if (kind === 'break_down_milestone') payload.milestoneId = Number(milestoneId)
      const response = await aiApi.suggestions(payload)
      const resultKind = response?.kind || kind
      const groups = response?.suggestions && typeof response.suggestions === 'object' ? response.suggestions : {}
      const groupDefs = GROUPS_BY_KIND[resultKind] || GROUPS_BY_KIND[kind]
      const items = []
      for (const group of groupDefs) {
        const list = Array.isArray(groups[group.key]) ? groups[group.key] : []
        list.forEach((data, index) => {
          items.push({
            id: `${resultKind}:${group.key}:${index}`,
            group: group.key,
            groupLabelKey: group.labelKey,
            type: group.type,
            data,
            selected: true,
            accepted: false,
            error: null,
          })
        })
      }
      const chosenMilestone = milestones.find((item) => String(item.id) === String(milestoneId)) || null
      setResultsMeta({
        kind: resultKind,
        goalId: Number(goalId),
        goalTitle: selectedGoal?.title || '',
        goalDescription: selectedGoal?.description || '',
        goalYear: selectedGoal?.year || null,
        milestoneId: resultKind === 'break_down_milestone' ? Number(milestoneId) : null,
        milestoneTitle: resultKind === 'break_down_milestone' ? chosenMilestone?.title || '' : '',
      })
      if (items.length === 0) {
        setProposals([])
        setEmptyResult(true)
      } else {
        setProposals(items)
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && err.code !== 'invalid_credentials') {
        handleUnauthorized()
        return
      }
      if (err instanceof ApiError && err.status === 429) {
        const seconds = typeof err.retryAfter === 'number' && err.retryAfter > 0 ? err.retryAfter : 60
        setRetryLeft(seconds)
      }
      if (err instanceof ApiError && err.code === 'validation_error') {
        const described = describeApiError(err, t)
        setFieldErrors({
          goalId: described.fieldErrors?.goalId || null,
          milestoneId: described.fieldErrors?.milestoneId || null,
          kind: described.fieldErrors?.kind || null,
        })
      }
      setRequestError(err)
    } finally {
      setGenerating(false)
    }
  }

  const toggleProposal = (id) => {
    if (accepting) return
    setProposals((prev) =>
      prev.map((item) =>
        item.id === id && !item.accepted
          ? { ...item, selected: !item.selected, error: null }
          : item,
      ),
    )
  }

  const acceptSelected = async () => {
    if (!resultsMeta || accepting) return
    const pending = proposals.filter((item) => item.selected && !item.accepted)
    if (pending.length === 0) return
    setAccepting(true)
    setAcceptNotice(null)
    setAcceptError(null)

    let succeeded = 0
    let failed = 0
    let lastError = null
    let sessionExpired = false

    for (const proposal of pending) {
      try {
        if (proposal.type === 'milestone') {
          await milestonesApi.create(resultsMeta.goalId, {
            title: proposal.data.title,
            description: proposal.data.description ?? null,
          })
        } else if (proposal.type === 'task') {
          await tasksApi.create(resultsMeta.goalId, {
            title: proposal.data.title,
            milestoneId: resultsMeta.milestoneId || null,
          })
        } else if (proposal.type === 'habit') {
          const schedule = {
            timesPerWeek: proposal.data.timesPerWeek,
            skipsPerMonth: 2,
          }
          if (proposal.data.unit && proposal.data.targetAmount !== null && proposal.data.targetAmount !== undefined) {
            schedule.unit = proposal.data.unit
            schedule.targetAmount = proposal.data.targetAmount
          }
          const payload = {
            title: proposal.data.title,
            goalId: resultsMeta.goalId,
            schedule,
            months: [{ description: t('aiHabitPlanDescription', { title: proposal.data.title }) }],
          }
          if (resultsMeta.kind === 'break_down_milestone' && resultsMeta.milestoneId) {
            payload.milestoneId = resultsMeta.milestoneId
          }
          await habitsApi.create(payload)
        }
        succeeded += 1
        setProposals((prev) =>
          prev.map((item) =>
            item.id === proposal.id ? { ...item, accepted: true, selected: false, error: null } : item,
          ),
        )
      } catch (err) {
        if (err instanceof ApiError && err.status === 401 && err.code !== 'invalid_credentials') {
          sessionExpired = true
          lastError = err
          failed += 1
          break
        }
        failed += 1
        lastError = err
        const message = describeApiError(err, t).banner
        setProposals((prev) =>
          prev.map((item) => (item.id === proposal.id ? { ...item, error: message } : item)),
        )
      }
    }

    setAccepting(false)
    if (sessionExpired) {
      handleUnauthorized()
      return
    }
    if (succeeded > 0) {
      setAcceptNotice({
        key: succeeded === 1 ? 'aiAcceptedToastOne' : 'aiAcceptedToast',
        vars: { count: succeeded },
      })
    }
    if (failed > 0) {
      const message = lastError ? describeApiError(lastError, t).banner : t('errUnknown')
      setAcceptError(
        succeeded > 0
          ? t(failed === 1 ? 'aiAcceptPartialErrorOne' : 'aiAcceptPartialError', { failed, message })
          : message,
      )
    }
  }

  const rejectAll = () => {
    if (accepting) return
    clearResults()
    setRequestError(null)
    setEmptyResult(false)
  }

  const selectedCount = proposals.filter((item) => item.selected && !item.accepted).length
  const acceptedCount = proposals.filter((item) => item.accepted).length
  const goalGroups = resultsMeta ? GROUPS_BY_KIND[resultsMeta.kind] || [] : []

  const onKindKeyDown = (event, value) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    const index = KINDS.findIndex((item) => item.value === value)
    const dir = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1
    const next = KINDS[(index + dir + KINDS.length) % KINDS.length]
    changeKind(next.value)
    kindRefs.current[next.value]?.focus()
  }

  const canSubmit =
    goalsStatus === 'ready' &&
    goals.length > 0 &&
    Boolean(goalId) &&
    (kind !== 'break_down_milestone' || Boolean(milestoneId)) &&
    !generating &&
    !accepting &&
    retryLeft <= 0

  const requestMessage = requestError ? describeApiError(requestError, t).banner : null
  const milestoneFieldError = fieldErrors.milestoneId || null

  return (
    <div className="page workspace-page ai-page">
      <ShimmerBar active={generating || accepting} />

      <header className="page-topbar">
        <div>
          <p className="eyebrow">
            <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
            <span>{t('aiEyebrow')}</span>
          </p>
          <h1>{t('aiPageTitle')}</h1>
          <p className="sub">{t('aiPageSubtitle')}</p>
        </div>
        <div className="top-actions">
          <span className="desktop-only">
            <LanguageToggle />
          </span>
          <span className="chip chip-green">{t('aiProposalsOnlyChip')}</span>
        </div>
      </header>

      <div className="ai-layout">
        <div>
          <section className="card ai-setup-card" aria-labelledby="setup-heading">
            <div className="card-head">
              <div>
                <h2 id="setup-heading">{t('aiSetupTitle')}</h2>
                <p className="sub" style={{ fontSize: 12 }}>
                  {t('aiSetupSubtitle')}
                </p>
              </div>
            </div>

            {goalsStatus === 'loading' ? (
              <div className="stack" aria-hidden="true">
                <div className="ai-kind-grid">
                  {KINDS.map((item) => (
                    <Skeleton key={item.value} w="100%" h={76} r={12} />
                  ))}
                </div>
                <div className="ai-form-row">
                  <Skeleton w="48%" h={44} r={10} />
                  <Skeleton w="42%" h={44} r={10} />
                </div>
                <div className="ai-submit-row">
                  <Skeleton w={200} h={12} r={99} />
                  <Skeleton w={156} h={44} r={10} />
                </div>
              </div>
            ) : goalsStatus === 'error' ? (
              <Alert variant="error" title={t('errorLoadAiGoals')}>
                <p>{goalsError ? describeApiError(goalsError, t).banner : t('errUnknown')}</p>
                <Button
                  variant="secondary"
                  className="btn-sm"
                  icon="fa-rotate-right"
                  style={{ marginTop: 8 }}
                  onClick={() => setGoalsReload((value) => value + 1)}
                >
                  {t('retry')}
                </Button>
              </Alert>
            ) : goals.length === 0 ? (
              <EmptyState
                icon="fa-bullseye"
                title={t('aiNoGoalsTitle')}
                body={t('aiNoGoalsBody')}
                action={
                  <Link className="btn btn-primary btn-sm" to="/goals">
                    {t('aiGoToGoals')}
                  </Link>
                }
              />
            ) : (
              <form onSubmit={submit} noValidate>
                {requestMessage ? (
                  <Alert
                    variant="error"
                    title={t('errorSummary')}
                    onDismiss={() => setRequestError(null)}
                    dismissLabel={t('dismiss')}
                  >
                    <p>{requestMessage}</p>
                    {retryLeft > 0 ? (
                      <p className="ai-limit-note" style={{ marginTop: 6 }}>
                        {t('aiRetryNote', { time: retryText(retryLeft, t) })}
                      </p>
                    ) : null}
                  </Alert>
                ) : null}

                <div className="ai-kind-grid" role="radiogroup" aria-label={t('aiKindGroupLabel')}>
                  {KINDS.map((item) => {
                    const active = item.value === kind
                    return (
                      <button
                        key={item.value}
                        ref={(node) => {
                          kindRefs.current[item.value] = node
                        }}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        tabIndex={active ? 0 : -1}
                        className={`ai-kind ${active ? 'active' : ''}`}
                        disabled={generating || accepting}
                        onClick={() => changeKind(item.value)}
                        onKeyDown={(event) => onKindKeyDown(event, item.value)}
                      >
                        <span className="ai-kind-icon" aria-hidden="true">
                          <i className={`fa-solid ${item.icon}`} />
                        </span>
                        <span>
                          <strong>{t(item.titleKey)}</strong>
                          <small>{t(item.descKey)}</small>
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="ai-form-row">
                  <div className={`field ${fieldErrors.goalId ? 'has-error' : ''}`} style={{ flex: 1.4 }}>
                    <label htmlFor="ai-goal" className="field-label">
                      <span>{t('aiGoalLabel')}</span>
                    </label>
                    <select
                      id="ai-goal"
                      className="input"
                      value={goalId}
                      disabled={generating || accepting}
                      aria-invalid={fieldErrors.goalId ? 'true' : undefined}
                      onChange={(event) => changeGoal(event.target.value)}
                    >
                      {goals.map((goal) => (
                        <option key={goal.id} value={String(goal.id)}>
                          {goal.year ? `${goal.title} · ${goal.year}` : goal.title}
                        </option>
                      ))}
                    </select>
                    {fieldErrors.goalId ? (
                      <p className="field-error" role="alert">
                        <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                        <span>{fieldErrors.goalId}</span>
                      </p>
                    ) : null}
                  </div>

                  <div className={`field ${milestoneFieldError ? 'has-error' : ''}`} style={{ flex: 1 }}>
                    <label htmlFor="ai-milestone" className="field-label">
                      <span>{t('aiMilestoneLabel')}</span>
                    </label>
                    <select
                      id="ai-milestone"
                      className="input"
                      value={milestoneId}
                      disabled={kind !== 'break_down_milestone' || generating || accepting || milestonesStatus !== 'ready'}
                      aria-invalid={milestoneFieldError ? 'true' : undefined}
                      onChange={(event) => {
                        setMilestoneId(event.target.value)
                        setFieldErrors((prev) => ({ ...prev, milestoneId: null }))
                      }}
                    >
                      <option value="">
                        {kind !== 'break_down_milestone'
                          ? t('aiMilestoneDisabledOption')
                          : milestonesStatus === 'loading'
                            ? t('aiMilestoneLoading')
                            : t('aiMilestonePlaceholder')}
                      </option>
                      {milestones.map((milestone) => (
                        <option key={milestone.id} value={String(milestone.id)}>
                          {milestone.title}
                        </option>
                      ))}
                    </select>
                    {kind === 'break_down_milestone' && milestonesStatus === 'ready' && milestones.length === 0 ? (
                      <p className="field-hint">
                        {t('aiNoMilestonesHint')}{' '}
                        <Link className="text-link" to={`/goals/${goalId}`}>
                          {t('aiAddMilestoneLink')}
                        </Link>
                      </p>
                    ) : null}
                    {kind === 'break_down_milestone' && milestonesStatus === 'error' ? (
                      <p className="field-error" role="alert">
                        <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                        <span>
                          {t('errorLoadMilestones')}{' '}
                          <button
                            type="button"
                            className="text-link"
                            onClick={() => setMilestonesReload((value) => value + 1)}
                          >
                            {t('retry')}
                          </button>
                        </span>
                      </p>
                    ) : null}
                    {milestoneFieldError ? (
                      <p className="field-error" role="alert">
                        <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                        <span>{milestoneFieldError}</span>
                      </p>
                    ) : null}
                  </div>
                </div>

                {!selectedGoal?.description && kind !== 'break_down_milestone' ? (
                  <p className="privacy-note" style={{ marginTop: 10 }}>
                    <i className="fa-solid fa-circle-info" aria-hidden="true" />
                    <span>{t('aiNoGoalDescriptionTip')}</span>
                  </p>
                ) : null}

                <div className="ai-submit-row">
                  <span className="ai-limit-note">{t('aiLimitNote')}</span>
                  <Button
                    type="submit"
                    variant="primary"
                    icon="fa-wand-magic-sparkles"
                    loading={generating}
                    loadingText={t('aiGenerating')}
                    disabled={!canSubmit}
                  >
                    {t('aiGetSuggestions')}
                  </Button>
                </div>
                <p className="privacy-note">
                  <i className="fa-solid fa-lock" aria-hidden="true" />
                  <span>{t('aiPrivacyNote')}</span>
                </p>
              </form>
            )}
          </section>

          {resultsMeta && (proposals.length > 0 || emptyResult) ? (
            <section className="ai-results" aria-labelledby="results-heading" ref={resultRef}>
              <div className="ai-results-head">
                <div>
                  <h2 id="results-heading">{t('aiResultsTitle')}</h2>
                  <p className="sub" style={{ fontSize: 12 }}>
                    {t('aiResultsSubtitle')}
                  </p>
                  <p className="ai-limit-note" style={{ marginTop: 4 }}>
                    {t('aiResultsGoalContext', { goal: resultsMeta.goalTitle })}
                  </p>
                  {resultsMeta.kind === 'break_down_milestone' && resultsMeta.milestoneTitle ? (
                    <p className="ai-limit-note">
                      {t('aiResultsMilestone', { milestone: resultsMeta.milestoneTitle })}
                    </p>
                  ) : null}
                </div>
                {proposals.length > 0 ? (
                  <div className="ai-actions">
                    <Button
                      variant="secondary"
                      className="btn-sm"
                      icon="fa-xmark"
                      disabled={accepting || proposals.every((item) => item.accepted)}
                      onClick={rejectAll}
                    >
                      {t('aiRejectAll')}
                    </Button>
                    <Button
                      variant="primary"
                      className="btn-sm"
                      icon="fa-check"
                      loading={accepting}
                      loadingText={t('aiAccepting')}
                      disabled={selectedCount === 0}
                      onClick={acceptSelected}
                    >
                      {t('aiAcceptSelected', { count: selectedCount })}
                    </Button>
                  </div>
                ) : null}
              </div>

              {acceptNotice ? (
                <Alert variant="success" onDismiss={() => setAcceptNotice(null)} dismissLabel={t('dismiss')}>
                  {t(acceptNotice.key, acceptNotice.vars)}
                </Alert>
              ) : null}
              {acceptError ? (
                <Alert variant="error" title={t('errorSummary')} onDismiss={() => setAcceptError(null)} dismissLabel={t('dismiss')}>
                  {acceptError}
                </Alert>
              ) : null}

              {emptyResult ? (
                <Alert variant="info" title={t('aiEmptyResultTitle')}>
                  {t('aiEmptyResultBody')}
                </Alert>
              ) : (
                <div className="card">
                  {goalGroups.map((group) => {
                    const items = proposals.filter((item) => item.group === group.key)
                    if (items.length === 0) return null
                    return (
                      <div key={group.key}>
                        <div className="ai-group-head">
                          <h3>{t(group.labelKey)}</h3>
                          <span className="chip">
                            {t(items.length === 1 ? 'aiProposalCountOne' : 'aiProposalCount', {
                              count: items.length,
                            })}
                          </span>
                        </div>
                        {items.map((item) => {
                          const typeLabel = t(TYPE_LABEL_KEYS[item.type] || 'aiTypeHabit')
                          const checked = item.accepted || item.selected
                          const isHabit = item.type === 'habit'
                          return (
                            <div
                              key={item.id}
                              className={`proposal ${item.selected && !item.accepted ? 'is-selected' : ''} ${
                                item.accepted ? 'accepted' : ''
                              }`}
                            >
                              <label className="proposal-check">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={item.accepted || accepting}
                                  onChange={() => toggleProposal(item.id)}
                                />
                                <span>
                                  <span className="pgroup">
                                    {item.accepted ? `${typeLabel} · ${t('aiAcceptedTag')}` : typeLabel}
                                  </span>
                                  <span className="ptitle">{item.data.title}</span>
                                  {item.type === 'milestone' && item.data.description ? (
                                    <span className="pmeta">{item.data.description}</span>
                                  ) : null}
                                  {item.type === 'task' ? (
                                    <span className="pmeta">
                                      {resultsMeta.milestoneTitle
                                        ? t('aiTaskUnderMilestone', { milestone: resultsMeta.milestoneTitle })
                                        : t('aiTaskUnderGoal')}
                                    </span>
                                  ) : null}
                                  {isHabit ? (
                                    <span className="pmeta-row">
                                      <span className="chip chip-green">
                                        {item.data.timesPerWeek === 7
                                          ? t('dailyChip')
                                          : t('timesPerWeekChip', { count: item.data.timesPerWeek })}
                                      </span>
                                      <span className="chip">
                                        {item.data.unit &&
                                        item.data.targetAmount !== null &&
                                        item.data.targetAmount !== undefined
                                          ? t('habitTargetChip', {
                                              amount: formatAmount(item.data.targetAmount),
                                              unit: item.data.unit,
                                            })
                                          : t('habitScheduleTargetYesNo')}
                                      </span>
                                      <span className="chip">{t('habitSkipsLeftChip', { count: 2 })}</span>
                                    </span>
                                  ) : null}
                                </span>
                              </label>
                              {item.error ? (
                                <p className="field-error" role="alert" style={{ marginTop: 8 }}>
                                  <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                                  <span>{item.error}</span>
                                </p>
                              ) : null}
                            </div>
                          )
                        })}
                      </div>
                    )
                  })}
                  {acceptedCount > 0 && selectedCount === 0 ? (
                    <div className="ai-submit-row" style={{ justifyContent: 'flex-end' }}>
                      <Link className="btn btn-secondary btn-sm" to={`/goals/${resultsMeta.goalId}`}>
                        <i className="fa-solid fa-bullseye" aria-hidden="true" />
                        <span>{t('aiOpenGoal')}</span>
                      </Link>
                    </div>
                  ) : null}
                </div>
              )}
            </section>
          ) : null}
        </div>

        <div className="stack">
          <section className="card" aria-labelledby="how-heading">
            <div className="card-head">
              <h2 id="how-heading">{t('aiHowTitle')}</h2>
            </div>
            <div className="ai-steps">
              <div className="ai-step">
                <span className="step-num">1</span>
                <div>
                  <strong>{t('aiHowStep1Title')}</strong>
                  <p>{t('aiHowStep1Body')}</p>
                </div>
              </div>
              <div className="ai-step">
                <span className="step-num">2</span>
                <div>
                  <strong>{t('aiHowStep2Title')}</strong>
                  <p>{t('aiHowStep2Body')}</p>
                </div>
              </div>
              <div className="ai-step">
                <span className="step-num">3</span>
                <div>
                  <strong>{t('aiHowStep3Title')}</strong>
                  <p>{t('aiHowStep3Body')}</p>
                </div>
              </div>
            </div>
          </section>

          <section className="card" aria-labelledby="sent-heading">
            <div className="card-head">
              <h2 id="sent-heading">{t('aiSharedTitle')}</h2>
            </div>
            <div className="info-list">
              <div className="info-item">
                <i className="fa-solid fa-bullseye" aria-hidden="true" />
                <div>
                  <strong>{t('aiSharedGoalTitle')}</strong>
                  {t('aiSharedGoalBody')}
                </div>
              </div>
              <div className="info-item">
                <i className="fa-solid fa-lock" aria-hidden="true" />
                <div>
                  <strong>{t('aiSharedNeverTitle')}</strong>
                  {t('aiSharedNeverBody')}
                </div>
              </div>
              <div className="info-item">
                <i className="fa-solid fa-shield-halved" aria-hidden="true" />
                <div>
                  <strong>{t('aiSharedFallbackTitle')}</strong>
                  {t('aiSharedFallbackBody')}
                </div>
              </div>
            </div>
          </section>

          <section className="card ai-card" aria-labelledby="ai-tip-heading">
            <div className="ai-head">
              <div className="ai-icon" aria-hidden="true">
                <i className="fa-solid fa-lightbulb" />
              </div>
              <div>
                <h2 id="ai-tip-heading">{t('aiTipTitle')}</h2>
                <p className="sub" style={{ marginTop: 0 }}>
                  {t('aiTipBody')}
                </p>
              </div>
            </div>
            <Link className="btn btn-block" to="/goals" style={{ textDecoration: 'none' }}>
              <i className="fa-solid fa-bullseye" aria-hidden="true" />
              <span>{t('aiEditGoals')}</span>
            </Link>
          </section>
        </div>
      </div>
    </div>
  )
}
