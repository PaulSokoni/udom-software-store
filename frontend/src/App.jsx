import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Register from './pages/Register'
import StudentDashboard from './pages/StudentDashboard'
import LecturerDashboard from './pages/LecturerDashboard'
import AdminPanel from './pages/AdminPanel'
import ProjectDetail from './pages/ProjectDetail'
import ProjectUpload from './pages/ProjectUpload'
import Search from './pages/Search'

function ProtectedRoute({ children, roles }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>
  if (!user) return <Navigate to="/login" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return children
}

function DashboardRouter() {
  const { user } = useAuth()
  if (user?.role === 'admin')               return <AdminPanel />
  if (['lecturer', 'coordinator'].includes(user?.role)) return <LecturerDashboard />
  return <StudentDashboard />
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login"    element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardRouter /></ProtectedRoute>} />
        <Route path="/projects/:projectId" element={<ProtectedRoute><ProjectDetail /></ProtectedRoute>} />
        <Route path="/upload"  element={<ProtectedRoute roles={['student', 'admin']}><ProjectUpload /></ProtectedRoute>} />
        <Route path="/search"  element={<ProtectedRoute><Search /></ProtectedRoute>} />
        <Route path="*"        element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AuthProvider>
  )
}
