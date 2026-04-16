import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth }       from '@/context/AuthContext'
import ProtectedRoute    from '@/components/layout/ProtectedRoute'
import Landing           from '@/pages/Landing'
import Login             from '@/pages/Login'
import Screening         from '@/pages/Screening'
import Results           from '@/pages/Results'
import TeacherDashboard  from '@/pages/TeacherDashboard'
import ParentDashboard   from '@/pages/ParentDashboard'
import DoctorDashboard   from '@/pages/DoctorDashboard'
import ChildHome         from '@/pages/ChildHome'
import Intervention      from '@/pages/Intervention'
import Settings          from '@/pages/Settings'
import NotFound          from '@/pages/NotFound'
import Register          from '@/pages/Register'

const ROLE_HOME = { child:'/child', teacher:'/teacher', parent:'/parent', doctor:'/doctor' }

// Redirect to role home if logged in, otherwise show landing
function SmartHome() {
  const { user, loading } = useAuth()
  if (loading) return null
  if (user) {
    return <Navigate to={ROLE_HOME[user.role] ?? '/home'} replace />
  }
  return <Landing />
}

function RoleRedirect() {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <Navigate to={ROLE_HOME[user.role] ?? '/'} replace />
}

export default function AppRouter() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/"      element={<SmartHome />} />
      <Route path="/login" element={<Login />}   />
      <Route path="/home"     element={<RoleRedirect />} />
      <Route path="/register" element={<Register />} />

      {/* Child */}
      <Route path="/child" element={
        <ProtectedRoute roles={['child']}><ChildHome /></ProtectedRoute>
      }/>
      <Route path="/screening" element={
        <ProtectedRoute roles={['child']}><Screening /></ProtectedRoute>
      }/>

      {/* Results — multiple roles */}
      <Route path="/results" element={
        <ProtectedRoute roles={['child','teacher','doctor','parent']}><Results /></ProtectedRoute>
      }/>

      {/* Teacher */}
      <Route path="/teacher" element={
        <ProtectedRoute roles={['teacher']}><TeacherDashboard /></ProtectedRoute>
      }/>

      {/* Parent */}
      <Route path="/parent" element={
        <ProtectedRoute roles={['parent']}><ParentDashboard /></ProtectedRoute>
      }/>

      {/* Doctor */}
      <Route path="/doctor" element={
        <ProtectedRoute roles={['doctor']}><DoctorDashboard /></ProtectedRoute>
      }/>

      {/* Intervention — child + teacher */}
      <Route path="/intervention" element={
        <ProtectedRoute roles={['child','teacher','parent']}><Intervention /></ProtectedRoute>
      }/>

      {/* Settings — all authenticated */}
      <Route path="/settings" element={
        <ProtectedRoute><Settings /></ProtectedRoute>
      }/>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
