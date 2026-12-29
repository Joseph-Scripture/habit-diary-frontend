import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import LanguageToggle from '../components/LanguageToggle.jsx'
import SegmentedControl from '../components/SegmentedControl.jsx'
import SettingsDataExport from '../components/SettingsDataExport.jsx'
import SettingsDevices from '../components/SettingsDevices.jsx'
import SettingsNotifications from '../components/SettingsNotifications.jsx'
import ShimmerBar from '../components/ShimmerBar.jsx'
import { Skeleton } from '../components/Skeleton.jsx'
import TextField from '../components/TextField.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, authApi, profileApi, todayApi } from '../lib/api.js'
import { describeApiError } from '../lib/errors.js'
import { formatFullDay, initialsFor } from '../lib/format.js'
import { useI18n } from '../lib/i18n.jsx'

const TIMEZONE_OPTIONS = [
  'Africa/Douala',
  'Europe/Paris',
  'Europe/London',
  'Europe/Brussels',
  'Etc/UTC',
  'America/New_York',
  'America/Los_Angeles',
  'America/Toronto',
  'Africa/Lagos',
  'Africa/Johannesburg',
  'Asia/Tokyo',
  'Australia/Sydney',
]

function memberSince(iso, lang) {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  const locale = lang === 'fr' ? 'fr-FR' : 'en-GB'
  try {
    return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(date)
  } catch {
    return ''
  }
}

