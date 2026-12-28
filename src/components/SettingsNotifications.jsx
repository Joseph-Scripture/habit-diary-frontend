import { useEffect, useState } from 'react'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import { Skeleton } from './Skeleton.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, notificationsApi } from '../lib/api.js'
import { describeDevice } from '../lib/device.js'
import { describeApiError } from '../lib/errors.js'
import { formatDateTime, weekdayLongLabel } from '../lib/format.js'
import { useI18n } from '../lib/i18n.jsx'
import {
  clearServerSubscriptionId,
  getExistingPushSubscription,
  getServerSubscriptionId,
  isPushSupported,
  pushError as makePushError,
  serializePushSubscription,
  setServerSubscriptionId,
  subscribeToBrowserPush,
  unsubscribeFromBrowserPush,
} from '../lib/push.js'

const DEFAULT_PREFS = {
  dailyReminderEnabled: false,
  dailyReminderTime: '09:00',
  weeklyReviewEnabled: false,
  weeklyReviewDay: 7,
  weeklyReviewTime: '10:00',
}

const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7]

function currentPermission() {
  if (!isPushSupported()) return 'unsupported'
  return Notification.permission
}

function pushErrorText(err, t) {
  const code = err?.code
  if (code === 'push_disabled') return t('errPushDisabled')
  if (code === 'unsupported') return t('errPushUnsupported')
  if (code === 'denied') return t('errPushDenied')
  if (code === 'permission') return t('errPushPermission')
  if (code === 'missing_key') return t('errPushMissingKey')
  if (code === 'invalid_subscription') return t('errPushSubscription')
  if (err instanceof ApiError) return describeApiError(err, t).banner
  if (err?.name === 'NotAllowedError') return t('errPushDenied')
  return t('errPushSubscription')
}

