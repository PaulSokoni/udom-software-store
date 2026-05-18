import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Search, Download, Star, ArrowRight, ChevronRight, Zap,
  Monitor, Globe, Smartphone, AppWindow, Code2, Wrench,
  Gamepad2, ShieldCheck, Package, TrendingUp, Users, Grid3x3,
  Filter, X, LogIn, UserPlus, BookOpen, Eye, FolderOpen,
} from 'lucide-react'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import Header from '../components/Header'
import Footer from '../components/Footer'
import PageShell from '../components/PageShell'
import AuthGateModal from '../components/AuthGateModal'

// ── Category icon map ─────────────────────────────────────────────────────────
const CAT_ICONS = {
  Monitor: <Monitor size={20} />,   Globe: <Globe size={20} />,
  Smartphone: <Smartphone size={20} />, AppWindow: <AppWindow size={20} />,
  Code2: <Code2 size={20} />,       Wrench: <Wrench size={20} />,
  Gamepad2: <Gamepad2 size={20} />, ShieldCheck: <ShieldCheck size={20} />,
  Package: <Package size={20} />,
}

const CAT_COLORS = {
  slate:   { bg: 'bg-slate-100',   text: 'text-slate-700',   active: 'bg-slate-700 text-white' },
  sky:     { bg: 'bg-sky-100',     text: 'text-sky-700',     active: 'bg-sky-600 text-white' },
  emerald: { bg: 'bg-emerald-100', text: 'text-emerald-700', active: 'bg-emerald-600 text-white' },
  violet:  { bg: 'bg-violet-100',  text: 'text-violet-700',  active: 'bg-violet-600 text-white' },
  amber:   { bg: 'bg-amber-100',   text: 'text-amber-700',   active: 'bg-amber-500 text-white' },
  orange:  { bg: 'bg-orange-100',  text: 'text-orange-700',  active: 'bg-orange-500 text-white' },
  rose:    { bg: 'bg-rose-100',    text: 'text-rose-700',    active: 'bg-rose-600 text-white' },
  red:     { bg: 'bg-red-100',     text: 'text-red-700',     active: 'bg-red-600 text-white' },
  indigo:  { bg: 'bg-indigo-100',  text: 'text-indigo-700',  active: 'bg-indigo-600 text-white' },
}

const PLATFORM_LABELS = {
  windows: 'Windows', macos: 'macOS', linux: 'Linux',
  android: 'Android', ios: 'iOS', web: 'Web', cross_platform: 'Cross-platform', other: 'Other',
}

const PLATFORM_COLORS = {
  windows: 'bg-sky-100 text-sky-700', macos: 'bg-slate-100 text-slate-700',
  linux: 'bg-orange-100 text-orange-700', android: 'bg-emerald-100 text-emerald-700',
  ios: 'bg-blue-100 text-blue-700', web: 'bg-violet-100 text-violet-700',
  cross_platform: 'bg-indigo-100 text-indigo-700', other: 'bg-slate-100 text-slate-600',
}

function StarRating({ value, size = 12 }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} size={size}
          className={i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'} />
      ))}
    </span>
  )
}

