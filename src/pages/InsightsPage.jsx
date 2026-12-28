import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorState from '../components/ErrorState.jsx'
import LanguageToggle from '../components/LanguageToggle.jsx'
import SegmentedControl from '../components/SegmentedControl.jsx'
import ShimmerBar from '../components/ShimmerBar.jsx'
import { Skeleton, SkeletonRegion } from '../components/Skeleton.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, insightsApi } from '../lib/api.js'
import { describeApiError } from '../lib/errors.js'
import {
  formatLongDay,
  formatMonthShort,
  formatShortDate,
} from '../lib/format.js'
import { useI18n } from '../lib/i18n.jsx'

const RANGES = [
  { value: '30d', key: 'insightsRange30d' },
  { value: '90d', key: 'insightsRange90d' },
  { value: '12m', key: 'insightsRange12m' },
]

function formatRate(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return '0'
  return Number.isInteger(num) ? String(num) : String(Number(num.toFixed(1)))
}

function clampRate(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return 0
  return Math.min(100, Math.max(0, num))
}

function trendPeriodLabel(entry, bucket, lang) {
  if (bucket === 'month') return formatMonthShort(entry.start, lang)
  return formatShortDate(entry.start, lang)
}

function trendPeriodRange(entry, lang) {
  if (!entry.start || !entry.end || entry.start === entry.end) {
    return formatShortDate(entry.start, lang)
  }
  return `${formatShortDate(entry.start, lang)} – ${formatShortDate(entry.end, lang)}`
}

function streakUnitLabel(streak, t) {
  const key = streak.unit === 'weeks' ? 'insightsStreakWeeks' : 'insightsStreakDays'
  return t(key, { count: streak.current })
}

function heatTone(day) {
  if (!day || !day.expected) return 'none'
  const rate = Number(day.completionRate) || 0
  if (rate >= 80) return 'high'
  if (rate >= 50) return 'mid'
  if (rate > 0) return 'low'
  return 'zero'
}

function InsightsSkeleton({ t }) {
  return (
    <SkeletonRegion label={t('insightsLoading')}>
      <div className="summary-grid">
        {[0, 1, 2, 3].map((index) => (
          <div className="stat-card" key={index}>
            <Skeleton w={38} h={38} r={11} />
            <div className="skeleton-stack skeleton-grow">
              <Skeleton w="55%" h={15} />
              <Skeleton w="80%" h={11} r={99} />
            </div>
          </div>
        ))}
      </div>
      <div className="insights-layout">
        <div className="stack-lg">
          <div className="card">
            <div className="card-head">
              <Skeleton w={180} h={16} />
              <Skeleton w={70} h={22} r={99} />
            </div>
            <Skeleton w="100%" h={150} r={12} />
          </div>
          <div className="card">
            <div className="card-head">
              <Skeleton w={160} h={16} />
            </div>
            <Skeleton w="100%" h={80} r={12} />
          </div>
        </div>
        <div className="stack">
          <div className="card">
            <Skeleton w={150} h={16} />
            <Skeleton w="100%" h={70} r={12} />
          </div>
          <div className="card">
            <Skeleton w={160} h={16} />
            <Skeleton w="100%" h={90} r={12} />
          </div>
        </div>
      </div>
    </SkeletonRegion>
  )
}

