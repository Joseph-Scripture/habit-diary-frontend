import { Link } from 'react-router-dom'
import { useI18n } from '../lib/i18n.jsx'
import { daysBetween, formatShortDate } from '../lib/format.js'

function taskChip(task, diaryDay, t, lang) {
  const date = formatShortDate(task.dueDate, lang)
  if (!task.dueDate) return null
  const diff = daysBetween(diaryDay, task.dueDate)
  if (diff === null || diff < 0) {
    return {
      className: 'chip chip-coral',
      icon: 'fa-clock',
      label: t('overdueChip', { date }),
    }
  }
  if (diff === 0) {
    return { className: 'chip chip-amber', icon: 'fa-calendar', label: t('dueTodayChip') }
  }
  if (diff === 1) {
    return {
      className: 'chip chip-amber',
      icon: 'fa-calendar',
      label: t('dueTomorrowChip', { date }),
    }
  }
  return {
    className: 'chip',
    icon: 'fa-calendar',
    label: t('dueInDaysChip', { days: diff, date }),
  }
}

export function TasksCard({ tasks, diaryDay, pendingTasks, onToggleTask }) {
  const { t, lang } = useI18n()
  const list = Array.isArray(tasks) ? tasks : []

  return (
    <section className="card" aria-labelledby="tasks-title">
      <div className="card-head">
        <h2 id="tasks-title">{t('dueOverdueTitle')}</h2>
        <Link className="link" to="/goals">
          {t('viewAll')}
        </Link>
      </div>

      {list.length === 0 ? (
        <div className="empty-inline">
          <span className="empty-inline-icon" aria-hidden="true">
            <i className="fa-solid fa-mug-hot" />
          </span>
          <p className="empty-inline-title">{t('tasksEmptyTitle')}</p>
          <p className="empty-inline-body">{t('tasksEmptyBody')}</p>
        </div>
      ) : (
        <ul className="card-list">
          {list.map((task) => {
            const completed = Boolean(task.completedAt)
            const pending = Boolean(pendingTasks[task.id])
            const chip = taskChip(task, diaryDay, t, lang)
            return (
              <li className={`list-row task-row ${completed ? 'is-completed' : ''}`} key={task.id}>
                <button
                  type="button"
                  className="check-circle-btn"
                  aria-pressed={completed}
                  aria-label={
                    completed
                      ? t('taskReopenAria', { title: task.title })
                      : t('taskCompleteAria', { title: task.title })
                  }
                  aria-busy={pending || undefined}
                  disabled={pending}
                  onClick={() => onToggleTask(task)}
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
                    ) : null}
                    {task.goalTitle ? <span>{task.goalTitle}</span> : null}
                    {task.milestoneTitle ? <span className="row-meta-sep">{task.milestoneTitle}</span> : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function milestoneChip(milestone, diaryDay, t, lang, kind) {
  if (!milestone.dueDate) return null
  const date = formatShortDate(milestone.dueDate, lang)
  const diff = daysBetween(diaryDay, milestone.dueDate)
  if (kind === 'overdue' || (diff !== null && diff < 0)) {
    return {
      className: 'chip chip-coral',
      icon: 'fa-clock',
      label: t('milestoneOverdueChip', { date }),
    }
  }
  if (kind === 'dueToday' || diff === 0) {
    return {
      className: 'chip chip-amber',
      icon: 'fa-calendar',
      label: t('milestoneDueTodayChip'),
    }
  }
  if (diff === 1) {
    return {
      className: 'chip chip-amber',
      icon: 'fa-calendar',
      label: t('milestoneDueTomorrowChip', { date }),
    }
  }
  if (diff !== null && diff > 1) {
    return {
      className: 'chip',
      icon: 'fa-calendar',
      label: t('milestoneDueInChip', { days: diff, date }),
    }
  }
  return {
    className: 'chip',
    icon: 'fa-calendar',
    label: t('milestoneUpcomingChip', { date }),
  }
}

export function MilestonesCard({ highlights, diaryDay }) {
  const { t, lang } = useI18n()
  const overdue = highlights?.overdue || []
  const dueToday = highlights?.dueToday || []
  const upcoming = highlights?.upcoming || []
  const total = highlights?.total ?? 0
  const completed = highlights?.completed ?? 0

  const rows = [
    ...overdue.map((m) => ({ milestone: m, kind: 'overdue' })),
    ...dueToday.map((m) => ({ milestone: m, kind: 'dueToday' })),
    ...upcoming.map((m) => ({ milestone: m, kind: 'upcoming' })),
  ]
  const seen = new Set()
  const uniqueRows = rows.filter(({ milestone }) => {
    if (seen.has(milestone.id)) return false
    seen.add(milestone.id)
    return true
  })

  return (
    <section className="card" aria-labelledby="milestones-title">
      <div className="card-head">
        <h2 id="milestones-title">{t('milestoneHighlights')}</h2>
        {total > 0 ? (
          <span className="chip chip-green">
            <i className="fa-solid fa-check" aria-hidden="true" />
            {t('milestonesDoneChip', { completed, total })}
          </span>
        ) : null}
      </div>

      {uniqueRows.length === 0 ? (
        <div className="empty-inline">
          <span className="empty-inline-icon" aria-hidden="true">
            <i className="fa-solid fa-flag" />
          </span>
          <p className="empty-inline-title">{t('milestonesEmptyTitle')}</p>
          <p className="empty-inline-body">{t('milestonesEmptyBody')}</p>
        </div>
      ) : (
        <ul className="card-list">
          {uniqueRows.map(({ milestone, kind }) => {
            const chip = milestoneChip(milestone, diaryDay, t, lang, kind)
            return (
              <li className="ms-row" key={milestone.id}>
                <div className="ms-badge" aria-hidden="true">
                  <i className={`fa-solid ${kind === 'upcoming' ? 'fa-flag' : 'fa-flag-checkered'}`} />
                </div>
                <div className="row-body">
                  <div className="row-title">{milestone.title}</div>
                  <div className="row-meta">
                    {chip ? (
                      <span className={chip.className}>
                        <i className={`fa-solid ${chip.icon}`} aria-hidden="true" />
                        {chip.label}
                      </span>
                    ) : null}
                    {milestone.goalTitle ? <span>{milestone.goalTitle}</span> : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

export function JournalCard({ entry }) {
  const { t } = useI18n()
  const raw = (entry?.body || '').replace(/\s+/g, ' ').trim()
  const snippet = raw.length > 180 ? `${raw.slice(0, 180).trimEnd()}…` : raw

  return (
    <section className="card" aria-labelledby="journal-title">
      <div className="card-head">
        <h2 id="journal-title">{t('todayJournalTitle')}</h2>
        <Link className="link" to="/journal">
          {t('writeEntry')}
        </Link>
      </div>
      {snippet ? (
        <p className="snippet">“{snippet}”</p>
      ) : (
        <p className="journal-empty">{t('journalEmpty')}</p>
      )}
      <p className="privacy-note">
        <i className="fa-solid fa-lock" aria-hidden="true" />
        <span>{t('journalPrivacy')}</span>
      </p>
    </section>
  )
}

export function AiCard() {
  const { t } = useI18n()
  return (
    <section className="card ai-card" aria-labelledby="ai-title">
      <div className="ai-head">
        <div className="ai-icon" aria-hidden="true">
          <i className="fa-solid fa-wand-magic-sparkles" />
        </div>
        <div>
          <h2 id="ai-title">{t('aiTitle')}</h2>
          <p className="sub ai-sub">{t('aiSubtitle')}</p>
        </div>
      </div>
      <Link to="/ai" className="btn btn-primary btn-block">
        <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
        <span>{t('aiCta')}</span>
      </Link>
      <p className="privacy-note">
        <i className="fa-solid fa-circle-info" aria-hidden="true" />
        <span>{t('aiPrivacy')}</span>
      </p>
    </section>
  )
}
