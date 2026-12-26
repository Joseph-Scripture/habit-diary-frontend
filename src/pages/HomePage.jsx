import { useState } from 'react'
import Alert from '../components/Alert.jsx'
import Button from '../components/Button.jsx'
import { useAuth } from '../context/AuthContext.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { describeApiError } from '../lib/errors.js'

export default function HomePage() {
  const { user, logout } = useAuth()
  const { t } = useI18n()
  const [loggingOut, setLoggingOut] = useState(false)
  const [banner, setBanner] = useState(null)

  const handleLogout = async () => {
    setBanner(null)
    setLoggingOut(true)
    try {
      await logout()
    } catch (err) {
      setBanner(describeApiError(err, t).banner)
    } finally {
      setLoggingOut(false)
    }
  }

  const displayName = user?.name?.trim() || user?.email || ''

  return (
    <div className="home-shell">
      <header className="home-header">
        <div className="auth-brand">
          <span className="brand-mark" aria-hidden="true">
            <i className="fa-solid fa-chart-simple" />
          </span>
          <span className="brand-name">{t('brand')}</span>
        </div>
        <Button
          variant="secondary"
          loading={loggingOut}
          loadingText={t('loggingOut')}
          icon="fa-arrow-right-from-bracket"
          onClick={handleLogout}
        >
          {t('logout')}
        </Button>
      </header>
      <main className="home-main">
        <div className="home-card">
          <div className="result-badge result-badge-success" aria-hidden="true">
            <i className="fa-solid fa-check" />
          </div>
          <h1>{t('homeWelcome', { name: displayName })}</h1>
          <p>{t('homeTitle')} — {t('homeBody')}</p>
          <dl className="home-user">
            <div>
              <dt>{t('emailLabel')}</dt>
              <dd>{user?.email}</dd>
            </div>
            <div>
              <dt>{t('nameLabel')}</dt>
              <dd>{user?.name || '—'}</dd>
            </div>
          </dl>
          {banner ? <Alert variant="error" title={t('errorSummary')}>{banner}</Alert> : null}
        </div>
      </main>
    </div>
  )
}