export default function SettingsPage() {
  const { t, lang, setLang } = useI18n()
  const { user, setUser, clearSession, logout, refresh } = useAuth()
  const navigate = useNavigate()

  const [today, setToday] = useState(null)
  const [todayStatus, setTodayStatus] = useState('loading')
  const [todayError, setTodayError] = useState(null)
  const [todayReload, setTodayReload] = useState(0)

  const [name, setName] = useState(user?.name || '')
  const [nameSaving, setNameSaving] = useState(false)
  const [nameError, setNameError] = useState(null)
  const [nameFieldError, setNameFieldError] = useState(null)

  const [prefLang, setPrefLang] = useState(user?.locale === 'fr' ? 'fr' : user?.locale === 'en' ? 'en' : lang)
  const [timezone, setTimezone] = useState(user?.timezone || 'Africa/Douala')
  const [prefsSaving, setPrefsSaving] = useState(false)
  const [prefsError, setPrefsError] = useState(null)
  const [prefsFieldErrors, setPrefsFieldErrors] = useState({})

  const [notice, setNotice] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [confirmBusy, setConfirmBusy] = useState(false)

  const [logoutBusy, setLogoutBusy] = useState(false)
  const [logoutError, setLogoutError] = useState(null)

  const [deletePassword, setDeletePassword] = useState('')
  const [deleteError, setDeleteError] = useState(null)
  const [deleteFieldError, setDeleteFieldError] = useState(null)
  const passwordRef = useRef(null)

  const handleUnauthorized = useCallback(() => {
    refresh().catch(() => {})
  }, [refresh])

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for diary-day preview
    setTodayStatus('loading')
    setTodayError(null)
    ;(async () => {
      try {
        const data = await todayApi.get(controller.signal)
        if (!active) return
        setToday(data)
        setTodayStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
          return
        }
        if (!active) return
        setTodayError(err)
        setTodayStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [todayReload, handleUnauthorized])

  const timezoneChoices = useMemo(() => {
    const list = [...TIMEZONE_OPTIONS]
    if (timezone && !list.includes(timezone)) list.unshift(timezone)
    return list
  }, [timezone])

  const handleNameSave = async (event) => {
    event.preventDefault()
    if (nameSaving) return
    setNameError(null)
    setNameFieldError(null)
    setNotice(null)
    const trimmed = name.trim()
    if (trimmed.length > 100) {
      setNameFieldError(t('errNameTooLong'))
      return
    }
    setNameSaving(true)
    try {
      const result = await profileApi.update({ name: trimmed })
      const updated = result?.user
      if (updated) {
        setUser(updated)
        setName(updated.name || '')
      }
      setNotice({ key: 'settingsProfileSaved' })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && err.code !== 'invalid_credentials') {
        handleUnauthorized()
        return
      }
      const described = describeApiError(err, t)
      setNameFieldError(described.fieldErrors?.name || null)
      setNameError(described.banner)
    } finally {
      setNameSaving(false)
    }
  }

  const handlePrefsSave = async (event) => {
    event.preventDefault()
    if (prefsSaving) return
    setPrefsError(null)
    setPrefsFieldErrors({})
    setNotice(null)
    if (!timezone.trim()) {
      setPrefsFieldErrors({ timezone: t('errTimezoneInvalid') })
      return
    }
    setPrefsSaving(true)
    try {
      const result = await profileApi.update({ locale: prefLang, timezone: timezone.trim() })
      const updated = result?.user
      if (updated) {
        setUser(updated)
        setPrefLang(updated.locale === 'fr' ? 'fr' : 'en')
        setTimezone(updated.timezone || timezone)
        setLang(updated.locale === 'fr' ? 'fr' : 'en')
      }
      setNotice({ key: 'settingsPrefsSaved' })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401 && err.code !== 'invalid_credentials') {
        handleUnauthorized()
        return
      }
      const described = describeApiError(err, t)
      setPrefsFieldErrors({
        timezone: described.fieldErrors?.timezone || null,
        locale: described.fieldErrors?.locale || null,
      })
      setPrefsError(described.banner)
    } finally {
      setPrefsSaving(false)
    }
  }

  const handleLogout = async () => {
    if (logoutBusy) return
    setLogoutError(null)
    setNotice(null)
    setLogoutBusy(true)
    try {
      await logout()
      navigate('/login', { replace: true, state: { notice: 'loggedOut' } })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        navigate('/login', { replace: true })
        return
      }
      setLogoutError(err)
    } finally {
      setLogoutBusy(false)
    }
  }

  const runConfirm = async () => {
    if (!confirm || confirmBusy) return
    setConfirmBusy(true)
    if (confirm.kind === 'logoutAll') {
      setLogoutError(null)
      try {
        await authApi.logoutAll()
        clearSession('loggedOut')
      } catch (err) {
        setConfirm(null)
        if (err instanceof ApiError && err.status === 401) {
          clearSession('loggedOut')
          return
        }
        setLogoutError(err)
      } finally {
        setConfirmBusy(false)
      }
      return
    }

    if (confirm.kind === 'deleteAccount') {
      setDeleteError(null)
      setDeleteFieldError(null)
      setNotice(null)
      try {
        await authApi.deleteAccount(deletePassword)
        setConfirm(null)
        clearSession('accountDeleted')
      } catch (err) {
        setConfirm(null)
        if (err instanceof ApiError && err.code === 'invalid_credentials') {
          setDeleteFieldError(t('settingsWrongPassword'))
          window.requestAnimationFrame(() => passwordRef.current?.focus())
          return
        }
        if (err instanceof ApiError && err.status === 401) {
          handleUnauthorized()
          return
        }
        const described = describeApiError(err, t)
        setDeleteFieldError(described.fieldErrors?.password || null)
        setDeleteError(described.banner)
      } finally {
        setConfirmBusy(false)
      }
    }
  }

  const handleDeleteClick = () => {
    if (confirmBusy) return
    setDeleteError(null)
    setDeleteFieldError(null)
    setNotice(null)
    if (!deletePassword) {
      setDeleteFieldError(t('settingsPasswordRequired'))
      passwordRef.current?.focus()
      return
    }
    setConfirm({ kind: 'deleteAccount' })
  }

  const anyBusy = nameSaving || prefsSaving || logoutBusy || confirmBusy
  const displayName = (user?.name || '').trim() || user?.email || t('settingsNoName')
  const since = memberSince(user?.createdAt, lang)

  return (
    <div className="page workspace-page settings-page">
      <ShimmerBar active={anyBusy} />

      <header className="page-topbar">
        <div>
          <p className="eyebrow">
            <i className="fa-solid fa-sliders" aria-hidden="true" />
            <span>{t('settingsEyebrow')}</span>
          </p>
          <h1>{t('settingsTitle')}</h1>
          <p className="sub">{t('settingsSubtitle')}</p>
        </div>
        <div className="top-actions">
          <span className="desktop-only">
            <LanguageToggle />
          </span>
        </div>
      </header>

      {notice ? (
        <Alert variant="success" onDismiss={() => setNotice(null)} dismissLabel={t('dismiss')}>
          {t(notice.key)}
        </Alert>
      ) : null}

      <div className="settings-layout">
        <div className="stack-lg">
          <section className="card settings-section" aria-labelledby="profile-heading">
            <div className="card-head">
              <div>
                <h2 id="profile-heading">{t('settingsProfileTitle')}</h2>
                <p>{t('settingsProfileSubtitle')}</p>
              </div>
            </div>

            <div className="profile-row">
              <div className="avatar" aria-hidden="true">
                {initialsFor(user)}
              </div>
              <div>
                <div className="p-name">{displayName}</div>
                <div className="p-mail">{user?.email}</div>
              </div>
            </div>

            <form onSubmit={handleNameSave} noValidate>
              {nameError ? (
                <Alert variant="error" title={t('errorSummary')}>
                  {nameError}
                </Alert>
              ) : null}
              <div className="form-row">
                <TextField
                  label={t('settingsNameLabel')}
                  id="settings-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  maxLength={100}
                  value={name}
                  error={nameFieldError}
                  onChange={(event) => {
                    setName(event.target.value)
                    setNameFieldError(null)
                  }}
                />
                <div className="field">
                  <span className="field-label">{t('settingsEmailLabel')}</span>
                  <div className="readonly-value">
                    <span>{user?.email}</span>
                    <span className="chip">{t('settingsReadOnly')}</span>
                  </div>
                </div>
              </div>
              <div className="settings-actions">
                <Button
                  type="submit"
                  variant="primary"
                  icon="fa-check"
                  loading={nameSaving}
                  loadingText={t('saving')}
                >
                  {t('settingsSaveProfile')}
                </Button>
              </div>
            </form>
          </section>

          <section className="card settings-section" aria-labelledby="prefs-heading">
            <div className="card-head">
              <div>
                <h2 id="prefs-heading">{t('settingsPrefsTitle')}</h2>
                <p>{t('settingsPrefsSubtitle')}</p>
              </div>
            </div>

            <form onSubmit={handlePrefsSave} noValidate>
              {prefsError ? (
                <Alert variant="error" title={t('errorSummary')}>
                  {prefsError}
                </Alert>
              ) : null}
              <div className="form-row">
                <div className="field">
                  <span className="field-label">{t('settingsLanguageLabel')}</span>
                  <SegmentedControl
                    label={t('settingsLanguageLabel')}
                    value={prefLang}
                    onChange={(value) => {
                      setPrefLang(value)
                      setPrefsFieldErrors((prev) => ({ ...prev, locale: null }))
                    }}
                    options={[
                      { value: 'en', label: t('langEnglish') },
                      { value: 'fr', label: t('langFrench') },
                    ]}
                  />
                  {prefsFieldErrors.locale ? (
                    <p className="field-error" role="alert">
                      <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                      <span>{prefsFieldErrors.locale}</span>
                    </p>
                  ) : null}
                </div>
                <div className={`field ${prefsFieldErrors.timezone ? 'has-error' : ''}`}>
                  <label htmlFor="settings-timezone" className="field-label">
                    <span>{t('settingsTimezoneLabel')}</span>
                  </label>
                  <select
                    id="settings-timezone"
                    className="input"
                    value={timezone}
                    aria-invalid={prefsFieldErrors.timezone ? 'true' : undefined}
                    onChange={(event) => {
                      setTimezone(event.target.value)
                      setPrefsFieldErrors((prev) => ({ ...prev, timezone: null }))
                    }}
                  >
                    {timezoneChoices.map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                  </select>
                  {prefsFieldErrors.timezone ? (
                    <p className="field-error" role="alert">
                      <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                      <span>{prefsFieldErrors.timezone}</span>
                    </p>
                  ) : null}
                </div>
              </div>

              <div className="timezone-preview">
                <i className="fa-solid fa-clock" aria-hidden="true" />
                <span>
                  {today?.diaryDay && timezone === user?.timezone ? (
                    t('settingsTimezonePreviewCurrent', {
                      timezone: user?.timezone || timezone,
                      date: formatFullDay(today.diaryDay, lang),
                    })
                  ) : (
                    t('settingsTimezonePreviewChange', { timezone })
                  )}
                </span>
              </div>

              <div className="settings-actions">
                <Button
                  type="submit"
                  variant="primary"
                  icon="fa-check"
                  loading={prefsSaving}
                  loadingText={t('saving')}
                >
                  {t('settingsSavePrefs')}
                </Button>
              </div>
            </form>
          </section>

          <SettingsNotifications onUnauthorized={handleUnauthorized} />

          <SettingsDataExport onUnauthorized={handleUnauthorized} />

          <SettingsDevices onUnauthorized={handleUnauthorized} />

          <section className="card settings-section" aria-labelledby="security-heading">
            <div className="card-head">
              <div>
                <h2 id="security-heading">{t('settingsSecurityTitle')}</h2>
                <p>{t('settingsSecuritySubtitle')}</p>
              </div>
            </div>
            {logoutError ? (
              <Alert variant="error" title={t('errorSummary')}>
                {describeApiError(logoutError, t).banner}
              </Alert>
            ) : null}
            <div className="pref-row">
              <div>
                <div className="pref-label">{t('settingsSessionsLabel')}</div>
                <div className="pref-value">{t('settingsSessionsValue')}</div>
              </div>
              <Button
                variant="secondary"
                className="btn-sm"
                icon="fa-right-from-bracket"
                loading={confirmBusy && confirm?.kind === 'logoutAll'}
                loadingText={t('settingsSigningOut')}
                onClick={() => setConfirm({ kind: 'logoutAll' })}
              >
                {t('settingsSignOutAll')}
              </Button>
            </div>
            <div className="pref-row">
              <div>
                <div className="pref-label">{t('settingsPasswordLabel')}</div>
                <div className="pref-value">{t('settingsPasswordValue')}</div>
              </div>
              <span className="chip">{t('settingsPasswordManaged')}</span>
            </div>
            <p className="privacy-note">
              <i className="fa-solid fa-shield-halved" aria-hidden="true" />
              <span>{t('settingsSecurityNote')}</span>
            </p>
          </section>

          <section className="card settings-section danger-zone" aria-labelledby="account-danger-heading">
            <div className="card-head">
              <div>
                <h2 id="account-danger-heading">{t('settingsDangerTitle')}</h2>
                <p>{t('settingsDangerSubtitle')}</p>
              </div>
            </div>
            {deleteError ? (
              <Alert variant="error" title={t('errorSummary')} onDismiss={() => setDeleteError(null)} dismissLabel={t('dismiss')}>
                {describeApiError(deleteError, t).banner}
              </Alert>
            ) : null}
            <TextField
              label={t('settingsDeletePasswordLabel')}
              id="delete-password"
              name="deletePassword"
              type="password"
              autoComplete="current-password"
              placeholder={t('settingsDeletePasswordPlaceholder')}
              value={deletePassword}
              error={deleteFieldError}
              inputRef={passwordRef}
              onChange={(event) => {
                setDeletePassword(event.target.value)
                setDeleteFieldError(null)
              }}
            />
            <div className="danger-row">
              <p>{t('settingsDangerNote')}</p>
              <Button
                variant="danger"
                icon="fa-trash-can"
                loading={confirmBusy && confirm?.kind === 'deleteAccount'}
                loadingText={t('deleting')}
                disabled={confirmBusy}
                onClick={handleDeleteClick}
              >
                {t('settingsDeleteAccount')}
              </Button>
            </div>
          </section>
        </div>

        <div className="stack">
          <section className="card" aria-labelledby="day-info-heading">
            <div className="card-head">
              <h2 id="day-info-heading">{t('settingsDiaryDayTitle')}</h2>
              {todayStatus === 'ready' ? <span className="chip chip-green">{t('settingsLiveChip')}</span> : null}
            </div>
            {todayStatus === 'loading' ? (
              <div className="stack" aria-hidden="true">
                <Skeleton w="70%" h={14} />
                <Skeleton w="90%" h={12} r={99} />
                <Skeleton w="60%" h={14} />
                <Skeleton w="85%" h={12} r={99} />
                <Skeleton w="66%" h={14} />
                <Skeleton w="80%" h={12} r={99} />
              </div>
            ) : todayStatus === 'error' ? (
              <Alert variant="error" title={t('errorSummary')}>
                <p>{todayError ? describeApiError(todayError, t).banner : t('errUnknown')}</p>
                <Button
                  variant="secondary"
                  className="btn-sm"
                  icon="fa-rotate-right"
                  style={{ marginTop: 8 }}
                  onClick={() => setTodayReload((value) => value + 1)}
                >
                  {t('retry')}
                </Button>
              </Alert>
            ) : (
              <div className="info-list">
                <div className="info-item">
                  <i className="fa-solid fa-calendar-day" aria-hidden="true" />
                  <div>
                    <strong>{formatFullDay(today?.diaryDay, lang)}</strong>
                    {t('settingsDiaryDayNow', { timezone: today?.timezone || user?.timezone || '' })}
                  </div>
                </div>
                <div className="info-item">
                  <i className="fa-solid fa-moon" aria-hidden="true" />
                  <div>
                    <strong>{t('settingsRolloverValue')}</strong>
                    {t('settingsRolloverNote')}
                  </div>
                </div>
                <div className="info-item">
                  <i className="fa-solid fa-database" aria-hidden="true" />
                  <div>
                    <strong>{t('settingsStoredDatesTitle')}</strong>
                    {t('settingsStoredDatesBody')}
                  </div>
                </div>
              </div>
            )}
          </section>

          <section className="card" aria-labelledby="privacy-settings-heading">
            <div className="card-head">
              <h2 id="privacy-settings-heading">{t('settingsPrivacyTitle')}</h2>
            </div>
            <p className="privacy-note" style={{ marginTop: 0 }}>
              <i className="fa-solid fa-lock" aria-hidden="true" />
              <span>{t('settingsPrivacyJournal')}</span>
            </p>
            <p className="privacy-note">
              <i className="fa-solid fa-wand-magic-sparkles" aria-hidden="true" />
              <span>{t('settingsPrivacyAi')}</span>
            </p>
            <nav className="legal-inline-links" aria-label={t('legalNavLabel')}>
              <Link to="/terms" className="text-link">
                {t('legalTermsLink')}
              </Link>
              <Link to="/privacy" className="text-link">
                {t('legalPrivacyLink')}
              </Link>
            </nav>
          </section>

          <section className="card" aria-labelledby="session-card-heading">
            <div className="card-head">
              <h2 id="session-card-heading">{t('settingsSessionTitle')}</h2>
            </div>
            <div className="pref-row">
              <div>
                <div className="pref-label">{t('settingsSignedInAs')}</div>
                <div className="pref-value">
                  {user?.email}
                  {since ? ` · ${t('settingsMemberSince', { month: since })}` : ''}
                </div>
              </div>
            </div>
            <Button
              variant="secondary"
              className="btn-block"
              icon="fa-right-from-bracket"
              loading={logoutBusy}
              loadingText={t('settingsSigningOut')}
              disabled={anyBusy && !logoutBusy}
              onClick={handleLogout}
              style={{ marginTop: 10 }}
            >
              {t('logout')}
            </Button>
            <p className="privacy-note">
              <i className="fa-solid fa-circle-info" aria-hidden="true" />
              <span>
                {t('settingsNeedPasswordHelp')}{' '}
                <Link className="text-link" to="/forgot-password">
                  {t('forgotLink')}
                </Link>
              </span>
            </p>
          </section>
        </div>
      </div>

      {confirm?.kind === 'logoutAll' ? (
        <ConfirmDialog
          title={t('settingsSignOutAllConfirmTitle')}
          message={t('settingsSignOutAllConfirmBody')}
          confirmLabel={t('settingsSignOutAll')}
          cancelLabel={t('cancel')}
          loadingText={t('settingsSigningOut')}
          loading={confirmBusy}
          onConfirm={runConfirm}
          onClose={() => {
            if (!confirmBusy) setConfirm(null)
          }}
        />
      ) : null}

      {confirm?.kind === 'deleteAccount' ? (
        <ConfirmDialog
          title={t('settingsDeleteConfirmTitle')}
          message={t('settingsDeleteConfirmBody', { email: user?.email || '' })}
          confirmLabel={t('settingsDeleteAccount')}
          cancelLabel={t('cancel')}
          loadingText={t('deleting')}
          danger
          loading={confirmBusy}
          onConfirm={runConfirm}
          onClose={() => {
            if (!confirmBusy) setConfirm(null)
          }}
        />
      ) : null}
    </div>
  )
}
