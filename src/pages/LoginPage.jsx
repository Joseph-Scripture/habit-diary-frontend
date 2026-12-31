import { useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import PasswordField from '../components/PasswordField.jsx'
import TextField from '../components/TextField.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { describeApiError, focusFirstInvalid } from '../lib/errors.js'
import { resolvePostLoginPath } from '../lib/role-routing.js'
import { validateEmail, validateLoginPassword } from '../lib/validation.js'

export default function LoginPage() {
  const { t } = useI18n()
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const emailRef = useRef(null)
  const passwordRef = useRef(null)

  const [email, setEmail] = useState(location.state?.email || '')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const notice = location.state?.notice
  const noticeMessage =
    notice === 'registered'
      ? t('registeredNotice')
      : notice === 'loggedOut'
        ? t('loggedOutNotice')
        : notice === 'accountDeleted'
          ? t('accountDeletedNotice')
          : notice === 'reset'
            ? t('resetSuccess')
            : null

  const validate = () => {
    const next = {}
    const emailErr = validateEmail(email)
    if (emailErr === 'required') next.email = t('errRequired')
    else if (emailErr === 'tooLong') next.email = t('errEmailTooLong')
    else if (emailErr === 'invalid') next.email = t('errEmailInvalid')
    const pwErr = validateLoginPassword(password)
    if (pwErr === 'required') next.password = t('errRequired')
    else if (pwErr === 'tooLong') next.password = t('errPasswordTooLong')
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
      const user = await login({ email: email.trim().toLowerCase(), password })
      const target = resolvePostLoginPath(user, location.state?.from?.pathname)
      navigate(target, { replace: true })
    } catch (err) {
      const described = describeApiError(err, t)
      setErrors(described.fieldErrors)
      setBanner(described.banner)
      if (Object.keys(described.fieldErrors).length > 0) focusFirstInvalid()
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <AuthLayout busy={submitting}>
      <header className="auth-head">
        <div className="auth-head-icon" aria-hidden="true">
          <i className="fa-solid fa-arrow-right-to-bracket" />
        </div>
        <h1>{t('loginTitle')}</h1>
        <p>{t('loginSubtitle')}</p>
      </header>

      {noticeMessage && !banner ? <Alert variant="success">{noticeMessage}</Alert> : null}
      {banner ? (
        <Alert variant="error" title={t('errorSummary')}>
          {banner}
        </Alert>
      ) : null}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          label={t('emailLabel')}
          id="login-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={t('emailPlaceholder')}
          icon="fa-envelope"
          required
          value={email}
          error={errors.email}
          inputRef={emailRef}
          onChange={(e) => {
            setEmail(e.target.value)
            if (errors.email) setErrors((p) => ({ ...p, email: undefined }))
          }}
        />

        <div className="field-group">
          <PasswordField
            label={t('passwordLabel')}
            id="login-password"
            name="password"
            autoComplete="current-password"
            placeholder={t('passwordPlaceholder')}
            required
            value={password}
            error={errors.password}
            inputRef={passwordRef}
            onChange={(e) => {
              setPassword(e.target.value)
              if (errors.password) setErrors((p) => ({ ...p, password: undefined }))
            }}
          />
          <div className="form-inline-end">
            <Link to="/forgot-password" className="text-link">
              {t('forgotLink')}
            </Link>
          </div>
        </div>

        <Button
          type="submit"
          variant="primary"
          className="btn-block btn-lg"
          loading={submitting}
          loadingText={t('loggingIn')}
          icon="fa-arrow-right-to-bracket"
        >
          {t('loginButton')}
        </Button>
      </form>

      <p className="auth-switch">
        {t('noAccount')} <Link to="/register" className="text-link">{t('createAccountLink')}</Link>
      </p>
    </AuthLayout>
  )
}
