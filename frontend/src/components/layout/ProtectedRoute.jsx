import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/context/AuthContext'

export default function ProtectedRoute({ children, roles = [] }) {
  const { user, loading } = useAuth()
  const location          = useLocation()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🦉</div>
          <p className="text-blue-600 font-semibold">Chargement…</p>
        </div>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  // roles=[] means any authenticated user is allowed
  if (roles.length > 0 && !roles.includes(user.role)) {
    const ROLE_HOME = { child:'/child', teacher:'/teacher', parent:'/parent', doctor:'/doctor' }
    return <Navigate to={ROLE_HOME[user.role] ?? '/'} replace />
  }

  return children
}