function AppCard({ app, big = false }) {
  const col   = CAT_COLORS[app.category_color] ?? CAT_COLORS.indigo
  const platCls = PLATFORM_COLORS[app.platform] ?? 'bg-slate-100 text-slate-600'
  return (
    <Link
      to={`/store/${app.slug}`}
      className={`group flex flex-col rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-100/40 ${big ? 'p-5' : 'p-4'}`}
    >
      {/* App icon */}
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${col.bg} ${col.text} shadow-sm`}>
          {app.icon_url
            ? <img src={app.icon_url} alt={app.name} className="h-10 w-10 rounded-xl object-cover" />
            : <Package size={24} />}
        </div>
        <span className={`mt-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${platCls}`}>
          {PLATFORM_LABELS[app.platform] ?? app.platform}
        </span>
      </div>

      <h3 className={`font-bold text-slate-900 transition-colors group-hover:text-indigo-700 ${big ? 'text-sm line-clamp-2' : 'text-sm line-clamp-1'}`}>
        {app.name}
      </h3>
      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{app.short_description}</p>

      <div className="mt-auto pt-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          <StarRating value={app.rating_avg} />
          <span className="text-[10px] text-slate-400 ml-1">{app.rating_avg > 0 ? app.rating_avg.toFixed(1) : 'New'}</span>
        </div>
        <span className="flex items-center gap-1 text-[10px] text-slate-400">
          <Download size={10} /> {app.download_count}
        </span>
      </div>

      {app.category_name && (
        <span className={`mt-2 inline-flex self-start rounded-full px-2 py-0.5 text-[10px] font-medium ${col.bg} ${col.text}`}>
          {app.category_name}
        </span>
      )}
    </Link>
  )
}

function StatPill({ icon, value, label }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">{icon}</div>
      <div>
        <p className="text-2xl font-extrabold leading-tight">{Number(value).toLocaleString()}+</p>
        <p className="text-xs font-medium text-white/70">{label}</p>
      </div>
    </div>
  )
}

// ── Public store layout (not logged in) ───────────────────────────────────────
function PublicStoreLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />
      {children}
      <Footer />
    </div>
  )
}

// ── Authenticated store layout ────────────────────────────────────────────────
function AuthStoreLayout({ children }) {
  return (
    <PageShell title="Software Store" subtitle="Download apps, systems, and tools. Subscription required for external users.">
      {children}
    </PageShell>
  )
}

// ── Academic Project card for the store ───────────────────────────────────────
function ProjectCard({ project, onGuardedClick }) {
  return (
    <div
      onClick={onGuardedClick}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-100/40 cursor-pointer"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-sm">
          <BookOpen size={22} />
        </div>
        <span className="mt-1 inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-600">
          Project
        </span>
      </div>

      <h3 className="text-sm font-bold text-slate-900 line-clamp-2 transition-colors group-hover:text-indigo-700">
        {project.title}
      </h3>
      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{project.abstract}</p>

      <div className="mt-auto pt-3 space-y-1.5">
        {project.department && (
          <p className="text-[11px] text-slate-400">{project.department} · {project.academic_year}</p>
        )}
        <div className="flex items-center justify-between">
          <div className="flex gap-3 text-[10px] text-slate-400">
            <span className="flex items-center gap-1"><Download size={10} /> {project.download_count}</span>
            <span className="flex items-center gap-1"><Eye size={10} /> {project.view_count}</span>
          </div>
          <span className="flex items-center gap-1 text-[10px] font-semibold text-indigo-600 opacity-0 transition group-hover:opacity-100">
            View <ChevronRight size={11} />
          </span>
        </div>
      </div>
    </div>
  )
}

// ── Main Store page ───────────────────────────────────────────────────────────
export default function Store() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [search,         setSearch]         = useState('')
  const [activeCategory, setActiveCategory] = useState('')
  const [activePlatform, setActivePlatform] = useState('')
  const [gateOpen,       setGateOpen]       = useState(false)

  const guardedNavigate = (path) => navigate(path)

  const { data: stats }      = useQuery({ queryKey: ['storeStats'],      queryFn: () => api.get('store/stats/').then(r => r.data) })
  const { data: categories } = useQuery({ queryKey: ['storeCategories'], queryFn: () => api.get('store/categories/').then(r => r.data) })
  const { data: featured }   = useQuery({ queryKey: ['storeFeatured'],   queryFn: () => api.get('store/?is_featured=true&ordering=-download_count').then(r => r.data) })
  const { data: newest }     = useQuery({ queryKey: ['storeNewest'],     queryFn: () => api.get('store/?ordering=-created_at').then(r => r.data) })
  const { data: projects }   = useQuery({ queryKey: ['storeProjects'],   queryFn: () => api.get('projects/?status=approved&ordering=-download_count').then(r => r.data) })

  const { data: searchResults, isLoading: searching } = useQuery({
    queryKey: ['storeSearch', search, activeCategory, activePlatform],
    queryFn: () => {
      const p = new URLSearchParams()
      if (search)         p.set('search', search)
      if (activeCategory) p.set('category', activeCategory)
      if (activePlatform) p.set('platform', activePlatform)
      return api.get(`store/?${p.toString()}`).then(r => r.data)
    },
    enabled: !!(search || activeCategory || activePlatform),
  })

  const featuredList  = featured?.results?.slice(0, 4)  ?? []
  const newestList    = newest?.results?.slice(0, 8)    ?? []
  const projectsList  = projects?.results?.slice(0, 8)  ?? []
  const filtered      = searchResults?.results ?? []
  const isFiltering   = !!(search || activeCategory || activePlatform)

  const PLATFORMS = ['windows','macos','linux','android','ios','web','cross_platform']

  const content = (
    <div className="space-y-10">
      {/* ── Hero ── */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-700 via-indigo-700 to-sky-600 text-white px-8 py-14 text-center shadow-2xl shadow-indigo-300/30">
        <div className="pointer-events-none absolute -left-20 -top-20 h-72 w-72 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -right-20 bottom-0 h-60 w-60 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="relative">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest">
            <Zap size={11} className="text-yellow-300" /> UDOM Software Store
          </span>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">
            Discover &amp; Download<br />
            <span className="bg-gradient-to-r from-sky-300 to-cyan-200 bg-clip-text text-transparent">
              Software &amp; Applications
            </span>
          </h1>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-white/75">
            Systems, web apps, mobile apps, desktop tools and more — all in one place. UDOM users get free access. External users need an active subscription.
          </p>

          {/* Search bar */}
          <form onSubmit={e => { e.preventDefault() }} className="mx-auto mt-7 flex max-w-lg gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search apps, tools, systems…"
                className="w-full rounded-2xl border-0 bg-white py-3 pl-11 pr-4 text-sm text-slate-900 shadow-lg outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-sky-400"
              />
              {search && (
                <button type="button" onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X size={14} />
                </button>
              )}
            </div>
            <button type="submit" className="flex items-center gap-2 rounded-2xl bg-sky-400 px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-sky-300">
              Search
            </button>
          </form>

          {/* Stats */}
          {stats && (
            <div className="mx-auto mt-10 grid max-w-xl grid-cols-2 gap-6 sm:grid-cols-4">
              <StatPill icon={<Package size={18} />}    value={stats.total_apps}      label="Apps" />
              <StatPill icon={<Download size={18} />}   value={stats.total_downloads} label="Downloads" />
              <StatPill icon={<Grid3x3 size={18} />}    value={stats.categories}      label="Categories" />
              <StatPill icon={<Monitor size={18} />}    value={stats.platforms}       label="Platforms" />
            </div>
          )}
        </div>
      </section>

      {/* ── Platform filter ── */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setActivePlatform('')}
          className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${!activePlatform ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'}`}
        >
          All Platforms
        </button>
        {PLATFORMS.map(p => (
          <button
            key={p}
            onClick={() => setActivePlatform(p === activePlatform ? '' : p)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${activePlatform === p ? 'bg-indigo-600 text-white' : 'border border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'}`}
          >
            {PLATFORM_LABELS[p]}
          </button>
        ))}
      </div>

      {/* ── Category pills ── */}
      {categories?.length > 0 && (
        <div>
          <h2 className="mb-4 text-lg font-bold text-slate-900">Browse Categories</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-8">
            {categories.map(cat => {
              const col = CAT_COLORS[cat.color] ?? CAT_COLORS.indigo
              const isActive = activeCategory === cat.id
              return (
                <button
                  key={cat.id}
                  onClick={() => setActiveCategory(isActive ? '' : cat.id)}
                  className={`group flex flex-col items-center gap-2 rounded-2xl border p-4 transition ${
                    isActive
                      ? 'border-indigo-600 bg-indigo-600 text-white shadow-md'
                      : `border-slate-200 bg-white ${col.text} hover:border-indigo-200 hover:shadow-sm`
                  }`}
                >
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${isActive ? 'bg-white/20' : col.bg}`}>
                    {CAT_ICONS[cat.icon_name] ?? <Package size={20} />}
                  </div>
                  <span className="text-[11px] font-semibold text-center leading-tight">{cat.name}</span>
                  <span className={`text-[10px] ${isActive ? 'text-white/70' : 'text-slate-400'}`}>{cat.app_count} apps</span>
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* ── Search / filter results ── */}
      {isFiltering && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              {searching ? 'Searching…' : `${filtered.length} result${filtered.length !== 1 ? 's' : ''} found`}
            </h2>
            <button onClick={() => { setSearch(''); setActiveCategory(''); setActivePlatform('') }}
              className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-rose-600 transition">
              <X size={13} /> Clear filters
            </button>
          </div>
          {filtered.length === 0 && !searching ? (
            <p className="py-10 text-center text-sm text-slate-400">No apps found matching your filters.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {filtered.map(app => <AppCard key={app.id} app={app} />)}
            </div>
          )}
        </div>
      )}

      {/* ── Featured apps ── */}
      {!isFiltering && featuredList.length > 0 && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <TrendingUp size={15} className="text-indigo-600" />
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Featured</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">Top Apps</h2>
            </div>
            <Link to="/store/browse" className="flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
              See all <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {featuredList.map(app => <AppCard key={app.id} app={app} big />)}
          </div>
        </div>
      )}

      {/* ── Newly added ── */}
      {!isFiltering && newestList.length > 0 && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <Zap size={14} className="text-sky-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-sky-600">New Arrivals</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">Recently Added</h2>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {newestList.map(app => <AppCard key={app.id} app={app} />)}
          </div>
        </div>
      )}

      {/* ── Empty state ── */}
      {!isFiltering && featuredList.length === 0 && newestList.length === 0 && (
        <div className="py-20 text-center">
          <Package size={48} className="mx-auto mb-4 text-slate-300" />
          <p className="text-lg font-semibold text-slate-500">No apps in the store yet</p>
          <p className="mt-1 text-sm text-slate-400">Be the first to add software to the store.</p>
          {user && ['coordinator', 'admin'].includes(user.role) && (
            <Link to="/store/submit" className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700">
              <Package size={15} /> Submit first app
            </Link>
          )}
        </div>
      )}

      {/* ── Academic Projects ── */}
      {!isFiltering && projectsList.length > 0 && (
        <div>
          <div className="mb-4 flex items-center justify-between">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <BookOpen size={15} className="text-indigo-600" />
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Academic Work</span>
              </div>
              <h2 className="text-lg font-bold text-slate-900">Academic Projects</h2>
              <p className="mt-0.5 text-xs text-slate-500">Final-year and research projects from UDOM students</p>
            </div>
            <button
              onClick={() => guardedNavigate('/search')}
              className="flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700"
            >
              See all <ChevronRight size={14} />
            </button>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {projectsList.map(p => (
              <ProjectCard key={p.id ?? p.project_id} project={p}
                onGuardedClick={() => guardedNavigate(`/projects/${p.project_id}`)} />
            ))}
          </div>
          {!user && (
            <p className="mt-4 text-center text-xs text-slate-400">
              <Link to="/login" className="font-medium text-indigo-600 hover:underline">Sign in</Link>
              {' '}or <Link to="/register" className="font-medium text-indigo-600 hover:underline">create an account</Link>
              {' '}to download files.
            </p>
          )}
        </div>
      )}

      {/* ── Submit CTA for coordinators/admins ── */}
      {user && ['coordinator', 'admin'].includes(user.role) && (
        <div className="flex items-center justify-between rounded-2xl border border-indigo-100 bg-indigo-50 px-6 py-4">
          <div>
            <p className="text-sm font-semibold text-indigo-900">Have software to share?</p>
            <p className="text-xs text-indigo-600 mt-0.5">Submit your app, system, or tool — it goes live after admin review.</p>
          </div>
          <Link to="/store/submit"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition shrink-0">
            <Package size={14} /> Submit App
          </Link>
        </div>
      )}
    </div>
  )

  if (loading) return null

  if (!user) {
    return (
      <PublicStoreLayout>
        <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          {content}
          {/* Sign-in banner */}
          <div className="mt-10 flex flex-col items-center gap-4 rounded-3xl bg-gradient-to-r from-indigo-600 to-sky-600 px-8 py-10 text-center text-white shadow-xl">
            <p className="text-xl font-bold">Ready to download?</p>
            <p className="max-w-sm text-sm text-white/80">Sign in to your UDOM account (free access) or register as an external user (subscription required).</p>
            <div className="flex flex-wrap justify-center gap-3 mt-2">
              <button onClick={() => navigate('/login')} className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-2.5 text-sm font-bold text-indigo-700 hover:bg-indigo-50">
                <LogIn size={14} /> Sign In
              </button>
              <button onClick={() => navigate('/register')} className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/20">
                <UserPlus size={14} /> Register
              </button>
            </div>
          </div>
        </div>
        <Footer />
        {gateOpen && <AuthGateModal onClose={() => setGateOpen(false)} />}
      </PublicStoreLayout>
    )
  }

  return (
    <AuthStoreLayout>
      {content}
      {gateOpen && <AuthGateModal onClose={() => setGateOpen(false)} />}
    </AuthStoreLayout>
  )
}