export default function InsightsPage() {
  const { t, lang } = useI18n()
  const { refresh } = useAuth()

  const [range, setRange] = useState('30d')
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for insights range
    setStatus('loading')
    setError(null)
    ;(async () => {
      try {
        const result = await insightsApi.get(range, controller.signal)
        if (!active) return
        setData(result)
        setStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          refresh().catch(() => {})
          return
        }
        if (!active) return
        setError(err)
        setStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [range, reload, refresh])

  const summary = data?.summary
  const trend = Array.isArray(data?.trend) ? data.trend : []
  const heatmap = Array.isArray(data?.heatmap) ? data.heatmap : []
  const habits = Array.isArray(data?.habits) ? data.habits : []
  const streaks = Array.isArray(data?.streaks) ? data.streaks : []
  const activeStreaks = streaks.filter((streak) => Number(streak.current) > 0)
  const goals = Array.isArray(data?.goals) ? data.goals : []
  const week = data?.week
  const bucket = data?.range?.bucket || 'day'

  return (
    <div className="page workspace-page insights-page">
      <ShimmerBar active={status === 'loading'} />

      <header className="page-topbar">
        <div>
          <p className="eyebrow">
            <i className="fa-solid fa-chart-column" aria-hidden="true" />
            <span>{t('insightsEyebrow')}</span>
          </p>
          <h1>{t('insightsTitle')}</h1>
          <p className="sub">{t('insightsSubtitle')}</p>
        </div>
        <div className="top-actions">
          <span className="desktop-only">
            <LanguageToggle />
          </span>
        </div>
      </header>

      <div className="insights-toolbar">
        <SegmentedControl
          label={t('insightsRangeLabel')}
          value={range}
          onChange={setRange}
          options={RANGES.map((item) => ({ value: item.value, label: t(item.key) }))}
        />
        {status === 'ready' && data ? (
          <span className="insights-as-of">
            <i className="fa-solid fa-calendar-day" aria-hidden="true" />
            {t('insightsAsOf', {
              date: formatLongDay(data.asOf, lang),
              timezone: data.timezone,
            })}
          </span>
        ) : null}
      </div>

      {status === 'loading' ? (
        <InsightsSkeleton t={t} />
      ) : status === 'error' ? (
        <ErrorState
          title={t('errorLoadInsights')}
          message={error ? describeApiError(error, t).banner : t('errUnknown')}
          onRetry={() => setReload((value) => value + 1)}
        />
      ) : data ? (
        <>
          <div className="summary-grid">
            <div className="stat-card">
              <div className="stat-icon" aria-hidden="true">
                <i className="fa-solid fa-circle-check" />
              </div>
              <div>
                <strong>{formatRate(summary?.completionRate)}%</strong>
                <span>{t('insightsSummaryCompletion')}</span>
                <span className="stat-detail">
                  {t('insightsSummaryDone', {
                    done: summary?.done ?? 0,
                    expected: summary?.expected ?? 0,
                  })}
                </span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon sky" aria-hidden="true">
                <i className="fa-solid fa-repeat" />
              </div>
              <div>
                <strong>{summary?.activeHabits ?? 0}</strong>
                <span>{t('insightsSummaryActiveHabits')}</span>
                <span className="stat-detail">
                  {t('insightsSummaryTrackedHabits', { count: summary?.trackedHabits ?? 0 })}
                </span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon amber" aria-hidden="true">
                <i className="fa-solid fa-book-open" />
              </div>
              <div>
                <strong>{summary?.journalEntries ?? 0}</strong>
                <span>{t('insightsSummaryJournal')}</span>
                <span className="stat-detail">{t('insightsSummaryJournalHint')}</span>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon coral" aria-hidden="true">
                <i className="fa-solid fa-forward-step" />
              </div>
              <div>
                <strong>
                  {(summary?.skipped ?? 0) + (summary?.missed ?? 0)}
                </strong>
                <span>{t('insightsSummarySkipped')}</span>
                <span className="stat-detail">
                  {t('insightsSummarySkippedHint', {
                    skipped: summary?.skipped ?? 0,
                    missed: summary?.missed ?? 0,
                  })}
                </span>
              </div>
            </div>
          </div>

          <div className="insights-layout">
            <div className="stack-lg">
              <section className="card" aria-labelledby="insights-trend-heading">
                <div className="card-head">
                  <div>
                    <h2 id="insights-trend-heading">{t('insightsTrendTitle')}</h2>
                    <p className="card-sub">
                      {t('insightsTrendSubtitle', {
                        bucket: t(
                          bucket === 'week'
                            ? 'insightsBucketWeek'
                            : bucket === 'month'
                              ? 'insightsBucketMonth'
                              : 'insightsBucketDay',
                        ),
                      })}
                    </p>
                  </div>
                  <span className="chip">
                    {formatShortDate(data.range?.from, lang)} – {formatShortDate(data.range?.to, lang)}
                  </span>
                </div>
                {trend.length === 0 || trend.every((entry) => !entry.expected) ? (
                  <p className="insights-empty-note">{t('insightsTrendEmpty')}</p>
                ) : (
                  <>
                    <div className="trend-chart" role="img" aria-label={t('insightsTrendTitle')}>
                      {trend.map((entry) => {
                        const rate = clampRate(entry.completionRate)
                        const period = trendPeriodRange(entry, lang)
                        const label = t('insightsTrendBarLabel', {
                          period,
                          rate: formatRate(entry.completionRate),
                          done: entry.done ?? 0,
                          expected: entry.expected ?? 0,
                        })
                        return (
                          <div className="trend-col" key={entry.start} title={label}>
                            <div className="trend-track">
                              <span
                                className={`trend-bar ${entry.expected ? '' : 'is-empty'}`}
                                style={{ height: `${Math.max(entry.expected ? 4 : 2, rate)}%` }}
                              />
                            </div>
                            <span className="sr-only">{label}</span>
                          </div>
                        )
                      })}
                    </div>
                    <div className="trend-axis" aria-hidden="true">
                      {trend.length > 0 ? (
                        <>
                          <span>{trendPeriodLabel(trend[0], bucket, lang)}</span>
                          <span>{trendPeriodLabel(trend[Math.floor((trend.length - 1) / 2)], bucket, lang)}</span>
                          <span>{trendPeriodLabel(trend[trend.length - 1], bucket, lang)}</span>
                        </>
                      ) : null}
                    </div>
                  </>
                )}
              </section>

              <section className="card" aria-labelledby="insights-heatmap-heading">
                <div className="card-head">
                  <div>
                    <h2 id="insights-heatmap-heading">{t('insightsHeatmapTitle')}</h2>
                    <p className="card-sub">{t('insightsHeatmapSubtitle')}</p>
                  </div>
                </div>
                <div className="heatmap-grid">
                  {heatmap.map((day) => {
                    const tone = heatTone(day)
                    const label = t('insightsHeatmapCellLabel', {
                      day: formatShortDate(day.day, lang),
                      rate: formatRate(day.completionRate),
                      done: day.done ?? 0,
                      expected: day.expected ?? 0,
                    })
                    return (
                      <span
                        key={day.day}
                        className={`heat-cell heat-${tone}`}
                        title={label}
                        aria-label={label}
                        role="img"
                      />
                    )
                  })}
                </div>
                <div className="heatmap-legend">
                  <span>{t('insightsHeatmapLess')}</span>
                  <span className="heat-cell heat-none" aria-hidden="true" />
                  <span className="heat-cell heat-low" aria-hidden="true" />
                  <span className="heat-cell heat-mid" aria-hidden="true" />
                  <span className="heat-cell heat-high" aria-hidden="true" />
                  <span>{t('insightsHeatmapMore')}</span>
                </div>
              </section>

              <section className="card" aria-labelledby="insights-habits-heading">
                <div className="card-head">
                  <div>
                    <h2 id="insights-habits-heading">{t('insightsHabitsTitle')}</h2>
                    <p className="card-sub">{t('insightsHabitsSubtitle')}</p>
                  </div>
                  <span className="chip">{habits.length}</span>
                </div>
                {habits.length === 0 ? (
                  <div className="empty-inline">
                    <div className="empty-inline-icon" aria-hidden="true">
                      <i className="fa-solid fa-list-check" />
                    </div>
                    <div className="empty-inline-title">{t('insightsHabitsEmptyTitle')}</div>
                    <div className="empty-inline-body">{t('insightsHabitsEmptyBody')}</div>
                  </div>
                ) : (
                  <div className="insight-habit-list">
                    {habits.map((habit) => {
                      const totals = habit.totals || {}
                      const rate = clampRate(totals.completionRate)
                      return (
                        <article className="insight-habit" key={habit.id}>
                          <div className="insight-habit-head">
                            <div className="insight-habit-title">
                              <Link className="insight-habit-link" to={`/habits/${habit.id}`}>
                                {habit.title}
                              </Link>
                              <div className="insight-habit-meta">
                                <span>{habit.goalTitle}</span>
                                {habit.paused ? (
                                  <span className="chip chip-amber">{t('insightsHabitPaused')}</span>
                                ) : null}
                                {habit.archived ? (
                                  <span className="chip">{t('insightsHabitArchived')}</span>
                                ) : null}
                                {habit.timesPerWeek && habit.timesPerWeek !== 7 ? (
                                  <span className="chip">{t('insightsHabitWeekly', { count: habit.timesPerWeek })}</span>
                                ) : null}
                              </div>
                            </div>
                            <strong className="insight-rate">{formatRate(totals.completionRate)}%</strong>
                          </div>
                          <div className="progress-line">
                            <span style={{ width: `${rate}%` }} />
                          </div>
                          <div className="insight-habit-foot">
                            <span>
                              {t('insightsHabitDoneCount', {
                                done: totals.done ?? 0,
                                expected: totals.expected ?? 0,
                              })}
                            </span>
                            <span>
                              {t('insightsHabitMissedCount', {
                                missed: totals.missed ?? 0,
                                skipped: totals.skipped ?? 0,
                              })}
                            </span>
                            {habit.streak?.current > 0 ? (
                              <span className="insight-habit-streak">
                                <i className="fa-solid fa-fire" aria-hidden="true" />
                                {streakUnitLabel(habit.streak, t)}
                              </span>
                            ) : null}
                            <Link className="open-link" to={`/habits/${habit.id}`}>
                              {t('insightsViewHabit')}
                              <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                            </Link>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                )}
              </section>
            </div>

            <div className="stack">
              {week ? (
                <section className="card" aria-labelledby="insights-week-heading">
                  <div className="card-head">
                    <h2 id="insights-week-heading">{t('insightsWeekTitle')}</h2>
                    <span className="chip">
                      {t('insightsWeekRange', {
                        start: formatShortDate(week.start, lang),
                        end: formatShortDate(week.end, lang),
                      })}
                    </span>
                  </div>
                  <div className="week-rate">
                    <strong>{formatRate(week.completionRate)}%</strong>
                    <span>{t('insightsWeekCompletion')}</span>
                  </div>
                  <div className="progress-line">
                    <span style={{ width: `${clampRate(week.completionRate)}%` }} />
                  </div>
                  <div className="info-list insights-week-list">
                    <div className="info-item">
                      <i className="fa-solid fa-circle-check" aria-hidden="true" />
                      <div>
                        <strong>{t('insightsWeekDone')}</strong>
                        {t('insightsWeekDoneValue', { done: week.done ?? 0, expected: week.expected ?? 0 })}
                      </div>
                    </div>
                    <div className="info-item">
                      <i className="fa-solid fa-forward-step" aria-hidden="true" />
                      <div>
                        <strong>{t('insightsWeekSkipped')}</strong>
                        {t('insightsWeekSkippedValue', {
                          skipped: week.skipped ?? 0,
                          missed: week.missed ?? 0,
                        })}
                      </div>
                    </div>
                    <div className="info-item">
                      <i className="fa-solid fa-hourglass-half" aria-hidden="true" />
                      <div>
                        <strong>{t('insightsWeekPending')}</strong>
                        {t('insightsWeekPendingValue', { count: week.pending ?? 0 })}
                      </div>
                    </div>
                    <div className="info-item">
                      <i className="fa-solid fa-book-open" aria-hidden="true" />
                      <div>
                        <strong>{t('insightsWeekJournal')}</strong>
                        {t('insightsWeekJournalCount', { count: week.journalEntries ?? 0 })}
                      </div>
                    </div>
                  </div>
                </section>
              ) : null}

              <section className="card" aria-labelledby="insights-streaks-heading">
                <div className="card-head">
                  <div>
                    <h2 id="insights-streaks-heading">{t('insightsStreaksTitle')}</h2>
                    <p className="card-sub">{t('insightsStreaksSubtitle')}</p>
                  </div>
                </div>
                {activeStreaks.length === 0 ? (
                  <p className="insights-empty-note">{t('insightsStreaksEmpty')}</p>
                ) : (
                  <div className="insight-streak-list">
                    {activeStreaks.map((streak) => (
                      <Link className="insight-streak-row" to={`/habits/${streak.habitId}`} key={streak.habitId}>
                        <span className="streak-flame" aria-hidden="true">
                          <i className="fa-solid fa-fire" />
                        </span>
                        <span className="insight-streak-body">
                          <strong>{streak.title}</strong>
                          <small>{streak.goalTitle}</small>
                        </span>
                        <span className="insight-streak-count">
                          {streakUnitLabel(streak, t)}
                          <small>
                            {t(streak.mode === 'weekly' ? 'insightsStreakModeWeekly' : 'insightsStreakModeDaily')}
                          </small>
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </section>

              <section className="card" aria-labelledby="insights-goals-heading">
                <div className="card-head">
                  <div>
                    <h2 id="insights-goals-heading">{t('insightsGoalsTitle')}</h2>
                    <p className="card-sub">{t('insightsGoalsSubtitle')}</p>
                  </div>
                </div>
                {goals.length === 0 ? (
                  <div className="empty-inline">
                    <div className="empty-inline-icon" aria-hidden="true">
                      <i className="fa-solid fa-bullseye" />
                    </div>
                    <div className="empty-inline-title">{t('insightsGoalsEmptyTitle')}</div>
                    <div className="empty-inline-body">{t('insightsGoalsEmptyBody')}</div>
                  </div>
                ) : (
                  <div className="goal-health-list">
                    {goals.map((goal) => (
                      <Link className="goal-health-row" to={`/goals/${goal.id}`} key={goal.id}>
                        <div className="goal-health-head">
                          <strong>{goal.title}</strong>
                          <span>{formatRate(goal.completionRate)}%</span>
                        </div>
                        <div className="progress-line">
                          <span style={{ width: `${clampRate(goal.completionRate)}%` }} />
                        </div>
                        <div className="goal-health-meta">
                          <span>{goal.year}</span>
                          <span>
                            {t('insightsGoalMilestones', {
                              completed: goal.milestones?.completed ?? 0,
                              total: goal.milestones?.total ?? 0,
                            })}
                          </span>
                          <span>
                            {t('insightsGoalTasks', {
                              completed: goal.tasks?.completed ?? 0,
                              total: goal.tasks?.total ?? 0,
                            })}
                          </span>
                          {goal.tasks?.overdue > 0 ? (
                            <span className="chip chip-coral">
                              {t('insightsGoalOverdue', { count: goal.tasks.overdue })}
                            </span>
                          ) : null}
                          <span>
                            {t('insightsGoalHabits', {
                              active: goal.habits?.active ?? 0,
                              total: goal.habits?.total ?? 0,
                            })}
                          </span>
                          <span className="goal-health-link">
                            {t('insightsViewGoal')}
                            <i className="fa-solid fa-chevron-right" aria-hidden="true" />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        </>
      ) : null}
    </div>
  )
}
