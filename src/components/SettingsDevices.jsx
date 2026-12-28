import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import { Skeleton } from './Skeleton.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, sessionsApi } from '../lib/api.js'
import { describeDevice } from '../lib/device.js'
import { describeApiError } from '../lib/errors.js'
import { formatDateTime } from '../lib/format.js'
import { useI18n } from '../lib/i18n.jsx'

export default function SettingsDevices({ onUnauthorized }) {
  const { t, lang } = useI18n()
  const { clearSession } = useAuth()
  const navigate = useNavigate()

  const [sessions, setSessions] = useState([])
  const [status, setStatus] = useState('loading')
  const [loadError, setLoadError] = useState(null)
  const [reload, setReload] = useState(0)
  const [busyId, setBusyId] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [notice, setNotice] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    // oxlint-disable-next-line react/set-state-in-effect -- request lifecycle for device list
    setStatus('loading')
    setLoadError(null)
    ;(async () => {
      try {
        const data = await sessionsApi.list(controller.signal)
        if (!active) return
        setSessions(Array.isArray(data?.sessions) ? data.sessions : [])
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

  const handleRevoke = useCallback(
    async (session) => {
      if (!session || busyId) return
      setBusyId(session.id)
      setActionError(null)
      setNotice(null)
      try {
        const result = await sessionsApi.revoke(session.id)
        if (result?.current) {
          clearSession('loggedOut')
          navigate('/login', { replace: true, state: { notice: 'loggedOut' } })
          return
        }
        setSessions((prev) => prev.filter((item) => item.id !== session.id))
        setNotice({ key: 'settingsDeviceRevoked' })
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          onUnauthorized?.()
          return
        }
        if (err instanceof ApiError && err.status === 404) {
          setSessions((prev) => prev.filter((item) => item.id !== session.id))
          setNotice({ key: 'settingsDeviceRevoked' })
          return
        }
        setActionError(err)
      } finally {
        setBusyId(null)
      }
    },
    [busyId, clearSession, navigate, onUnauthorized],
  )

  return (
    <section className="card settings-section" aria-labelledby="devices-heading">
      <div className="card-head">
        <div>
          <h2 id="devices-heading">{t('settingsDevicesTitle')}</h2>
          <p>{t('settingsDevicesSubtitle')}</p>
        </div>
        {status === 'ready' ? (
          <span className="chip">{t('settingsDevicesCount', { count: sessions.length })}</span>
        ) : null}
      </div>

      {notice ? (
        <Alert variant="success" onDismiss={() => setNotice(null)} dismissLabel={t('dismiss')}>
          {t(notice.key)}
        </Alert>
      ) : null}
      {actionError ? (
        <Alert
          variant="error"
          title={t('errorSummary')}
          onDismiss={() => setActionError(null)}
          dismissLabel={t('dismiss')}
        >
          {describeApiError(actionError, t).banner}
        </Alert>
      ) : null}

      {status === 'loading' ? (
        <div className="device-list" aria-hidden="true">
          {[0, 1].map((index) => (
            <div className="device-row" key={index}>
              <Skeleton w={38} h={38} r={11} />
              <div className="device-body">
                <Skeleton w="48%" h={13} />
                <Skeleton w="66%" h={11} r={99} />
              </div>
            </div>
          ))}
        </div>
      ) : status === 'error' ? (
        <Alert variant="error" title={t('errorLoadDevices')}>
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
      ) : sessions.length === 0 ? (
        <div className="empty-inline">
          <div className="empty-inline-icon" aria-hidden="true">
            <i className="fa-solid fa-shield-halved" />
          </div>
          <div className="empty-inline-title">{t('settingsDevicesEmptyTitle')}</div>
          <div className="empty-inline-body">{t('settingsDevicesEmptyBody')}</div>
        </div>
      ) : (
        <div className="device-list">
          {sessions.map((session) => {
            const device = describeDevice(session.userAgent, t('settingsDeviceUnknown'))
            const lastUsed = formatDateTime(session.lastUsedAt, lang)
            const signedIn = formatDateTime(session.createdAt, lang)
            const expires = formatDateTime(session.expiresAt, lang)
            return (
              <div className="device-row" key={session.id}>
                <div className="device-icon" aria-hidden="true">
                  <i className={`fa-solid ${device.icon}`} />
                </div>
                <div className="device-body">
                  <div className="device-name">
                    <span>{device.label}</span>
                    {session.current ? (
                      <span className="chip chip-green">{t('settingsDeviceCurrent')}</span>
                    ) : null}
                  </div>
                  <div className="device-meta">
                    {lastUsed ? (
                      <span>{t('settingsDeviceLastUsed', { time: lastUsed })}</span>
                    ) : null}
                    {signedIn ? <span>{t('settingsDeviceSignedIn', { time: signedIn })}</span> : null}
                    {expires ? <span>{t('settingsDeviceExpires', { time: expires })}</span> : null}
                  </div>
                </div>
                {session.current ? null : (
                  <Button
                    variant="secondary"
                    className="btn-sm"
                    icon="fa-right-from-bracket"
                    loading={busyId === session.id}
                    loadingText={t('settingsDeviceRevoking')}
                    disabled={Boolean(busyId)}
                    onClick={() => handleRevoke(session)}
                  >
                    {t('settingsDeviceRevoke')}
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      )}

      <p className="privacy-note">
        <i className="fa-solid fa-shield-halved" aria-hidden="true" />
        <span>{t('settingsSecurityNote')}</span>
      </p>
    </section>
  )
}
