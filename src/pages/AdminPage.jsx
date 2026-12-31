import { useCallback, useEffect, useRef, useState } from 'react'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import ErrorState from '../components/ErrorState.jsx'
import LanguageToggle from '../components/LanguageToggle.jsx'
import ShimmerBar from '../components/ShimmerBar.jsx'
import { Skeleton, SkeletonRegion } from '../components/Skeleton.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { ApiError, adminApi } from '../lib/api.js'
import { describeApiError } from '../lib/errors.js'
import { formatDateTime } from '../lib/format.js'
import { useI18n } from '../lib/i18n.jsx'

const POLL_INTERVAL_MS = 10_000

function formatCount(value, lang) {
  const number = Number(value)
  const safe = Number.isFinite(number) ? number : 0
  try {
    return new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : 'en-GB').format(safe)
  } catch {
    return String(safe)
  }
}

function formatUtcMinute(iso, lang) {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  try {
    return new Intl.DateTimeFormat(lang === 'fr' ? 'fr-FR' : 'en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
      timeZone: 'UTC',
    }).format(date)
  } catch {
    return '—'
  }
}

function AdminSkeleton({ t }) {
  return (
    <SkeletonRegion label={t('adminLoading')}>
      <div className="admin-summary-grid">
        {[0, 1, 2].map((index) => (
          <div className="card admin-stat-card" key={index}>
            <Skeleton w={42} h={42} r={12} />
            <div className="skeleton-stack skeleton-grow">
              <Skeleton w="55%" h={11} r={99} />
              <Skeleton w="45%" h={28} r={8} />
              <Skeleton w="75%" h={11} r={99} />
            </div>
          </div>
        ))}
      </div>
      <div className="card admin-card">
        <div className="card-head">
          <div className="skeleton-stack">
            <Skeleton w={210} h={16} />
            <Skeleton w={160} h={11} r={99} />
          </div>
          <Skeleton w={70} h={24} r={99} />
        </div>
        <Skeleton w="100%" h={190} r={12} />
      </div>
      <div className="card admin-card">
        <div className="card-head">
          <div className="skeleton-stack">
            <Skeleton w={180} h={16} />
            <Skeleton w={220} h={11} r={99} />
          </div>
        </div>
        <div className="skeleton-stack">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} w="100%" h={38} r={10} />
          ))}
        </div>
      </div>
    </SkeletonRegion>
  )
}

function SummaryCard({ icon, tone = '', label, value, detail, lang }) {
  return (
    <div className="card admin-stat-card">
      <div className={`admin-stat-icon ${tone}`} aria-hidden="true">
        <i className={`fa-solid ${icon}`} />
      </div>
      <div className="admin-stat-copy">
        <span className="admin-stat-label">{label}</span>
        <strong className="admin-stat-value">{formatCount(value, lang)}</strong>
        <span className="admin-stat-detail">{detail}</span>
      </div>
    </div>
  )
}

