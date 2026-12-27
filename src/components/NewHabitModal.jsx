import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import ShimmerBar from './ShimmerBar.jsx'
import TextField from './TextField.jsx'
import { habitsApi } from '../lib/api.js'
import { useI18n } from '../lib/i18n.jsx'
import { describeApiError } from '../lib/errors.js'

const TIMES_OPTIONS = [1, 2, 3, 4, 5, 6, 7]
const SKIP_OPTIONS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

export default function NewHabitModal({
  onClose,
  onCreated,
  onUnauthorized,
  goals = null,
  defaultGoalId = null,
  milestones = null,
  lockGoal = false,
}) {
  const { t } = useI18n()
  const titleId = useId()
  const dialogRef = useRef(null)
  const titleRef = useRef(null)

  const [title, setTitle] = useState('')
  const [timesPerWeek, setTimesPerWeek] = useState('7')
  const [skipsPerMonth, setSkipsPerMonth] = useState('2')
  const [goalId, setGoalId] = useState(defaultGoalId ? String(defaultGoalId) : '')
  const [milestoneId, setMilestoneId] = useState('')
  const [measurable, setMeasurable] = useState(false)
  const [unit, setUnit] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    titleRef.current?.focus()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const dialog = dialogRef.current
      if (!dialog) return
      const focusables = Array.from(
        dialog.querySelectorAll(
          'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ),
      ).filter((el) => el.offsetParent !== null)
      if (focusables.length === 0) return
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      if (previousFocus instanceof HTMLElement && document.contains(previousFocus)) {
        previousFocus.focus()
      }
    }
  }, [onClose])

  const focusFirstError = () => {
    requestAnimationFrame(() => {
      const el = dialogRef.current?.querySelector('[aria-invalid="true"]')
      if (el instanceof HTMLElement) el.focus()
    })
  }

  const validate = () => {
    const next = {}
    const trimmedTitle = title.trim()
    if (!trimmedTitle) next.title = t('errHabitTitleRequired')
    else if (trimmedTitle.length > 200) next.title = t('errHabitTitleLong')

    const times = Number(timesPerWeek)
    if (!Number.isInteger(times) || times < 1 || times > 7) next.timesPerWeek = t('errTimesPerWeek')

    const skips = Number(skipsPerMonth)
    if (!Number.isInteger(skips) || skips < 0 || skips > 31) next.skipsPerMonth = t('errSkipsPerMonth')

    if (measurable) {
      const trimmedUnit = unit.trim()
      if (!trimmedUnit) next.unit = t('errUnitRequired')
      else if (trimmedUnit.length > 40) next.unit = t('errUnitLong')

      const amountText = targetAmount.trim()
      if (!amountText) next.targetAmount = t('errTargetRequired')
      else if (
        !/^\d+(\.\d{1,2})?$/.test(amountText) ||
        Number(amountText) <= 0 ||
        Number(amountText) > 9999999999.99
      ) {
        next.targetAmount = t('errTargetInvalid')
      }
    }
    return next
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (submitting) return
    setBanner(null)
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError()
      return
    }

    setSubmitting(true)
    try {
      const trimmedTitle = title.trim()
      const schedule = {
        timesPerWeek: Number(timesPerWeek),
        skipsPerMonth: Number(skipsPerMonth),
      }
      if (measurable) {
        schedule.unit = unit.trim()
        schedule.targetAmount = Number(targetAmount.trim())
      }
      const payload = {
        title: trimmedTitle,
        schedule,
        months: [{ description: t('newHabitDefaultPlan', { title: trimmedTitle }) }],
      }
      const resolvedGoalId = lockGoal && defaultGoalId ? defaultGoalId : goalId ? Number(goalId) : null
      if (resolvedGoalId) payload.goalId = resolvedGoalId
      if (milestoneId) payload.milestoneId = Number(milestoneId)
      const result = await habitsApi.create(payload)
      await onCreated(result?.habit ?? result)
    } catch (err) {
      if (err?.status === 401) {
        await onUnauthorized?.()
        return
      }
      const described = describeApiError(err, t)
      const f = described.fieldErrors || {}
      setErrors({
        title: f.title,
        timesPerWeek: f['schedule.timesPerWeek'] || f.timesPerWeek,
        skipsPerMonth: f['schedule.skipsPerMonth'] || f.skipsPerMonth,
        unit: f['schedule.unit'] || f.unit,
        targetAmount: f['schedule.targetAmount'] || f.targetAmount,
        goalId: f.goalId,
        milestoneId: f.milestoneId,
      })
      setBanner(described.banner)
      focusFirstError()
    } finally {
      setSubmitting(false)
    }
  }

  const clearError = (field) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  const content = (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby={titleId} ref={dialogRef}>
        <ShimmerBar active={submitting} />

        <div className="modal-head">
          <div>
            <h2 id={titleId}>{t('newHabitTitle')}</h2>
            <p>{t('newHabitSubtitle')}</p>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={onClose}
            disabled={submitting}
            aria-label={t('closeDialog')}
            title={t('closeDialog')}
          >
            <i className="fa-solid fa-xmark" aria-hidden="true" />
          </button>
        </div>

        {banner ? (
          <Alert variant="error" title={t('errorSummary')}>
            {banner}
          </Alert>
        ) : null}

        <form className="auth-form modal-form" onSubmit={handleSubmit} noValidate>
          <TextField
            label={t('habitTitleLabel')}
            id="new-habit-title"
            name="title"
            type="text"
            placeholder={t('habitTitlePlaceholder')}
            icon="fa-repeat"
            required
            maxLength={200}
            value={title}
            error={errors.title}
            inputRef={titleRef}
            onChange={(event) => {
              setTitle(event.target.value)
              clearError('title')
            }}
          />

          {goals && goals.length > 0 ? (
            lockGoal ? (
              <div className="field">
                <span className="field-label">
                  <span>{t('habitGoalSelectLabel')}</span>
                </span>
                <div className="readonly-value">
                  <span>{goals[0]?.title || '…'}</span>
                  <span className="chip chip-green">{t('habitGoalLinked')}</span>
                </div>
              </div>
            ) : (
              <div className={`field ${errors.goalId ? 'has-error' : ''}`}>
                <label htmlFor="new-habit-goal" className="field-label">
                  <span>{t('habitGoalSelectLabel')}</span>
                  <span className="field-optional">{t('optional')}</span>
                </label>
                <select
                  id="new-habit-goal"
                  name="goalId"
                  className="input"
                  value={goalId}
                  onChange={(event) => {
                    setGoalId(event.target.value)
                    setMilestoneId('')
                    clearError('goalId')
                  }}
                >
                  <option value="">{t('habitGoalNone')}</option>
                  {goals.map((goal) => (
                    <option key={goal.id} value={goal.id}>
                      {goal.title} ({goal.year})
                    </option>
                  ))}
                </select>
                {errors.goalId ? (
                  <p className="field-error" role="alert">
                    <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                    <span>{errors.goalId}</span>
                  </p>
                ) : null}
              </div>
            )
          ) : null}

          {milestones && milestones.length > 0 && (lockGoal || goalId) ? (
            <div className={`field ${errors.milestoneId ? 'has-error' : ''}`}>
              <label htmlFor="new-habit-milestone" className="field-label">
                <span>{t('habitMilestoneSelectLabel')}</span>
                <span className="field-optional">{t('optional')}</span>
              </label>
              <select
                id="new-habit-milestone"
                name="milestoneId"
                className="input"
                value={milestoneId}
                onChange={(event) => {
                  setMilestoneId(event.target.value)
                  clearError('milestoneId')
                }}
              >
                <option value="">{t('habitMilestoneNone')}</option>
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
          ) : null}

          <div className="form-row-2">
            <div className={`field ${errors.timesPerWeek ? 'has-error' : ''}`}>
              <label htmlFor="new-habit-times" className="field-label">
                <span>{t('timesPerWeekLabel')}</span>
              </label>
              <select
                id="new-habit-times"
                name="timesPerWeek"
                className="input"
                value={timesPerWeek}
                aria-invalid={errors.timesPerWeek ? 'true' : undefined}
                aria-describedby={errors.timesPerWeek ? 'new-habit-times-error' : undefined}
                onChange={(event) => {
                  setTimesPerWeek(event.target.value)
                  clearError('timesPerWeek')
                }}
              >
                {TIMES_OPTIONS.map((count) => (
                  <option key={count} value={count}>
                    {count === 7 ? t('dailyChip') : t('timesPerWeekOption', { count })}
                  </option>
                ))}
              </select>
              {errors.timesPerWeek ? (
                <p id="new-habit-times-error" className="field-error" role="alert">
                  <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                  <span>{errors.timesPerWeek}</span>
                </p>
              ) : null}
            </div>

            <div className={`field ${errors.skipsPerMonth ? 'has-error' : ''}`}>
              <label htmlFor="new-habit-skips" className="field-label">
                <span>{t('skipsPerMonthLabel')}</span>
              </label>
              <select
                id="new-habit-skips"
                name="skipsPerMonth"
                className="input"
                value={skipsPerMonth}
                aria-invalid={errors.skipsPerMonth ? 'true' : undefined}
                aria-describedby={errors.skipsPerMonth ? 'new-habit-skips-error' : undefined}
                onChange={(event) => {
                  setSkipsPerMonth(event.target.value)
                  clearError('skipsPerMonth')
                }}
              >
                {SKIP_OPTIONS.map((count) => (
                  <option key={count} value={count}>
                    {count}
                  </option>
                ))}
              </select>
              {errors.skipsPerMonth ? (
                <p id="new-habit-skips-error" className="field-error" role="alert">
                  <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                  <span>{errors.skipsPerMonth}</span>
                </p>
              ) : null}
            </div>
          </div>

          <div className="measurable-block">
            <label className="toggle-check" htmlFor="new-habit-measurable">
              <input
                id="new-habit-measurable"
                type="checkbox"
                checked={measurable}
                onChange={(event) => {
                  setMeasurable(event.target.checked)
                  setErrors((prev) => ({ ...prev, unit: undefined, targetAmount: undefined }))
                }}
              />
              <span className="toggle-check-copy">
                <strong>{t('measurableLabel')}</strong>
                <small>{t('measurableHint')}</small>
              </span>
            </label>

            {measurable ? (
              <div className="form-row-2 measurable-fields">
                <TextField
                  label={t('unitLabel')}
                  id="new-habit-unit"
                  name="unit"
                  type="text"
                  placeholder={t('unitPlaceholder')}
                  required
                  maxLength={40}
                  value={unit}
                  error={errors.unit}
                  onChange={(event) => {
                    setUnit(event.target.value)
                    clearError('unit')
                  }}
                />
                <TextField
                  label={t('targetAmountLabel')}
                  id="new-habit-target"
                  name="targetAmount"
                  type="text"
                  inputMode="decimal"
                  placeholder={t('targetAmountPlaceholder')}
                  required
                  value={targetAmount}
                  error={errors.targetAmount}
                  onChange={(event) => {
                    setTargetAmount(event.target.value)
                    clearError('targetAmount')
                  }}
                />
              </div>
            ) : null}
          </div>

          <p className="modal-note">
            <i className="fa-solid fa-circle-info" aria-hidden="true" />
            <span>{t('newHabitPlanNote', { title: title.trim() || '…' })}</span>
          </p>

          <div className="modal-actions">
            <Button type="button" variant="secondary" onClick={onClose} disabled={submitting}>
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={submitting}
              loadingText={t('creatingHabit')}
              icon="fa-plus"
            >
              {t('createHabit')}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )

  return createPortal(content, document.body)
}
