import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ApiError, authApi } from '../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [bootstrapError, setBootstrapError] = useState(null)
  const [justLoggedOut, setJustLoggedOut] = useState(false)
  const checkRunRef = useRef(0)

  const checkSession = useCallback(async () => {
    const run = checkRunRef.current + 1
    checkRunRef.current = run
    setLoading(true)
    setBootstrapError(null)
    try {
      const data = await authApi.me()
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
  }, [])

  useEffect(() => {
    checkSession()
    return () => {
      checkRunRef.current += 1
    }
  }, [checkSession])

  const login = useCallback(async (credentials) => {
    await authApi.login(credentials)
    const data = await authApi.me()
    setJustLoggedOut(false)
    setBootstrapError(null)
    setUser(data?.user ?? null)
    return data?.user ?? null
  }, [])

  const register = useCallback(async (payload) => {
    return authApi.register(payload)
  }, [])

  const logout = useCallback(async () => {
    await authApi.logout()
    setJustLoggedOut(true)
    setUser(null)
  }, [])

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
      justLoggedOut,
      bootstrapError,
      retryBootstrap: checkSession,
      login,
      register,
      logout,
      refresh,
      setUser,
    }),
    [user, loading, justLoggedOut, bootstrapError, checkSession, login, register, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
