import { useState } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import TextField from '../components/TextField.jsx'
import { authApi } from '../lib/api.js'
import { useI18n } from '../lib/i18n.jsx'
import { describeApiError, focusFirstInvalid } from '../lib/errors.js'
import { validateEmail } from '../lib/validation.js'

export default function ForgotPasswordPage() {
  const { t } = useI18n()
  const [email, setEmail] = useState('')
  const [error, setError] = useState(null)
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  const handleSubmit = async (event) => {
    event.preventDefault()
    setBanner(null)
    const emailErr = validateEmail(email)
    let fieldError = null
    if (emailErr === 'required') fieldError = t('errRequired')
    else if (emailErr === 'tooLong') fieldError = t('errEmailTooLong')
    else if (emailErr === 'invalid') fieldError = t('errEmailInvalid')
    setError(fieldError)
    if (fieldError) {
      focusFirstInvalid()
      return
    }

    setSubmitting(true)
    try {
      await authApi.forgotPassword({ email: email.trim().toLowerCase() })
      setSent(true)
    } catch (err) {
      const described = describeApiError(err, t)
      setError(described.fieldErrors.email || null)
      setBanner(described.banner)
      if (described.fieldErrors.email) focusFirstInvalid()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout busy={submitting}>
      <header className="auth-head">
        <div className="auth-head-icon" aria-hidden="true">
          <i className="fa-solid fa-key" />
        </div>
        <h1>{t('forgotTitle')}</h1>
        <p>{t('forgotSubtitle')}</p>
      </header>

      {sent ? (
        <div className="auth-result" role="status" aria-live="polite">
          <div className="result-badge result-badge-success" aria-hidden="true">
            <i className="fa-solid fa-envelope-circle-check" />
          </div>
          <Alert variant="success">{t('forgotSuccess')}</Alert>
          <Link to="/login" className="btn btn-primary btn-block btn-lg">
            <i className="fa-solid fa-arrow-left" aria-hidden="true" />
            <span>{t('forgotBackToLogin')}</span>
          </Link>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => setSent(false)}>
            <i className="fa-solid fa-rotate-right" aria-hidden="true" />
            <span>{t('forgotTryAnother')}</span>
          </button>
        </div>
      ) : (
        <>
          {banner ? (
            <Alert variant="error" title={t('errorSummary')}>
              {banner}
            </Alert>
          ) : null}
          <form className="auth-form" onSubmit={handleSubmit} noValidate>
            <TextField
              label={t('emailLabel')}
              id="forgot-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              placeholder={t('emailPlaceholder')}
              icon="fa-envelope"
              required
              value={email}
              error={error}
              onChange={(e) => {
                setEmail(e.target.value)
                if (error) setError(null)
              }}
            />
            <Button
              type="submit"
              variant="primary"
              className="btn-block btn-lg"
              loading={submitting}
              loadingText={t('sendingLink')}
              icon="fa-paper-plane"
            >
              {t('forgotButton')}
            </Button>
          </form>
          <p className="auth-switch">
            <Link to="/login" className="text-link text-link-back">
              <i className="fa-solid fa-arrow-left" aria-hidden="true" /> {t('forgotBackToLogin')}
            </Link>
          </p>
        </>
      )}
    </AuthLayout>
  )
}
