import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import * as authService from '../services/authService'
import { supabase } from '../services/supabaseClient'
import { authenticatedRequest } from '../api.js'

const AuthContext = createContext(null)

function toAppUser(authUser, profile) {
  const email = authUser.email || ''
  const name =
    profile?.full_name || authUser.user_metadata?.full_name || email.split('@')[0] || 'User'
  return {
    id: authUser.id,
    email,
    name,
    fullName: name,
    phone: profile?.phone || authUser.user_metadata?.phone || '',
    role: profile?.role || null,
    createdAt: profile?.created_at || authUser.created_at,
  }
}

export function AuthProvider({ children }) {
  const [authUser, setAuthUser] = useState(null)
  const [sessionReady, setSessionReady] = useState(false)
  const [user, setUser] = useState(null)
  const [companyRole, setCompanyRole] = useState(null)
  const [companyName, setCompanyName] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const refreshProfile = useCallback(async () => {
    if (!authUser) return null
    const profile = await authService.getProfile(authUser.id)
    setUser(toAppUser(authUser, profile))
    return profile
  }, [authUser])

  useEffect(() => {
    let active = true
    authService.clearLegacyBackendSession()
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (active) {
        setAuthUser(session?.user || null)
        setSessionReady(true)
        if (!session?.user) setError('')
      }
    })

    authService
      .getCurrentSession()
      .then((session) => {
        if (active) {
          setAuthUser(session?.user || null)
          setSessionReady(true)
          if (!session?.user) setError('')
        }
      })
      .catch((sessionError) => {
        if (!active) return
        console.error('Unable to restore the Supabase Auth session.', sessionError)
        setError('Unable to restore your sign-in session. Please try signing in again.')
        setAuthUser(null)
        setSessionReady(true)
      })

    return () => {
      active = false
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    let active = true
    if (!sessionReady)
      return () => {
        active = false
      }
    if (!authUser) {
      setUser(null)
      setCompanyRole(null)
      setCompanyName(null)
      setLoading(false)
      return () => {
        active = false
      }
    }

    setLoading(true)
    setError('')
    // Phase 2: resolve pre-registered board member / non-teaching staff
    // portals before loading the profile, so the role is always fresh.
    const resolveAndLoad = async () => {
      await authService.resolvePortalAccess().catch(() => null)
      if (!active) return
      try {
        await refreshProfile()
      } catch (profileError) {
        if (!active) return
        console.error('Unable to load the Supabase user profile.', profileError)
        setError('Your account is signed in, but its profile could not be loaded.')
        setUser(toAppUser(authUser, null))
      }
    }
    resolveAndLoad().finally(() => {
      if (active) setLoading(false)
    })

    return () => {
      active = false
    }
  }, [authUser, refreshProfile, sessionReady])

  useEffect(() => {
    if (!authUser) return undefined
    const refresh = () => {
      refreshProfile().catch((profileError) => {
        console.error('Unable to refresh the Supabase user profile.', profileError)
      })
    }
    const interval = window.setInterval(refresh, 60000)
    window.addEventListener('focus', refresh)
    return () => {
      window.clearInterval(interval)
      window.removeEventListener('focus', refresh)
    }
  }, [authUser, refreshProfile])

  const signup = useCallback(async (details) => {
    const result = await authService.signup(details)
    if (result.session) {
      setCompanyRole(null)
      setCompanyName(null)
      setAuthUser(result.user)
    }
    return {
      user: result.user,
      needsEmailConfirmation: result.needsEmailConfirmation,
    }
  }, [])

  const login = useCallback(async (credentials) => {
    const signedInUser = await authService.login(credentials)
    setCompanyRole(null)
    setCompanyName(null)
    setAuthUser(signedInUser)
    return signedInUser
  }, [])

  const loginWithPasskey = useCallback(async (remember) => {
    const signedInUser = await authService.loginWithPasskey(remember)
    setCompanyRole(null)
    setCompanyName(null)
    setAuthUser(signedInUser)
    return signedInUser
  }, [])

  const logout = useCallback(async () => {
    try {
      await authService.logout()
    } finally {
      setAuthUser(null)
      setUser(null)
      setCompanyRole(null)
      setCompanyName(null)
    }
  }, [])

  const loadCompanyAccess = useCallback(async () => {
    const response = await authenticatedRequest('/api/company/team/access')
    const role = response?.data?.role || null
    setCompanyRole(role)
    setCompanyName(role ? response?.data?.name || null : null)
    return role
  }, [])

  const value = {
    user: user
      ? {
          ...user,
          companyRole,
          companyName,
          name: companyName || user.name,
          fullName: companyName || user.fullName,
        }
      : user,
    isAuthenticated: !!authUser,
    loading,
    error,
    signup,
    login,
    loginWithPasskey,
    logout,
    loadCompanyAccess,
    refreshProfile,
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