export default function AdminPage() {
  const { t, lang } = useI18n()
  const { user, logout, refresh } = useAuth()
  const [data, setData] = useState(null)
  const [status, setStatus] = useState('loading')
  const [error, setError] = useState(null)
  const [lastUpdated, setLastUpdated] = useState(null)
  const [refreshing, setRefreshing] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState(null)
  const loadRef = useRef(null)

  useEffect(() => {
    let active = true
    let inFlight = false
    let controller = null

    const load = async (manual = false) => {
      if (inFlight) return
      inFlight = true
      controller = new AbortController()
      const current = controller
      if (manual) setRefreshing(true)
      try {
        const result = await adminApi.overview(current.signal)
        if (!active || current.signal.aborted) return
        setData(result)
        setStatus('ready')
        setError(null)
        setLastUpdated(new Date())
      } catch (err) {
        if (!active || err?.name === 'AbortError' || current.signal.aborted) return
        if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
          // Re-read the session so a logout/demotion moves the user to the
          // correct route through the guards instead of looping on 403.
          refresh().catch(() => {})
          return
        }
        setError(err)
        setStatus((previous) => (previous === 'ready' ? 'ready' : 'error'))
      } finally {
        if (active) {
          inFlight = false
          setRefreshing(false)
        }
      }
    }

    loadRef.current = (manual) => load(manual)
    load()

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') load()
    }, POLL_INTERVAL_MS)
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') load()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      active = false
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      controller?.abort()
      loadRef.current = null
    }
  }, [refresh])

  const handleLogout = useCallback(async () => {
    if (loggingOut) return
    setLogoutError(null)
    setLoggingOut(true)
    try {
      await logout()
    } catch (err) {
      setLogoutError(describeApiError(err, t).banner)
    } finally {
      setLoggingOut(false)
    }
  }, [loggingOut, logout, t])

  const series = Array.isArray(data?.requestsPerMinute) ? data.requestsPerMinute : []
  const networks = Array.isArray(data?.networks) ? data.networks : []
  const requestsLastMinute = Number(data?.requestsLastMinute) || 0

  const counts = series.map((point) => Math.max(0, Number(point.requests) || 0))
  const peak = counts.length > 0 ? Math.max(...counts) : 0
  const chartMax = Math.max(1, peak)
  const bars = series.map((point, index) => {
    const count = counts[index] ?? 0
    return {
      minute: point.minute,
      count,
      height: count > 0 ? Math.max(5, Math.round((count / chartMax) * 100)) : 2,
    }
  })

  const displayName = user?.name?.trim() || user?.email || ''
  const firstMinute = series[0]?.minute
  const middleMinute = series[Math.floor(series.length / 2)]?.minute
  const lastMinute = series[series.length - 1]?.minute

  return (
    <div className="admin-shell">
      <a className="skip-link" href="#admin-main">
        {t('skipToContent')}
      </a>

      <header className="admin-topbar">
        <div className="app-brand admin-brand">
          <span className="brand-mark" aria-hidden="true">
            <i className="fa-solid fa-chart-simple" />
          </span>
          <span className="brand-name">{t('brand')}</span>
          <span className="admin-chip">
            <i className="fa-solid fa-shield-halved" aria-hidden="true" />
            <span>{t('adminEyebrow')}</span>
          </span>
        </div>
        <div className="admin-topbar-actions">
          <span className="admin-signed-in desktop-only">
            {t('adminSignedInAs', { email: user?.email || displayName })}
          </span>
          <LanguageToggle />
          <Button
            variant="secondary"
            className="btn-sm"
            loading={loggingOut}
            loadingText={t('loggingOut')}
            icon="fa-arrow-right-from-bracket"
            onClick={handleLogout}
          >
            {t('logout')}
          </Button>
        </div>
      </header>

      <main className="admin-main" id="admin-main">
        <header className="admin-page-head">
          <div>
            <p className="eyebrow">
              <i className="fa-solid fa-shield-halved" aria-hidden="true" />
              <span>{t('adminEyebrow')}</span>
            </p>
            <h1>{t('adminTitle')}</h1>
            <p className="sub">{t('adminSubtitle')}</p>
          </div>
          <div className="admin-head-actions">
            <span className="admin-updated" aria-live="polite">
              <i className="fa-solid fa-clock" aria-hidden="true" />
              {lastUpdated
                ? t('adminLastUpdated', { time: formatDateTime(lastUpdated.toISOString(), lang) })
                : t('adminNeverUpdated')}
            </span>
            <Button
              variant="secondary"
              icon="fa-rotate-right"
              loading={refreshing}
              loadingText={t('adminRefreshing')}
              onClick={() => loadRef.current?.(true)}
              disabled={status === 'loading'}
            >
              {t('adminRefresh')}
            </Button>
          </div>
        </header>

        <ShimmerBar active={refreshing} />

        {logoutError ? (
          <Alert
            variant="error"
            title={t('errorSummary')}
            onDismiss={() => setLogoutError(null)}
            dismissLabel={t('dismiss')}
          >
            {logoutError}
          </Alert>
        ) : null}

        {status === 'loading' && !data ? (
          <AdminSkeleton t={t} />
        ) : status === 'error' && !data ? (
          <ErrorState
            title={t('adminLoadError')}
            message={error ? describeApiError(error, t).banner : t('errUnknown')}
            onRetry={() => loadRef.current?.(true)}
          />
        ) : data ? (
          <>
            {error ? (
              <Alert variant="error" title={t('errorSummary')}>
                {t('adminStaleError')}
              </Alert>
            ) : null}

            <section className="admin-summary-grid" aria-label={t('adminTitle')}>
              <SummaryCard
                icon="fa-user-plus"
                label={t('adminUsersTotal')}
                value={data.usersTotal}
                detail={t('adminUsersDetail')}
                lang={lang}
              />
              <SummaryCard
                icon="fa-bolt"
                tone="amber"
                label={t('adminRequestsPerMinute')}
                value={data.requestsLastMinute}
                detail={t('adminRequestsDetail')}
                lang={lang}
              />
              <SummaryCard
                icon="fa-diagram-project"
                tone="sky"
                label={t('adminActiveNetworks')}
                value={data.activeNetworks}
                detail={t('adminNetworksDetail')}
                lang={lang}
              />
            </section>

            <section className="card admin-card" aria-labelledby="admin-chart-title">
              <div className="card-head admin-card-head">
                <div>
                  <h2 id="admin-chart-title">{t('adminChartTitle')}</h2>
                  <p className="admin-card-hint">{t('adminChartHint')}</p>
                </div>
                <span className="chip chip-green">
                  {t('adminChartPeak', { peak: formatCount(peak, lang) })}
                </span>
              </div>

              <div className="admin-chart-wrap">
                <div className="admin-chart-y" aria-hidden="true">
                  <span>{peak > 0 ? formatCount(chartMax, lang) : '0'}</span>
                  <span>{peak > 0 ? formatCount(Math.round(chartMax / 2), lang) : '0'}</span>
                  <span>0</span>
                </div>
                <div className="admin-chart-column">
                  <div
                    className="admin-chart"
                    role="img"
                    aria-label={t('adminChartAria', { peak: formatCount(peak, lang) })}
                  >
                    {bars.map((bar, index) => (
                      <div
                        key={bar.minute || index}
                        className={`admin-bar${bar.count === 0 ? ' is-zero' : ''}`}
                        style={{ height: `${bar.height}%` }}
                        title={t('adminChartPoint', {
                          time: formatUtcMinute(bar.minute, lang),
                          count: formatCount(bar.count, lang),
                        })}
                      />
                    ))}
                  </div>
                  <div className="admin-chart-axis" aria-hidden="true">
                    <span>{formatUtcMinute(firstMinute, lang)}</span>
                    <span>{formatUtcMinute(middleMinute, lang)}</span>
                    <span>{formatUtcMinute(lastMinute, lang)}</span>
                  </div>
                </div>
              </div>

              <table className="sr-only">
                <caption>{t('adminChartTitle')}</caption>
                <thead>
                  <tr>
                    <th scope="col">{t('adminChartTime')}</th>
                    <th scope="col">{t('adminChartRequests')}</th>
                  </tr>
                </thead>
                <tbody>
                  {series.map((point, index) => (
                    <tr key={point.minute || index}>
                      <td>{formatUtcMinute(point.minute, lang)} UTC</td>
                      <td>{Number(point.requests) || 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <section className="card admin-card" aria-labelledby="admin-networks-title">
              <div className="card-head admin-card-head">
                <div>
                  <h2 id="admin-networks-title">{t('adminNetworksTitle')}</h2>
                  <p className="admin-card-hint">{t('adminNetworksHint')}</p>
                </div>
                <span className="chip chip-outline">
                  <i className="fa-solid fa-lock" aria-hidden="true" />
                  {t('adminActiveNetworks')}: {formatCount(data.activeNetworks, lang)}
                </span>
              </div>

              {networks.length === 0 ? (
                <div className="admin-empty">
                  <div className="admin-empty-icon" aria-hidden="true">
                    <i className="fa-solid fa-inbox" />
                  </div>
                  <h3>{t('adminNoNetworksTitle')}</h3>
                  <p>{t('adminNoNetworksBody')}</p>
                </div>
              ) : (
                <div className="admin-table-wrap">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th scope="col">#</th>
                        <th scope="col">{t('adminNetworkColumn')}</th>
                        <th scope="col" className="admin-num">
                          {t('adminRequestsColumn')}
                        </th>
                        <th scope="col" className="admin-num">
                          {t('adminShareColumn')}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {networks.map((entry, index) => {
                        const count = Number(entry.requests) || 0
                        const share = requestsLastMinute > 0
                          ? Math.min(100, (count / requestsLastMinute) * 100)
                          : 0
                        return (
                          <tr key={entry.network || index}>
                            <td className="admin-rank">{index + 1}</td>
                            <td>
                              <code className="admin-network">{entry.network}</code>
                            </td>
                            <td className="admin-num">
                              <strong>{formatCount(count, lang)}</strong>
                            </td>
                            <td className="admin-num">
                              <div className="admin-share">
                                <span>{formatCount(Number(share.toFixed(1)), lang)}%</span>
                                <span className="admin-share-track" aria-hidden="true">
                                  <span style={{ width: `${Math.max(2, share)}%` }} />
                                </span>
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="admin-privacy-note">
                <i className="fa-solid fa-shield-halved" aria-hidden="true" />
                <p>{t('adminNetworksPrivacy')}</p>
              </div>
            </section>

            <p className="admin-traffic-note">{t('adminTrafficNote')}</p>
          </>
        ) : null}
      </main>
    </div>
  )
}
