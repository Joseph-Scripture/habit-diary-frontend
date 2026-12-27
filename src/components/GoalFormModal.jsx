import { useRef, useState } from 'react'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import Modal from './Modal.jsx'
import TextField from './TextField.jsx'
import { goalsApi } from '../lib/api.js'
import { describeApiError, focusFirstInvalid } from '../lib/errors.js'
import { useI18n } from '../lib/i18n.jsx'

export default function GoalFormModal({ goal = null, defaultYear, onClose, onSaved, onUnauthorized }) {
  const { t } = useI18n()
  const formRef = useRef(null)
  const editing = Boolean(goal?.id)
  const [title, setTitle] = useState(goal?.title || '')
  const [description, setDescription] = useState(goal?.description || '')
  const [year, setYear] = useState(String(goal?.year || defaultYear || ''))
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    const next = {}
    const trimmedTitle = title.trim()
    if (!trimmedTitle) next.title = t('errTitleRequired')
    else if (trimmedTitle.length > 200) next.title = t('errTitleLong')

    if (description.trim().length > 2000) next.description = t('errDescriptionLong')

    const yearNum = Number(year)
    if (!Number.isInteger(yearNum) || yearNum < 2026 || yearNum > 2100) {
      next.year = t('errYearInvalid')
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
      focusFirstInvalid(formRef)
      return
    }

    setSubmitting(true)
    try {
      const payload = {
        title: title.trim(),
        description: description.trim() || null,
        year: Number(year),
      }
      const result = editing
        ? await goalsApi.update(goal.id, payload)
        : await goalsApi.create(payload)
      const saved = result?.goal ?? result
      await onSaved?.(saved, editing ? 'updated' : 'created')
    } catch (err) {
      if (err?.status === 401) {
        await onUnauthorized?.()
        return
      }
      const described = describeApiError(err, t)
      const f = described.fieldErrors || {}
      setErrors({ title: f.title, description: f.description, year: f.year })
      setBanner(described.banner)
      focusFirstInvalid(formRef)
    } finally {
      setSubmitting(false)
    }
  }

  const clearError = (field) => {
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: undefined }))
  }

  return (
    <Modal
      title={editing ? t('goalEdit') : t('goalNew')}
      subtitle={editing ? t('goalEditSubtitle') : t('goalCreateSubtitle')}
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
            form="goal-form"
            loading={submitting}
            loadingText={t('saving')}
            icon={editing ? 'fa-check' : 'fa-plus'}
          >
            {editing ? t('saveChanges') : t('goalCreate')}
          </Button>
        </>
      }
    >
      {banner ? (
        <Alert variant="error" title={t('errorSummary')}>
          {banner}
        </Alert>
      ) : null}
      <form id="goal-form" ref={formRef} className="auth-form modal-form" onSubmit={handleSubmit} noValidate>
        <TextField
          label={t('goalTitleLabel')}
          id="goal-title"
          name="title"
          type="text"
          placeholder={t('goalTitlePlaceholder')}
          icon="fa-bullseye"
          required
          maxLength={200}
          value={title}
          error={errors.title}
          data-autofocus="true"
          onChange={(event) => {
            setTitle(event.target.value)
            clearError('title')
          }}
        />
        <div className={`field ${errors.description ? 'has-error' : ''}`}>
          <label htmlFor="goal-description" className="field-label">
            <span>{t('goalDescriptionLabel')}</span>
            <span className="field-optional">{t('optional')}</span>
          </label>
          <textarea
            id="goal-description"
            name="description"
            className="input"
            rows={4}
            maxLength={2000}
            placeholder={t('goalDescriptionPlaceholder')}
            value={description}
            aria-invalid={errors.description ? 'true' : undefined}
            aria-describedby={errors.description ? 'goal-description-error' : undefined}
            onChange={(event) => {
              setDescription(event.target.value)
              clearError('description')
            }}
          />
          {errors.description ? (
            <p id="goal-description-error" className="field-error" role="alert">
              <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
              <span>{errors.description}</span>
            </p>
          ) : (
            <p className="field-hint">{t('goalDescriptionHint')}</p>
          )}
        </div>
        <TextField
          label={t('goalYearLabel')}
          id="goal-year"
          name="year"
          type="number"
          min={2026}
          max={2100}
          step={1}
          inputMode="numeric"
          required
          value={year}
          error={errors.year}
          hint={t('goalYearHint')}
          onChange={(event) => {
            setYear(event.target.value)
            clearError('year')
          }}
        />
      </form>
    </Modal>
  )
}
