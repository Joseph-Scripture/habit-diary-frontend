import { Suspense, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useI18n } from '../lib/i18n.jsx'
import { describeApiError } from '../lib/errors.js'
import { initialsFor } from '../lib/format.js'
import Alert from './Alert.jsx'
import Button from './Button.jsx'
import LanguageToggle from './LanguageToggle.jsx'
import { WorkspaceSkeleton } from './Skeleton.jsx'

const NAV_ITEMS = [
  { to: '/', key: 'navToday', icon: 'fa-calendar-day', end: true, mobile: true },
  { to: '/goals', key: 'navGoals', icon: 'fa-bullseye', mobile: true },
  { to: '/habits', key: 'navHabits', icon: 'fa-list-check', mobile: true },
  { to: '/journal', key: 'navJournal', icon: 'fa-book-open', mobile: true },
  { to: '/insights', key: 'navInsights', icon: 'fa-chart-column', mobile: true },
  { to: '/ai', key: 'navAi', icon: 'fa-wand-magic-sparkles', mobile: true },
  { to: '/settings', key: 'navSettings', icon: 'fa-gear', mobile: false },
]

export default function AppShell() {
  const { user, logout } = useAuth()
  const { t } = useI18n()
  const [loggingOut, setLoggingOut] = useState(false)
  const [logoutError, setLogoutError] = useState(null)

  const displayName = user?.name?.trim() || user?.email || ''
  const initials = initialsFor(user)
  const mobileNav = NAV_ITEMS.filter((item) => item.mobile)

  const handleLogout = async () => {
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
  }

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        {t('skipToContent')}
      </a>

      <aside className="sidebar" aria-label={t('navMain')}>
        <div className="app-brand">
          <span className="brand-mark" aria-hidden="true">
            <i className="fa-solid fa-chart-simple" />
          </span>
          <span className="brand-name">{t('brand')}</span>
        </div>

        <p className="nav-label">{t('navLabel')}</p>
        <nav className="nav" aria-label={t('navMain')}>
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
              <span>{t(item.key)}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user">
            <div className="avatar" aria-hidden="true">
              {initials}
            </div>
            <div className="user-meta">
              <div className="user-name">{displayName}</div>
              <div className="user-mail">{user?.email}</div>
            </div>
          </div>
          <Button
            variant="ghost"
            className="btn-sm sidebar-logout"
            loading={loggingOut}
            loadingText={t('loggingOut')}
            icon="fa-arrow-right-from-bracket"
            onClick={handleLogout}
          >
            {t('logout')}
          </Button>
          <nav className="sidebar-legal-links" aria-label={t('legalNavLabel')}>
            <Link to="/terms">{t('legalTermsLink')}</Link>
            <span aria-hidden="true">·</span>
            <Link to="/privacy">{t('legalPrivacyLink')}</Link>
          </nav>
        </div>
      </aside>

      <main className="app-main" id="main-content">
        <div className="mobile-shell-bar">
          <div className="app-brand">
            <span className="brand-mark" aria-hidden="true">
              <i className="fa-solid fa-chart-simple" />
            </span>
            <span className="brand-name">{t('brand')}</span>
          </div>
          <div className="mobile-shell-actions">
            <Link
              to="/settings"
              className="icon-btn"
              aria-label={t('navSettings')}
              title={t('navSettings')}
            >
              <i className="fa-solid fa-gear" aria-hidden="true" />
            </Link>
            <LanguageToggle />
            <button
              type="button"
              className="icon-btn"
              onClick={handleLogout}
              disabled={loggingOut}
              aria-label={loggingOut ? t('loggingOut') : t('logout')}
              title={loggingOut ? t('loggingOut') : t('logout')}
              aria-busy={loggingOut || undefined}
            >
              <i
                className={`fa-solid ${loggingOut ? 'fa-circle-notch fa-spin' : 'fa-arrow-right-from-bracket'}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </div>

        <Suspense fallback={<WorkspaceSkeleton />}>
          <Outlet />
        </Suspense>
      </main>

      <nav className="bottom-nav" aria-label={t('navMobile')}>
        {mobileNav.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => `bn-item ${isActive ? 'active' : ''}`}
          >
            <i className={`fa-solid ${item.icon}`} aria-hidden="true" />
            <span>{t(item.key)}</span>
          </NavLink>
        ))}
      </nav>

      {logoutError ? (
        <div className="shell-toast">
          <Alert
            variant="error"
            title={t('errorSummary')}
            onDismiss={() => setLogoutError(null)}
            dismissLabel={t('dismiss')}
          >
            {logoutError}
          </Alert>
        </div>
      ) : null}
    </div>
  )
}
