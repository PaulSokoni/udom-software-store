import { Link, useLocation } from 'react-router-dom'
import { BookOpen, LogIn, UserPlus, LayoutDashboard, Search, Store } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Header() {
  const { user } = useAuth()
  const location = useLocation()

  const navLink = 'text-sm font-medium transition'
  const active  = (path) => location.pathname === path
    ? `${navLink} text-indigo-600 font-semibold`
    : `${navLink} text-slate-600 hover:text-indigo-600`

  return (
    <header className="bg-white border-b border-slate-200 shadow-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-600 p-2">
              <BookOpen className="text-white" size={20} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-600">UDOM e-Store</p>
              <p className="text-xs text-slate-500">Project Repository</p>
            </div>
          </Link>

          {/* Nav links */}
          <nav className="hidden md:flex items-center gap-6">
            <Link to="/"       className={active('/')}>Home</Link>
            <Link to="/store"  className={active('/store')}>Store</Link>
            <Link to="/search" className={active('/search')}>Search</Link>
            {user && (
              <Link to="/dashboard" className={active('/dashboard')}>Dashboard</Link>
            )}
          </nav>

          {/* Auth buttons */}
          <div className="flex items-center gap-2">
            {user ? (
              <Link
                to="/dashboard"
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
              >
                <LayoutDashboard size={14} /> Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:border-indigo-300 hover:text-indigo-700 transition"
                >
                  <LogIn size={14} /> Sign In
                </Link>
                <Link
                  to="/register"
                  className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
                >
                  <UserPlus size={14} /> Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}