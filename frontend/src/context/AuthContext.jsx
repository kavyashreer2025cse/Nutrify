import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { api, decodeJwt, setUnauthorizedHandler } from '../services/api'
import { useToast } from './ToastContext'

const AuthContext = createContext(null)

const TOKEN_KEY = 'nutrify_token'
const PROFILE_CACHE_KEY = 'nutrify_profile_cache_v1'

function loadProfileCache() {
  try {
    const raw = localStorage.getItem(PROFILE_CACHE_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function saveProfileCache(email, profileData) {
  if (!email) return
  try {
    const cache = loadProfileCache()
    cache[email.toLowerCase()] = {
      ...(cache[email.toLowerCase()] || {}),
      ...profileData
    }
    localStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify(cache))
  } catch {
    // Ignore storage quota errors
  }
}

function buildUserFromToken(token, serverUser = null) {
  const decoded = decodeJwt(token)
  if (!decoded || !decoded.id || !decoded.role) return null
  if (decoded.exp && decoded.exp * 1000 < Date.now()) return null
  const email = serverUser?.email || decoded.email || ''
  const cache = loadProfileCache()
  const cached = email ? cache[email.toLowerCase()] : null
  return {
    id: serverUser?.id || String(serverUser?._id || decoded.id),
    email,
    role: serverUser?.role || decoded.role,
    name: serverUser?.name || cached?.name || (email ? email.split('@')[0] : 'Member'),
    age: serverUser?.age ?? cached?.age ?? null,
    height: serverUser?.height ?? cached?.height ?? null,
    weight: serverUser?.weight ?? cached?.weight ?? null
  }
}

export function AuthProvider({ children }) {
  const toast = useToast()
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || '')
  const [user, setUser] = useState(() => {
    const existing = localStorage.getItem(TOKEN_KEY)
    return existing ? buildUserFromToken(existing) : null
  })

  const logout = useCallback((silent = false) => {
    localStorage.removeItem(TOKEN_KEY)
    setToken('')
    setUser(null)
    if (!silent) {
      toast.info('You have been signed out.')
    }
  }, [toast])

  useEffect(() => {
    setUnauthorizedHandler((msg) => {
      if (!localStorage.getItem(TOKEN_KEY)) return
      localStorage.removeItem(TOKEN_KEY)
      setToken('')
      setUser(null)
      toast.error(msg === 'Invalid Token' ? 'Session expired. Please sign in again.' : 'Please sign in to continue.')
    })
    return () => setUnauthorizedHandler(null)
  }, [toast])

  // If token in storage is malformed or expired, clear it gracefully
  useEffect(() => {
    if (token && !user) {
      localStorage.removeItem(TOKEN_KEY)
      setToken('')
    }
  }, [token, user])

  const syncUserProfile = useCallback((profileObj) => {
    if (!profileObj || typeof profileObj !== 'object') return
    setUser((prev) => {
      if (!prev) return prev
      const next = {
        ...prev,
        id: profileObj.id || (profileObj._id ? String(profileObj._id) : prev.id),
        role: profileObj.role || prev.role,
        name: profileObj.name || prev.name,
        age: profileObj.age ?? prev.age,
        height: profileObj.height ?? prev.height,
        weight: profileObj.weight ?? prev.weight,
        email: profileObj.email || prev.email
      }
      if (next.email) {
        saveProfileCache(next.email, {
          name: next.name,
          age: next.age,
          height: next.height,
          weight: next.weight
        })
      }
      return next
    })
  }, [])

  // Hydrate and verify user profile from MongoDB whenever a token is active
  useEffect(() => {
    if (!token) return
    let cancelled = false
    api
      .getMe(token)
      .then((me) => {
        if (!cancelled && me) {
          syncUserProfile(me)
        }
      })
      .catch(() => {
        // 401 is handled by unauthorizedHandler; ignore transient network errors here
      })
    return () => {
      cancelled = true
    }
  }, [token, syncUserProfile])

  const login = useCallback(async ({ email, password }) => {
    const res = await api.login({ email: email.trim(), password })
    localStorage.setItem(TOKEN_KEY, res.token)
    const builtUser = buildUserFromToken(res.token, res.user || null)
    if (!builtUser) {
      localStorage.removeItem(TOKEN_KEY)
      throw new Error('Received an invalid authentication token from the server.')
    }
    if (builtUser.email) {
      saveProfileCache(builtUser.email, {
        name: builtUser.name,
        age: builtUser.age,
        height: builtUser.height,
        weight: builtUser.weight
      })
    }
    setToken(res.token)
    setUser(builtUser)
    return builtUser
  }, [])

  const register = useCallback(async (formData) => {
    const payload = {
      name: formData.name.trim(),
      age: Number(formData.age),
      email: formData.email.trim(),
      password: formData.password,
      height: Number(formData.height),
      weight: Number(formData.weight),
      role: formData.role || 'user'
    }
    const res = await api.register(payload)
    saveProfileCache(payload.email, {
      name: payload.name,
      age: payload.age,
      height: payload.height,
      weight: payload.weight
    })
    return res
  }, [])

  const updateProfile = useCallback(
    async (profileUpdates) => {
      if (!token) throw new Error('Please sign in first.')
      const updatedUser = await api.updateMe(profileUpdates, token)
      syncUserProfile(updatedUser)
      return updatedUser
    },
    [token, syncUserProfile]
  )

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === 'admin',
      isUser: user?.role === 'user',
      login,
      register,
      logout,
      syncUserProfile,
      updateProfile
    }),
    [token, user, login, register, logout, syncUserProfile, updateProfile]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
