import { Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './context/AuthContext'
import Home from './pages/Home'
import Store from './pages/Store'
import AppDetail from './pages/AppDetail'
import StoreSubmit from './pages/StoreSubmit'
import Login from './pages/Login'
import Register from './pages/Register'
import StudentDashboard from './pages/StudentDashboard'
import LecturerDashboard from './pages/LecturerDashboard'
import AdminPanel from './pages/AdminPanel'
import ExternalDashboard from './pages/ExternalDashboard'
import ProjectDetail from './pages/ProjectDetail'
import ProjectUpload from './pages/ProjectUpload'
import Search from './pages/Search'
import Subscribe from './pages/Subscribe'

function ProtectedRoute({ children, roles, internalOnly = false, redirectTo = '/login' }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="flex h-screen items-center justify-center">Loading...</div>
  if (!user) return <Navigate to={redirectTo} replace />
  if (internalOnly && user.is_external) return <Navigate to="/dashboard" replace />
  if (roles && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />
  return children
}

function DashboardRouter() {
  const { user } = useAuth()
  if (user?.role === 'admin')                           return <AdminPanel />
  if (['lecturer', 'coordinator'].includes(user?.role)) return <LecturerDashboard />
  if (user?.is_external)                                return <ExternalDashboard />
  return <StudentDashboard />
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/"            element={<Home />} />
        <Route path="/store"        element={<Store />} />
        <Route path="/store/submit" element={<ProtectedRoute roles={['coordinator', 'admin']} internalOnly><StoreSubmit /></ProtectedRoute>} />
        <Route path="/store/:slug"  element={<AppDetail />} />
        <Route path="/login"     element={<Login />} />
        <Route path="/register"  element={<Register />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardRouter /></ProtectedRoute>} />
        <Route path="/projects/:projectId" element={<ProjectDetail />} />
        <Route path="/upload"    element={<ProtectedRoute roles={['coordinator', 'admin']} internalOnly><ProjectUpload /></ProtectedRoute>} />
        <Route path="/search"    element={<Search />} />
        <Route path="/subscribe" element={<ProtectedRoute redirectTo="/register"><Subscribe /></ProtectedRoute>} />
        <Route path="*"          element={<Navigate to="/" replace />} />
      </Routes>
    </AuthProvider>
  )
}