export default function SettingsNotifications({ onUnauthorized }) {
  const { t, lang } = useI18n()
  const { user } = useAuth()

  const [state, setState] = useState(null)
  const [status, setStatus] = useState('loading')
  const [loadError, setLoadError] = useState(null)
  const [reload, setReload] = useState(0)

  const [prefs, setPrefs] = useState(DEFAULT_PREFS)
  const [prefsSaving, setPrefsSaving] = useState(false)
  const [prefsError, setPrefsError] = useState(null)
  const [prefsFieldErrors, setPrefsFieldErrors] = useState({})
  const [prefsNotice, setPrefsNotice] = useState(null)

  const [permission, setPermission] = useState(() => currentPermission())
  const [localSubscribed, setLocalSubscribed] = useState(false)
  const [localEndpoint, setLocalEndpoint] = useState(null)
  const [pushBusy, setPushBusy] = useState(false)
  const [pushError, setPushError] = useState(null)
  const [pushNotice, setPushNotice] = useState(null)
  const [removingId, setRemovingId] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for notification state
    setStatus('loading')
    setLoadError(null)
    ;(async () => {
      try {
        const data = await notificationsApi.get(controller.signal)
        if (!active) return
        setState(data)
        const saved = data?.preferences || {}
        setPrefs({
          dailyReminderEnabled: Boolean(saved.dailyReminderEnabled),
          dailyReminderTime: saved.dailyReminderTime || DEFAULT_PREFS.dailyReminderTime,
          weeklyReviewEnabled: Boolean(saved.weeklyReviewEnabled),
          weeklyReviewDay: Number(saved.weeklyReviewDay) || DEFAULT_PREFS.weeklyReviewDay,
          weeklyReviewTime: saved.weeklyReviewTime || DEFAULT_PREFS.weeklyReviewTime,
        })
        setStatus('ready')
      } catch (err) {
        if (err?.name === 'AbortError') return
        if (err instanceof ApiError && err.status === 401) {
          onUnauthorized?.()
          return
        }
        if (!active) return
        setLoadError(err)
        setStatus('error')
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [reload, onUnauthorized])

  useEffect(() => {
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- sync browser push permission state
    setPermission(currentPermission())
    if (!isPushSupported()) {
      setLocalSubscribed(false)
      setLocalEndpoint(null)
      return undefined
    }
    ;(async () => {
      try {
        const subscription = await getExistingPushSubscription()
        if (!active) return
        setLocalSubscribed(Boolean(subscription))
        setLocalEndpoint(subscription?.endpoint || null)
      } catch {
        if (!active) return
        setLocalSubscribed(false)
        setLocalEndpoint(null)
      }
    })()
    return () => {
      active = false
    }
  }, [reload])

  const localServerId = getServerSubscriptionId(localEndpoint)
  const subscriptions = Array.isArray(state?.subscriptions) ? state.subscriptions : []
  const localRegistered = Boolean(
    localSubscribed && localServerId && subscriptions.some((sub) => sub.id === localServerId),
  )
  const supported = isPushSupported()
  const serverEnabled = Boolean(state?.pushEnabled && state?.publicKey)

  const handlePrefsSave = async (event) => {
    event.preventDefault()
    if (prefsSaving) return
    setPrefsError(null)
    setPrefsFieldErrors({})
    setPrefsNotice(null)
    setPrefsSaving(true)
    try {
      const result = await notificationsApi.updatePreferences({
        dailyReminderEnabled: Boolean(prefs.dailyReminderEnabled),
        dailyReminderTime: prefs.dailyReminderTime,
        weeklyReviewEnabled: Boolean(prefs.weeklyReviewEnabled),
        weeklyReviewDay: Number(prefs.weeklyReviewDay),
        weeklyReviewTime: prefs.weeklyReviewTime,
      })
      const saved = result?.preferences
      if (saved) {
        setState((prev) => (prev ? { ...prev, preferences: saved } : prev))
        setPrefs({
          dailyReminderEnabled: Boolean(saved.dailyReminderEnabled),
          dailyReminderTime: saved.dailyReminderTime || DEFAULT_PREFS.dailyReminderTime,
          weeklyReviewEnabled: Boolean(saved.weeklyReviewEnabled),
          weeklyReviewDay: Number(saved.weeklyReviewDay) || DEFAULT_PREFS.weeklyReviewDay,
          weeklyReviewTime: saved.weeklyReviewTime || DEFAULT_PREFS.weeklyReviewTime,
        })
      }
      setPrefsNotice({ key: 'settingsNotificationsSaved' })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.()
        return
      }
      const described = describeApiError(err, t)
      const fieldErrors = described.fieldErrors || {}
      setPrefsFieldErrors({
        dailyReminderEnabled: fieldErrors.dailyReminderEnabled || null,
        dailyReminderTime: fieldErrors.dailyReminderTime || null,
        weeklyReviewEnabled: fieldErrors.weeklyReviewEnabled || null,
        weeklyReviewDay: fieldErrors.weeklyReviewDay || null,
        weeklyReviewTime: fieldErrors.weeklyReviewTime || null,
        request: fieldErrors.request || null,
      })
      setPrefsError(fieldErrors.request || described.banner)
    } finally {
      setPrefsSaving(false)
    }
  }

  const handleEnablePush = async () => {
    if (pushBusy) return
    setPushBusy(true)
    setPushError(null)
    setPushNotice(null)
    try {
      if (!state?.pushEnabled || !state?.publicKey) throw makePushError('push_disabled')
      const subscription = await subscribeToBrowserPush(state.publicKey)
      const payload = serializePushSubscription(subscription)
      const result = await notificationsApi.subscribe(payload)
      const saved = result?.subscription
      if (saved?.id) setServerSubscriptionId(payload.endpoint, saved.id)
      setLocalSubscribed(true)
      setLocalEndpoint(payload.endpoint)
      setPermission(currentPermission())
      if (saved) {
        setState((prev) =>
          prev
            ? {
                ...prev,
                subscriptions: [saved, ...(prev.subscriptions || []).filter((sub) => sub.id !== saved.id)],
              }
            : prev,
        )
      }
      setPushNotice({ key: 'settingsPushEnabledToast' })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.()
        return
      }
      setPermission(currentPermission())
      setPushError(err)
    } finally {
      setPushBusy(false)
    }
  }

  const handleDisablePush = async () => {
    if (pushBusy) return
    setPushBusy(true)
    setPushError(null)
    setPushNotice(null)
    try {
      let endpoint = localEndpoint
      if (!endpoint) {
        const existing = await getExistingPushSubscription()
        endpoint = existing?.endpoint || null
      }
      const serverId = getServerSubscriptionId(endpoint)
      if (serverId) {
        try {
          await notificationsApi.unsubscribe(serverId)
        } catch (err) {
          if (!(err instanceof ApiError && err.status === 404)) throw err
        }
      }
      await unsubscribeFromBrowserPush()
      if (endpoint) clearServerSubscriptionId(endpoint)
      setLocalSubscribed(false)
      setLocalEndpoint(null)
      setPermission(currentPermission())
      setState((prev) =>
        prev && serverId
          ? { ...prev, subscriptions: (prev.subscriptions || []).filter((sub) => sub.id !== serverId) }
          : prev,
      )
      setPushNotice({ key: 'settingsPushDisabledToast' })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.()
        return
      }
      setPushError(err)
    } finally {
      setPushBusy(false)
    }
  }

  const handleRemoveSubscription = async (subscription) => {
    if (removingId) return
    setRemovingId(subscription.id)
    setPushError(null)
    setPushNotice(null)
    try {
      try {
        await notificationsApi.unsubscribe(subscription.id)
      } catch (err) {
        if (!(err instanceof ApiError && err.status === 404)) throw err
      }
      let wasLocal = false
      if (localEndpoint && getServerSubscriptionId(localEndpoint) === subscription.id) {
        wasLocal = true
        try {
          await unsubscribeFromBrowserPush()
        } catch {
          // The server subscription is already gone; local cleanup is best-effort.
        }
        clearServerSubscriptionId(localEndpoint)
        setLocalSubscribed(false)
        setLocalEndpoint(null)
        setPermission(currentPermission())
      }
      setState((prev) =>
        prev
          ? { ...prev, subscriptions: (prev.subscriptions || []).filter((sub) => sub.id !== subscription.id) }
          : prev,
      )
      setPushNotice({ key: wasLocal ? 'settingsPushDisabledToast' : 'settingsPushRemoved' })
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized?.()
        return
      }
      setPushError(err)
    } finally {
      setRemovingId(null)
    }
  }

  let pushState = 'ready'
  if (!supported) pushState = 'unsupported'
  else if (permission === 'denied') pushState = 'denied'
  else if (!serverEnabled) pushState = 'server_disabled'
  else if (localSubscribed && localRegistered) pushState = 'enabled'
  else if (localSubscribed) pushState = 'not_registered'

  const pushStatusText = {
    ready: t('settingsPushReady'),
    enabled: t('settingsPushEnabled'),
    not_registered: t('settingsPushNotRegistered'),
    server_disabled: t('settingsPushServerDisabled'),
    denied: t('settingsPushDenied'),
    unsupported: t('settingsPushUnsupported'),
  }[pushState]
  const pushStatusIcon = {
    ready: 'fa-bell',
    enabled: 'fa-bell',
    not_registered: 'fa-arrow-rotate-right',
    server_disabled: 'fa-circle-info',
    denied: 'fa-bell-slash',
    unsupported: 'fa-circle-info',
  }[pushState]

  const canTogglePush = supported && serverEnabled && permission !== 'denied'
  const timezone = user?.timezone || 'Africa/Douala'

  return (
    <section className="card settings-section" aria-labelledby="notifications-heading">
      <div className="card-head">
        <div>
          <h2 id="notifications-heading">{t('settingsNotificationsTitle')}</h2>
          <p>{t('settingsNotificationsSubtitle')}</p>
        </div>
      </div>

      {status === 'loading' ? (
        <div className="stack" aria-hidden="true">
          <Skeleton w="55%" h={14} />
          <Skeleton w="80%" h={12} r={99} />
          <Skeleton w="45%" h={14} />
          <Skeleton w="72%" h={12} r={99} />
        </div>
      ) : status === 'error' ? (
        <Alert variant="error" title={t('errorLoadNotifications')}>
          <p>{loadError ? describeApiError(loadError, t).banner : t('errUnknown')}</p>
          <Button
            variant="secondary"
            className="btn-sm"
            icon="fa-rotate-right"
            style={{ marginTop: 8 }}
            onClick={() => setReload((value) => value + 1)}
          >
            {t('retry')}
          </Button>
        </Alert>
      ) : (
        <>
          {prefsNotice ? (
            <Alert variant="success" onDismiss={() => setPrefsNotice(null)} dismissLabel={t('dismiss')}>
              {t(prefsNotice.key)}
            </Alert>
          ) : null}
          {prefsError ? (
            <Alert variant="error" title={t('errorSummary')} onDismiss={() => setPrefsError(null)} dismissLabel={t('dismiss')}>
              {prefsError}
            </Alert>
          ) : null}

          <form className="notification-form" onSubmit={handlePrefsSave} noValidate>
            <div className="reminder-block">
              <label className="toggle-check">
                <input
                  type="checkbox"
                  checked={prefs.dailyReminderEnabled}
                  onChange={(event) => {
                    setPrefs((prev) => ({ ...prev, dailyReminderEnabled: event.target.checked }))
                    setPrefsFieldErrors((prev) => ({ ...prev, dailyReminderEnabled: null }))
                  }}
                />
                <span className="toggle-check-copy">
                  <strong>{t('settingsDailyReminder')}</strong>
                  <small>{t('settingsDailyReminderHint')}</small>
                </span>
              </label>
              {prefsFieldErrors.dailyReminderEnabled ? (
                <p className="field-error" role="alert">
                  <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                  <span>{prefsFieldErrors.dailyReminderEnabled}</span>
                </p>
              ) : null}
              <div className="reminder-fields reminder-fields-single">
                <div className={`field ${prefsFieldErrors.dailyReminderTime ? 'has-error' : ''}`}>
                  <label htmlFor="notify-daily-time" className="field-label">
                    <span>{t('settingsReminderTime')}</span>
                  </label>
                  <input
                    id="notify-daily-time"
                    className="input"
                    type="time"
                    value={prefs.dailyReminderTime}
                    aria-invalid={prefsFieldErrors.dailyReminderTime ? 'true' : undefined}
                    onChange={(event) => {
                      setPrefs((prev) => ({ ...prev, dailyReminderTime: event.target.value }))
                      setPrefsFieldErrors((prev) => ({ ...prev, dailyReminderTime: null }))
                    }}
                  />
                  {prefsFieldErrors.dailyReminderTime ? (
                    <p className="field-error" role="alert">
                      <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                      <span>{prefsFieldErrors.dailyReminderTime}</span>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <div className="reminder-block">
              <label className="toggle-check">
                <input
                  type="checkbox"
                  checked={prefs.weeklyReviewEnabled}
                  onChange={(event) => {
                    setPrefs((prev) => ({ ...prev, weeklyReviewEnabled: event.target.checked }))
                    setPrefsFieldErrors((prev) => ({ ...prev, weeklyReviewEnabled: null }))
                  }}
                />
                <span className="toggle-check-copy">
                  <strong>{t('settingsWeeklyReview')}</strong>
                  <small>{t('settingsWeeklyReviewHint')}</small>
                </span>
              </label>
              {prefsFieldErrors.weeklyReviewEnabled ? (
                <p className="field-error" role="alert">
                  <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                  <span>{prefsFieldErrors.weeklyReviewEnabled}</span>
                </p>
              ) : null}
              <div className="reminder-fields">
                <div className={`field ${prefsFieldErrors.weeklyReviewDay ? 'has-error' : ''}`}>
                  <label htmlFor="notify-weekly-day" className="field-label">
                    <span>{t('settingsReminderDay')}</span>
                  </label>
                  <select
                    id="notify-weekly-day"
                    className="input"
                    value={prefs.weeklyReviewDay}
                    aria-invalid={prefsFieldErrors.weeklyReviewDay ? 'true' : undefined}
                    onChange={(event) => {
                      setPrefs((prev) => ({ ...prev, weeklyReviewDay: Number(event.target.value) }))
                      setPrefsFieldErrors((prev) => ({ ...prev, weeklyReviewDay: null }))
                    }}
                  >
                    {WEEKDAYS.map((day) => (
                      <option key={day} value={day}>
                        {weekdayLongLabel(day, lang)}
                      </option>
                    ))}
                  </select>
                  {prefsFieldErrors.weeklyReviewDay ? (
                    <p className="field-error" role="alert">
                      <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                      <span>{prefsFieldErrors.weeklyReviewDay}</span>
                    </p>
                  ) : null}
                </div>
                <div className={`field ${prefsFieldErrors.weeklyReviewTime ? 'has-error' : ''}`}>
                  <label htmlFor="notify-weekly-time" className="field-label">
                    <span>{t('settingsReminderTime')}</span>
                  </label>
                  <input
                    id="notify-weekly-time"
                    className="input"
                    type="time"
                    value={prefs.weeklyReviewTime}
                    aria-invalid={prefsFieldErrors.weeklyReviewTime ? 'true' : undefined}
                    onChange={(event) => {
                      setPrefs((prev) => ({ ...prev, weeklyReviewTime: event.target.value }))
                      setPrefsFieldErrors((prev) => ({ ...prev, weeklyReviewTime: null }))
                    }}
                  />
                  {prefsFieldErrors.weeklyReviewTime ? (
                    <p className="field-error" role="alert">
                      <i className="fa-solid fa-circle-exclamation" aria-hidden="true" />
                      <span>{prefsFieldErrors.weeklyReviewTime}</span>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            <p className="privacy-note notification-timezone-note">
              <i className="fa-solid fa-clock" aria-hidden="true" />
              <span>{t('settingsNotificationsTimezoneNote', { timezone })}</span>
            </p>

            <div className="settings-actions">
              <Button
                type="submit"
                variant="primary"
                icon="fa-check"
                loading={prefsSaving}
                loadingText={t('saving')}
              >
                {t('settingsSaveNotifications')}
              </Button>
            </div>
          </form>

          <div className="push-panel">
            <div className="push-panel-head">
              <div>
                <h3>{t('settingsPushTitle')}</h3>
                <p>{t('settingsPushSubtitle')}</p>
              </div>
            </div>

            {pushNotice ? (
              <Alert variant="success" onDismiss={() => setPushNotice(null)} dismissLabel={t('dismiss')}>
                {t(pushNotice.key)}
              </Alert>
            ) : null}
            {pushError ? (
              <Alert variant="error" title={t('errorSummary')} onDismiss={() => setPushError(null)} dismissLabel={t('dismiss')}>
                {pushErrorText(pushError, t)}
              </Alert>
            ) : null}

            <div className="push-status-row">
              <div className={`push-status push-status-${pushState}`}>
                <i className={`fa-solid ${pushStatusIcon}`} aria-hidden="true" />
                <span>{pushStatusText}</span>
              </div>
              {canTogglePush ? (
                pushState === 'enabled' ? (
                  <Button
                    variant="secondary"
                    className="btn-sm"
                    icon="fa-bell-slash"
                    loading={pushBusy}
                    loadingText={t('settingsPushDisabling')}
                    onClick={handleDisablePush}
                  >
                    {t('settingsPushDisable')}
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    className="btn-sm"
                    icon="fa-bell"
                    loading={pushBusy}
                    loadingText={t('settingsPushEnabling')}
                    onClick={handleEnablePush}
                  >
                    {t('settingsPushEnable')}
                  </Button>
                )
              ) : null}
            </div>

            <div className="push-subscriptions">
              <div className="push-subscriptions-head">
                <h4>{t('settingsPushSubscriptionsTitle')}</h4>
                <span className="chip">{subscriptions.length}</span>
              </div>
              {subscriptions.length === 0 ? (
                <p className="push-empty">{t('settingsPushNoSubscriptions')}</p>
              ) : (
                <div className="device-list">
                  {subscriptions.map((subscription) => {
                    const device = describeDevice(subscription.userAgent, t('settingsDeviceUnknown'))
                    const isThisBrowser = Boolean(localSubscribed && localServerId === subscription.id)
                    return (
                      <div className="device-row" key={subscription.id}>
                        <div className="device-icon" aria-hidden="true">
                          <i className={`fa-solid ${device.icon}`} />
                        </div>
                        <div className="device-body">
                          <div className="device-name">
                            <span>{device.label}</span>
                            {isThisBrowser ? (
                              <span className="chip chip-green">{t('settingsPushThisBrowser')}</span>
                            ) : null}
                          </div>
                          <div className="device-meta">
                            {subscription.createdAt ? (
                              <span>
                                {t('settingsPushRegistered', {
                                  time: formatDateTime(subscription.createdAt, lang),
                                })}
                              </span>
                            ) : null}
                            <span>
                              {subscription.lastUsedAt
                                ? t('settingsPushLastUsed', {
                                    time: formatDateTime(subscription.lastUsedAt, lang),
                                  })
                                : t('settingsPushNeverUsed')}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="secondary"
                          className="btn-sm"
                          icon="fa-trash-can"
                          loading={removingId === subscription.id}
                          loadingText={t('settingsPushRemoving')}
                          disabled={Boolean(removingId)}
                          onClick={() => handleRemoveSubscription(subscription)}
                        >
                          {t('settingsPushRemove')}
                        </Button>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </section>
  )
}
