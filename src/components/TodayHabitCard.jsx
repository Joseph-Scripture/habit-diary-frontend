import { useEffect, useId, useRef, useState } from 'react'
import { useI18n } from '../lib/i18n.jsx'
import { formatAmount, habitAccentFor, habitIconFor } from '../lib/format.js'

export default function TodayHabitCard({ habit, pendingAction, onMarkDone, onClearCheckIn, onToggleSkip }) {
  const { t } = useI18n()
  const schedule = habit.currentSchedule || null
  const paused = Boolean(schedule?.paused)
  const measurable = schedule?.targetAmount !== null && schedule?.targetAmount !== undefined
  const actionable = Boolean(habit.expected) && !paused && Boolean(schedule)
  const checkIn = habit.todayCheckIn || null
  const status = checkIn?.status || null
  const done = status === 'done'
  const skipped = status === 'skipped'
  const pending = Boolean(pendingAction)

  const [amountOpen, setAmountOpen] = useState(false)
  const [amountValue, setAmountValue] = useState('')
  const [amountError, setAmountError] = useState(null)
  const amountRef = useRef(null)
  const amountInputId = useId()
  const amountErrorId = `${amountInputId}-error`

  useEffect(() => {
    if (!amountOpen) return undefined
    const frame = requestAnimationFrame(() => {
      amountRef.current?.focus()
      amountRef.current?.select?.()
    })
    return () => cancelAnimationFrame(frame)
  }, [amountOpen])

  const timesLabel = !schedule
    ? ''
    : schedule.timesPerWeek === 7
      ? t('dailyChip')
      : t('timesPerWeekChip', { count: schedule.timesPerWeek })

  let subtitle = ''
  if (paused) subtitle = t('pausedNote')
  else if (!actionable) subtitle = t('notScheduledNote')
  else if (measurable) {
    const target = formatAmount(schedule.targetAmount)
    const unit = schedule.unit || ''
    if (done && checkIn?.amount !== null && checkIn?.amount !== undefined) {
      subtitle = `${t('loggedLabel', { amount: formatAmount(checkIn.amount), target, unit })} · ${t('doneLabel')}`
    } else if (done) {
      subtitle = `${t('targetLabel', { amount: target, unit })} · ${t('doneLabel')}`
    } else if (skipped) {
      subtitle = `${t('targetLabel', { amount: target, unit })} · ${t('skippedLabel')}`
    } else {
      subtitle = `${t('targetLabel', { amount: target, unit })} · ${t('dueTodayLabel')}`
    }
  } else if (done) {
    subtitle = `${t('dueTodayLabel')} · ${t('doneLabel')}`
  } else if (skipped) {
    subtitle = `${t('dueTodayLabel')} · ${t('skippedLabel')}`
  } else {
    subtitle = t('dueTodayLabel')
  }

  let progressPercent = 0
  if (done) {
    if (measurable && checkIn?.amount && Number(schedule?.targetAmount) > 0) {
      progressPercent = Math.min(100, Math.round((Number(checkIn.amount) / Number(schedule.targetAmount)) * 100))
    } else {
      progressPercent = 100
    }
  }

  const budget = habit.skipBudget || null
  const skipRemaining = budget
    ? budget.remaining ?? Math.max(0, (budget.limit ?? 0) - (budget.used ?? 0))
    : null
  const skipExhausted = !skipped && skipRemaining !== null && skipRemaining <= 0
  const budgetText =
    budget && skipRemaining > 0
      ? t('skipBudgetLeft', { remaining: skipRemaining, limit: budget.limit })
      : t('skipBudgetNone')

  const handleDoneClick = () => {
    if (pending || !actionable || done || skipped) return
    if (measurable) {
      if (amountOpen) {
        amountRef.current?.focus()
        return
      }
      setAmountError(null)
      setAmountValue(
        checkIn?.amount !== null && checkIn?.amount !== undefined
          ? String(checkIn.amount)
          : formatAmount(schedule.targetAmount),
      )
      setAmountOpen(true)
      return
    }
    onMarkDone(habit)
  }

  const handleAmountSubmit = async (event) => {
    event.preventDefault()
    if (pending) return
    const text = amountValue.trim()
    if (!text) {
      setAmountError(t('amountRequired'))
      return
    }
    const num = Number(text)
    if (!/^\d+(\.\d{1,2})?$/.test(text) || !Number.isFinite(num) || num <= 0 || num > 9999999999.99) {
      setAmountError(t('amountInvalid'))
      return
    }
    setAmountError(null)
    const success = await onMarkDone(habit, num)
    if (success) {
      setAmountOpen(false)
      setAmountValue('')
    }
  }

  return (
    <article
      className={`habit ${pending ? 'is-pending' : ''} ${done ? 'is-done' : ''} ${skipped ? 'is-skipped' : ''}`}
      aria-busy={pending || undefined}
    >
      <div className={`habit-icon ${habitAccentFor(habit.id)}`} aria-hidden="true">
        <i className={`fa-solid ${habitIconFor(habit.id)}`} />
      </div>

      <div className="habit-info">
        <h3>
          <span>{habit.title}</span>
          {!paused && timesLabel ? <span className="chip chip-green">{timesLabel}</span> : null}
          {done ? (
            <span className="chip chip-green habit-status-chip">
              <i className="fa-solid fa-check" aria-hidden="true" /> {t('doneLabel')}
            </span>
          ) : null}
          {skipped ? <span className="chip chip-amber">{t('skippedLabel')}</span> : null}
        </h3>
        <p>{subtitle}</p>
        {actionable ? (
          <>
            <div className="progress-line" aria-hidden="true">
              <span
                className={skipped ? 'is-skipped' : ''}
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            {budget ? <p className="habit-budget">{budgetText}</p> : null}
          </>
        ) : null}
      </div>

      <div className="habit-actions">
        {actionable ? (
          done || skipped ? (
            <>
              <span
                className={`habit-state ${done ? 'habit-state-done' : 'habit-state-skipped'}`}
              >
                <i
                  className={`fa-solid ${done ? 'fa-check' : 'fa-forward'}`}
                  aria-hidden="true"
                />
                <span>{done ? t('doneLabel') : t('skippedLabel')}</span>
              </span>
              <button
                type="button"
                className="undo-btn"
                aria-label={
                  done
                    ? t('undoDoneAria', { title: habit.title })
                    : t('undoSkipAria', { title: habit.title })
                }
                aria-busy={pendingAction === 'clear' || undefined}
                onClick={() => {
                  if (!pending && actionable) onClearCheckIn(habit)
                }}
                disabled={pending}
              >
                <i
                  className={`fa-solid ${pendingAction === 'clear' ? 'fa-circle-notch fa-spin' : 'fa-rotate-left'}`}
                  aria-hidden="true"
                />
                <span>{t('undoButton')}</span>
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="check-btn"
                aria-pressed="false"
                aria-label={t('markDoneAria', { title: habit.title })}
                aria-busy={pendingAction === 'done' || pendingAction === 'clear' || undefined}
                onClick={handleDoneClick}
                disabled={pending}
              >
                <i
                  className={`fa-solid ${pendingAction === 'done' || pendingAction === 'clear' ? 'fa-circle-notch fa-spin' : 'fa-check'}`}
                  aria-hidden="true"
                />
                <span>{t('markDone')}</span>
              </button>
              <button
                type="button"
                className="skip-btn"
                aria-pressed="false"
                aria-label={t('skipAria', { title: habit.title })}
                aria-busy={pendingAction === 'skip' || undefined}
                onClick={() => {
                  if (!pending && actionable) onToggleSkip(habit)
                }}
                disabled={pending || skipExhausted || amountOpen}
                title={skipExhausted ? t('skipBudgetNone') : undefined}
              >
                {pendingAction === 'skip' ? (
                  <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" />
                ) : null}
                <span>{t('skipButton')}</span>
              </button>
            </>
          )
        ) : (
          <span className={`chip ${paused ? 'chip-amber' : ''}`}>
            {paused ? t('pausedChip') : t('notScheduledNote')}
          </span>
        )}
      </div>

      {amountOpen ? (
        <form className="amount-form" onSubmit={handleAmountSubmit} noValidate>
          <label htmlFor={amountInputId} className="amount-label">
            {t('amountLabel', { unit: schedule.unit || '' })}
          </label>
          <div className="amount-row">
            <input
              ref={amountRef}
              id={amountInputId}
              name="amount"
              type="text"
              inputMode="decimal"
              autoComplete="off"
              className={`input amount-input ${amountError ? 'has-error' : ''}`}
              placeholder={t('amountPlaceholder', { amount: formatAmount(schedule.targetAmount) })}
              value={amountValue}
              aria-invalid={amountError ? 'true' : undefined}
              aria-describedby={amountError ? amountErrorId : undefined}
              onChange={(event) => {
                setAmountValue(event.target.value)
                if (amountError) setAmountError(null)
              }}
            />
            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={pending}
              aria-busy={pendingAction === 'done' || undefined}
            >
              <i
                className={`fa-solid ${pendingAction === 'done' ? 'fa-circle-notch fa-spin' : 'fa-check'}`}
                aria-hidden="true"
              />
              <span>{t('saveAmount')}</span>
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setAmountOpen(false)
                setAmountError(null)
              }}
              disabled={pending}
            >
              {t('cancel')}
            </button>
          </div>
          {amountError ? (
            <p id={amountErrorId} className="field-error" role="alert">
              <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
              <span>{amountError}</span>
            </p>
          ) : null}
        </form>
      ) : null}
    </article>
  )
}
