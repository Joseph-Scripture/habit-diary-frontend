import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { ApiError, authApi } from '../lib/api.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [justLoggedOut, setJustLoggedOut] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    ;(async () => {
      try {
        const data = await authApi.me(controller.signal)
        if (active) setUser(data?.user ?? null)
      } catch (err) {
        if (err instanceof ApiError && err.status === 401) {
          if (active) setUser(null)
        } else if (err?.name !== 'AbortError') {
          if (active) setUser(null)
        }
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const login = useCallback(async (credentials) => {
    await authApi.login(credentials)
    const data = await authApi.me()
    setJustLoggedOut(false)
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
      setUser(data?.user ?? null)
      return data?.user ?? null
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) setUser(null)
      throw err
    }
  }, [])

  const value = useMemo(
    () => ({ user, loading, justLoggedOut, login, register, logout, refresh, setUser }),
    [user, loading, justLoggedOut, login, register, logout, refresh],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
