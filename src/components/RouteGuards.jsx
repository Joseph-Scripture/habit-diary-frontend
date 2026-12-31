import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { describeApiError } from '../lib/errors.js'
import { useI18n } from '../lib/i18n.jsx'
import { isAdmin, resolvePostLoginPath } from '../lib/role-routing.js'
import Alert from './Alert.jsx'
import AuthLayout from './AuthLayout.jsx'
import Button from './Button.jsx'
import { AppBootSkeleton, AuthBootSkeleton } from './Skeleton.jsx'

function SessionErrorScreen({ error, onRetry }) {
  const { t } = useI18n()
  const [retrying, setRetrying] = useState(false)
  const message = describeApiError(error, t).banner

  const handleRetry = async () => {
    if (retrying) return
    setRetrying(true)
    try {
      await onRetry()
    } finally {
      setRetrying(false)
    }
  }

  return (
    <AuthLayout busy={retrying}>
      <div className="auth-result">
        <div className="auth-head-icon auth-head-icon-error" aria-hidden="true">
          <i className="fa-solid fa-cloud-bolt" />
        </div>
        <div className="auth-head">
          <h1>{t('sessionCheckTitle')}</h1>
          <p>{t('sessionCheckBody')}</p>
        </div>
        <Alert variant="error" title={t('errorSummary')}>
          {message}
        </Alert>
        <Button
          variant="primary"
          className="btn-block"
          loading={retrying}
          loadingText={t('retrying')}
          icon="fa-rotate-right"
          onClick={handleRetry}
        >
          {t('retry')}
        </Button>
      </div>
    </AuthLayout>
  )
}

export function ProtectedRoute({ children }) {
  const { user, loading, sessionNotice, bootstrapError, retryBootstrap } = useAuth()
  const location = useLocation()
  if (loading) return <AppBootSkeleton />
  if (!user && bootstrapError) {
    return <SessionErrorScreen error={bootstrapError} onRetry={retryBootstrap} />
  }
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location, notice: sessionNotice || undefined }}
      />
    )
  }
  if (isAdmin(user)) return <Navigate to="/admin" replace />
  return children
}

export function AdminRoute({ children }) {
  const { user, loading, sessionNotice, bootstrapError, retryBootstrap } = useAuth()
  const location = useLocation()
  if (loading) return <AppBootSkeleton />
  if (!user && bootstrapError) {
    return <SessionErrorScreen error={bootstrapError} onRetry={retryBootstrap} />
  }
  if (!user) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location, notice: sessionNotice || undefined }}
      />
    )
  }
  if (!isAdmin(user)) return <Navigate to="/" replace />
  return children
}

export function GuestRoute({ children }) {
  const { user, loading, bootstrapError, retryBootstrap } = useAuth()
  const location = useLocation()
  if (loading) return <AuthBootSkeleton />
  if (!user && bootstrapError) {
    return <SessionErrorScreen error={bootstrapError} onRetry={retryBootstrap} />
  }
  if (user) {
    const target = resolvePostLoginPath(user, location.state?.from?.pathname)
    return <Navigate to={target} replace />
  }
  return children
}
