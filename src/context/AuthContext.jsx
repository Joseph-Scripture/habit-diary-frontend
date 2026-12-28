import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, authApi } from '../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [bootstrapError, setBootstrapError] = useState(null)
  const [sessionNotice, setSessionNotice] = useState(null)
  const checkRunRef = useRef(0)
  const meRequestRef = useRef(null)

  const fetchMe = useCallback(() => {
    if (!meRequestRef.current) {
      meRequestRef.current = authApi.me().finally(() => {
        meRequestRef.current = null
      })
    }
    return meRequestRef.current
  }, [])

  const checkSession = useCallback(async () => {
    const run = checkRunRef.current + 1
    checkRunRef.current = run
    setLoading(true)
    setBootstrapError(null)
    try {
      // React StrictMode re-runs mount effects in development; share the in-flight
      // session check instead of hitting /v1/auth/me twice.
      const data = await fetchMe()
      if (run !== checkRunRef.current) return null
      setUser(data?.user ?? null)
      return data?.user ?? null
    } catch (err) {
      if (run !== checkRunRef.current) return null
      if (err?.name === 'AbortError') return null
      if (err instanceof ApiError && err.status === 401) {
        setUser(null)
        return null
      }
      // Network or rate-limit failures should not silently sign the user out.
      setBootstrapError(err)
      return null
    } finally {
      if (run === checkRunRef.current) setLoading(false)
    }
  }, [fetchMe])

  useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- bootstrap session check owns its loading state
    checkSession()
    return () => {
      checkRunRef.current += 1
    }
  }, [checkSession])

  const login = useCallback(async (credentials) => {
    await authApi.login(credentials)
    const data = await authApi.me()
    setSessionNotice(null)
    setBootstrapError(null)
    setUser(data?.user ?? null)
    return data?.user ?? null
  }, [])

  const register = useCallback(async (payload) => {
    return authApi.register(payload)
  }, [])

  const clearSession = useCallback((notice = 'loggedOut') => {
    setSessionNotice(notice)
    setUser(null)
  }, [])

  const logout = useCallback(async () => {
    await authApi.logout()
    clearSession('loggedOut')
  }, [clearSession])

  const refresh = useCallback(async () => {
    try {
      const data = await authApi.me()
      setBootstrapError(null)
      setUser(data?.user ?? null)
      return data?.user ?? null
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setUser(null)
      throw err
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      loading,
      sessionNotice,
      clearSession,
      bootstrapError,
      retryBootstrap: checkSession,
      login,
      register,
      logout,
      refresh,
      setUser,
    }),
    [user, loading, sessionNotice, bootstrapError, checkSession, login, register, clearSession, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// oxlint-disable-next-line react/only-export-components -- hook lives beside its provider
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
