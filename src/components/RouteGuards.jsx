import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useI18n } from '../lib/i18n.jsx'

export function FullPageLoader() {
  const { t } = useI18n()
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <div className="page-loader-card">
        <span className="brand-mark" aria-hidden="true">
          <i className="fa-solid fa-chart-simple" />
        </span>
        <i className="fa-solid fa-circle-notch fa-spin loader-spin" aria-hidden="true" />
        <span>{t('loading')}</span>
      </div>
    </div>
  )
}

export function ProtectedRoute({ children }) {
  const { user, loading, justLoggedOut } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageLoader />
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location, notice: justLoggedOut ? 'loggedOut' : undefined }}
      />
    )
  }
  return children
}

export function GuestRoute({ children }) {
  const { user, loading } = useAuth()
  const location = useLocation()
  if (loading) return <FullPageLoader />
  if (user) {
    const target = location.state?.from?.pathname || '/'
    return <Navigate to={target} replace />
  }
  return children
}
