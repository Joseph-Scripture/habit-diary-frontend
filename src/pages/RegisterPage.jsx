import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../components/AuthLayout.jsx'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import PasswordField from '../components/PasswordField.jsx'
import PasswordStrength from '../components/PasswordStrength.jsx'
import TextField from '../components/TextField.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { describeApiError, focusFirstInvalid } from '../lib/errors.js'
import { validateEmail, validateName, validatePassword } from '../lib/validation.js'

export default function RegisterPage() {
  const { t } = useI18n()
  const { register } = useAuth()
  const navigate = useNavigate()

  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState({})
  const [banner, setBanner] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const validate = () => {
    const next = {}
    const nameErr = validateName(name)
    if (nameErr === 'tooLong') next.name = t('errNameTooLong')

    const emailErr = validateEmail(email)
    if (emailErr === 'required') next.email = t('errRequired')
    else if (emailErr === 'tooLong') next.email = t('errEmailTooLong')
    else if (emailErr === 'invalid') next.email = t('errEmailInvalid')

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
      const payload = { email: email.trim().toLowerCase(), password }
      const trimmedName = name.trim()
      if (trimmedName) payload.name = trimmedName
      await register(payload)
      navigate('/login', { replace: true, state: { email: payload.email, notice: 'registered' } })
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
          <i className="fa-solid fa-user-plus" />
        </div>
        <h1>{t('registerTitle')}</h1>
        <p>{t('registerSubtitle')}</p>
      </header>

      {banner ? (
        <Alert variant="error" title={t('errorSummary')}>
          {banner}
        </Alert>
      ) : null}

      <form className="auth-form" onSubmit={handleSubmit} noValidate>
        <TextField
          label={t('nameLabel')}
          optionalLabel={t('nameOptional')}
          id="register-name"
          name="name"
          type="text"
          autoComplete="name"
          placeholder={t('namePlaceholder')}
          icon="fa-user"
          value={name}
          error={errors.name}
          onChange={(e) => {
            setName(e.target.value)
            if (errors.name) setErrors((p) => ({ ...p, name: undefined }))
          }}
        />

        <TextField
          label={t('emailLabel')}
          id="register-email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder={t('emailPlaceholder')}
          icon="fa-envelope"
          required
          value={email}
          error={errors.email}
          onChange={(e) => {
            setEmail(e.target.value)
            if (errors.email) setErrors((p) => ({ ...p, email: undefined }))
          }}
        />

        <div className="field-group">
          <PasswordField
            label={t('passwordLabel')}
            id="register-password"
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
          id="register-confirm"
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
          loadingText={t('registering')}
          icon="fa-user-plus"
        >
          {t('registerButton')}
        </Button>
      </form>

      <p className="auth-switch">
        {t('haveAccount')} <Link to="/login" className="text-link">{t('signInLink')}</Link>
      </p>
    </AuthLayout>
  )
}
