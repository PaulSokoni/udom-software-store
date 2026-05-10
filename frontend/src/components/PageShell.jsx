import { Link, useNavigate, useLocation } from 'react-router-dom'
import { LogOut, Search, UploadCloud, Home, CreditCard, Globe, LayoutDashboard, Store } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import Header from './Header'
import Footer from './Footer'

const ROLE_STYLES = {
  student:     { pill: 'bg-emerald-100 text-emerald-700', avatar: 'from-emerald-500 to-teal-500' },
  lecturer:    { pill: 'bg-sky-100 text-sky-700',         avatar: 'from-sky-500 to-blue-600' },
  coordinator: { pill: 'bg-violet-100 text-violet-700',   avatar: 'from-violet-500 to-purple-600' },
  admin:       { pill: 'bg-rose-100 text-rose-700',       avatar: 'from-rose-500 to-pink-600' },
}

export default function PageShell({ title, subtitle, actions, children }) {
  const { user, logout } = useAuth()
  const navigate  = useNavigate()
  const location  = useLocation()

  const handleLogout = () => { logout(); navigate('/login') }

  const role      = user?.role ?? 'student'
  const styles    = ROLE_STYLES[role] ?? ROLE_STYLES.student
  const initials  = user?.full_name?.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() ?? 'U'
  const isExternal = user?.is_external
  const canUpload  = !isExternal && role === 'student'

  // Build nav links based on user type
  const navLinks = [
    { to: '/',          icon: <Home size={15} />,            label: 'Home' },
    { to: '/store',     icon: <Store size={15} />,           label: 'Store' },
    { to: '/dashboard', icon: <LayoutDashboard size={15} />, label: 'Dashboard' },
    { to: '/search',    icon: <Search size={15} />,          label: 'Search projects' },
    ...(canUpload
      ? [{ to: '/upload', icon: <UploadCloud size={15} />, label: 'Upload project' }]
      : []),
    ...(isExternal
      ? [{ to: '/subscribe', icon: <CreditCard size={15} />, label: 'Subscription' }]
      : []),
  ]

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">

      <Header />

      <div className="border-b border-slate-200 bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5">

          {/* Title + user row */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.26em] text-indigo-500">UDOM e-Store</p>
              {title && <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">{title}</h1>}
              {subtitle && <p className="mt-1 max-w-2xl text-sm leading-6 text-slate-500">{subtitle}</p>}
            </div>

            {/* User card + sign-out */}
            <div className="flex shrink-0 items-center gap-3">
              {isExternal && (
                <span className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-700">
                  <Globe size={12} /> External
                </span>
              )}
              <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5">
                <span className={`inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br ${styles.avatar} text-xs font-bold text-white`}>
                  {initials}
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900 leading-tight">{user?.full_name}</p>
                  <span className={`mt-0.5 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${styles.pill}`}>
                    {role}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900"
                title="Sign out"
              >
                <LogOut size={15} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          </div>

          {/* Navigation */}
          <nav className="mt-5 flex flex-wrap gap-2">
            {navLinks.map(link => {
              const active = location.pathname === link.to
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-300/40'
                      : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700'
                  }`}
                >
                  {link.icon}
                  {link.label}
                </Link>
              )
            })}

            {actions?.map(action => (
              action.onClick ? (
                <button
                  key={action.label}
                  type="button"
                  onClick={action.onClick}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
                >
                  {action.icon}
                  {action.label}
                </button>
              ) : (
                <Link
                  key={action.label}
                  to={action.to}
                  className="inline-flex items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
                >
                  {action.icon}
                  {action.label}
                </Link>
              )
            ))}
          </nav>
        </div>
      </div>

      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {children}
      </main>

      <Footer />
    </div>
  )
}
