import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import PasswordField from '../components/PasswordField.jsx'
import PasswordStrength from '../components/PasswordStrength.jsx'
import { authApi } from '../lib/api.js'
import { useI18n } from '../lib/i18n.jsx'
import { describeApiError, focusFirstInvalid } from '../lib/errors.js'
import { validatePassword } from '../lib/validation.js'

export default function ResetPasswordPage() {
  const { t } = useI18n()
  const [searchParams] = useSearchParams()
  const token = useMemo(() => (searchParams.get('token') || '').trim(), [searchParams])

  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [success, setSuccess] = useState(false)
  const [tokenRejected, setTokenRejected] = useState(false)

  const validate = () => {
    const next = {}
    const pwErr = validatePassword(password)
    if (pwErr === 'required') next.password = t('errRequired')
    else if (pwErr === 'tooLong') next.password = t('errPasswordTooLong')
    else if (pwErr === 'weak') next.password = t('errPasswordWeak')

    if (!confirm) next.confirm = t('errRequired')
    else if (confirm !== password) next.confirm = t('errPasswordMatch')
    return next
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBanner(null)
    const nextErrors = validate()
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) {
      focusFirstInvalid()
      return
    }

    setSubmitting(true)
    try {
      await authApi.resetPassword({ token, password })
      setSuccess(true)
    } catch (err) {
      const described = describeApiError(err, t)
      setErrors(described.fieldErrors)
      setBanner(described.banner)
      if (err?.code === 'invalid_token') setTokenRejected(true)
      if (Object.keys(described.fieldErrors).length > 0) focusFirstInvalid()
    } finally {
      setSubmitting(false)
    }
  }

  let content

  if (!token) {
    content = (
      <>
        <header className="auth-head">
          <div className="auth-head-icon auth-head-icon-error" aria-hidden="true">
            <i className="fa-solid fa-link-slash" />
          </div>
          <h1>{t('resetMissingTokenTitle')}</h1>
          <p>{t('resetMissingTokenBody')}</p>
        </header>
        <div className="auth-result">
          <Alert variant="error">{t('resetMissingTokenBody')}</Alert>
          <Link to="/forgot-password" className="btn btn-primary btn-block btn-lg">
            <i className="fa-solid fa-paper-plane" aria-hidden="true" />
            <span>{t('resetRequestNew')}</span>
          </Link>
          <Link to="/login" className="text-link text-link-back">
            <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('forgotBackToLogin')}
          </Link>
        </div>
      </>
    )
  } else if (success) {
    content = (
      <>
        <header className="auth-head">
          <div className="auth-head-icon" aria-hidden="true">
            <i className="fa-solid fa-shield-halved" />
          </div>
          <h1>{t('resetTitle')}</h1>
        </header>
        <div className="auth-result" role="status" aria-live="polite">
          <div className="result-badge result-badge-success" aria-hidden="true">
            <i className="fa-solid fa-check draw-check" />
          </div>
          <Alert variant="success">{t('resetSuccess')}</Alert>
          <Link to="/login" state={{ notice: 'reset' }} className="btn btn-primary btn-block btn-lg">
            <i className="fa-solid fa-arrow-right-to-bracket" aria-hidden="true" />
            <span>{t('resetGoLogin')}</span>
          </Link>
        </div>
      </>
    )
  } else {
    content = (
      <>
        <header className="auth-head">
          <div className="auth-head-icon" aria-hidden="true">
            <i className="fa-solid fa-lock-open" />
          </div>
          <h1>{t('resetTitle')}</h1>
          <p>{t('resetSubtitle')}</p>
        </header>

        {banner ? (
          <Alert variant="error" title={t('errorSummary')}>
            {banner}
          </Alert>
        ) : null}

        <form className="auth-form" onSubmit={handleSubmit} noValidate>
          <div className="field-group">
            <PasswordField
              label={t('newPasswordLabel')}
              id="reset-password"
              name="password"
              autoComplete="new-password"
              placeholder={t('newPasswordPlaceholder')}
              required
              value={password}
              error={errors.password}
              onChange={(e) => {
                setPassword(e.target.value)
                if (errors.password) setErrors((p) => ({ ...p, password: undefined }))
                if (errors.confirm && e.target.value === confirm) {
                  setErrors((p) => ({ ...p, confirm: undefined }))
                }
              }}
            />
            <PasswordStrength password={password} />
          </div>

          <PasswordField
            label={t('confirmPasswordLabel')}
            id="reset-confirm"
            name="confirmPassword"
            autoComplete="new-password"
            placeholder={t('confirmPasswordPlaceholder')}
            required
            value={confirm}
            error={errors.confirm}
            onChange={(e) => {
              setConfirm(e.target.value)
              if (errors.confirm) setErrors((p) => ({ ...p, confirm: undefined }))
            }}
          />

          <Button
            type="submit"
            variant="primary"
            className="btn-block btn-lg"
            loading={submitting}
            loadingText={t('resetting')}
            icon="fa-lock"
          >
            {t('resetButton')}
          </Button>
        </form>

        {tokenRejected ? (
          <p className="auth-switch">
            <Link to="/forgot-password" className="text-link text-link-back">
              <i className="fa-solid fa-rotate-right" aria-hidden="true" /> {t('resetRequestNew')}
            </Link>
          </p>
        ) : (
          <p className="auth-switch">
            <Link to="/login" className="text-link text-link-back">
              <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('forgotBackToLogin')}
            </Link>
          </p>
        )}
      </>
    )
  }

  return <AuthLayout busy={submitting}>{content}</AuthLayout>
}
