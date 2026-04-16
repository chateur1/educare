import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authService } from '@/services/auth.service'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    try {
      const stored = localStorage.getItem('educare_user')
      if (stored) setUser(JSON.parse(stored))
    } catch {
      localStorage.removeItem('educare_user')
    } finally {
      setLoading(false)
    }
  }, [])

  const login = useCallback(async (credentials) => {
    const data = await authService.login(credentials)
    setUser(data.user)
    localStorage.setItem('educare_user',  JSON.stringify(data.user))
    localStorage.setItem('educare_token', data.token)
    return data.user
  }, [])

  const logout = useCallback(() => {
    setUser(null)
    localStorage.removeItem('educare_user')
    localStorage.removeItem('educare_token')
  }, [])

  const updateUser = useCallback((patch) => {
    setUser(prev => {
      const next = { ...prev, ...patch }
      localStorage.setItem('educare_user', JSON.stringify(next))
      return next
    })
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}

export const useIsChild   = () => useAuth().user?.role === 'child'
export const useIsTeacher = () => useAuth().user?.role === 'teacher'
export const useIsDoctor  = () => useAuth().user?.role === 'doctor'
export const useIsParent  = () => useAuth().user?.role === 'parent'
