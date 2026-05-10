import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Search, BookOpen, Download, Eye, ArrowRight, Star, Zap,
  Users, FolderOpen, TrendingUp, Shield, Globe, LogIn,
  UserPlus, ChevronRight, FileText, Code, Smartphone, FileArchive,
  GraduationCap, Cpu, Briefcase, Heart, Leaf, FlaskConical,
  Package, Monitor,
} from 'lucide-react'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import Header from '../components/Header'
import Footer from '../components/Footer'
import AuthGateModal from '../components/AuthGateModal'

// ── Category icons ────────────────────────────────────────────────────────────
const CATEGORY_ICONS = {
  default:         <FolderOpen size={22} />,
  'computer':      <Cpu size={22} />,
  'engineering':   <Zap size={22} />,
  'business':      <Briefcase size={22} />,
  'education':     <GraduationCap size={22} />,
  'health':        <Heart size={22} />,
  'agriculture':   <Leaf size={22} />,
  'science':       <FlaskConical size={22} />,
}

function categoryIcon(name = '') {
  const key = Object.keys(CATEGORY_ICONS).find(k => name.toLowerCase().includes(k))
  return CATEGORY_ICONS[key] ?? CATEGORY_ICONS.default
}

// ── File type badges ──────────────────────────────────────────────────────────
const FILE_BADGE = {
  report:        { label: 'PDF',    cls: 'bg-rose-100 text-rose-700',    icon: <FileText size={10} /> },
  source_code:   { label: 'Code',   cls: 'bg-violet-100 text-violet-700', icon: <Code size={10} /> },
  apk:           { label: 'APK',    cls: 'bg-green-100 text-green-700',   icon: <Smartphone size={10} /> },
  documentation: { label: 'Docs',   cls: 'bg-sky-100 text-sky-700',      icon: <FileArchive size={10} /> },
}

// ── Stat counter ──────────────────────────────────────────────────────────────
function StatPill({ icon, value, label }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/15">
        {icon}
      </div>
      <div>
        <p className="text-2xl font-extrabold leading-tight">{value.toLocaleString()}+</p>
        <p className="text-xs font-medium text-white/70">{label}</p>
      </div>
    </div>
  )
}

// ── Project card (app-store style) ────────────────────────────────────────────
function ProjectCard({ project, big = false, onGuardedClick }) {
  const files = project.files_count ?? 0
  return (
    <div
      onClick={onGuardedClick}
      className={`group flex flex-col rounded-2xl border border-slate-200 bg-white transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-100/40 cursor-pointer ${big ? 'p-6' : 'p-5'}`}
    >
      {/* Coloured header strip */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-sm shadow-indigo-200 ${big ? 'h-14 w-14' : ''}`}>
          <BookOpen size={big ? 22 : 18} />
        </div>
        <span className="mt-0.5 inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-emerald-600">
          Approved
        </span>
      </div>

      <h3 className={`mb-1.5 font-bold text-slate-900 transition-colors group-hover:text-indigo-700 ${big ? 'text-base line-clamp-2' : 'text-sm line-clamp-2'}`}>
        {project.title}
      </h3>

      {big && (
        <p className="mb-3 line-clamp-3 text-xs leading-5 text-slate-500">
          {project.abstract}
        </p>
      )}

      <div className="mt-auto space-y-2">
        {project.department && (
          <p className="text-xs text-slate-400">{project.department} · {project.academic_year}</p>
        )}

        <div className="flex flex-wrap gap-1.5">
          {project.authors?.slice(0, 2).map(a => (
            <span key={a.id} className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
              {a.full_name?.split(' ')[0]}
            </span>
          ))}
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="flex gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1"><Download size={10} /> {project.download_count}</span>
            <span className="flex items-center gap-1"><Eye size={10} /> {project.view_count}</span>
            {files > 0 && <span className="flex items-center gap-1"><FolderOpen size={10} /> {files} files</span>}
          </div>
          <span className="flex items-center gap-1 text-xs font-semibold text-indigo-600 opacity-0 transition group-hover:opacity-100">
            View <ChevronRight size={12} />
          </span>
        </div>
      </div>
    </div>
  )
}

// ── Store app card ────────────────────────────────────────────────────────────
const APP_CAT_COLORS = {
  slate:   'bg-slate-100 text-slate-700',
  sky:     'bg-sky-100 text-sky-700',
  emerald: 'bg-emerald-100 text-emerald-700',
  violet:  'bg-violet-100 text-violet-700',
  amber:   'bg-amber-100 text-amber-700',
  orange:  'bg-orange-100 text-orange-700',
  rose:    'bg-rose-100 text-rose-700',
  indigo:  'bg-indigo-100 text-indigo-700',
}
const PLATFORM_LABELS = {
  windows: 'Windows', macos: 'macOS', linux: 'Linux',
  android: 'Android', ios: 'iOS', web: 'Web',
  cross_platform: 'Cross-platform', other: 'Other',
}

function AppCard({ app }) {
  const catCls = APP_CAT_COLORS[app.category_color] ?? APP_CAT_COLORS.indigo
  return (
    <Link
      to={`/store/${app.slug}`}
      className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl hover:shadow-violet-100/40"
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${catCls} shadow-sm`}>
          {app.icon_url
            ? <img src={app.icon_url} alt={app.name} className="h-10 w-10 rounded-xl object-cover" />
            : <Package size={24} />}
        </div>
        <span className="mt-1 inline-flex rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700">
          {PLATFORM_LABELS[app.platform] ?? app.platform}
        </span>
      </div>

      <h3 className="text-sm font-bold text-slate-900 line-clamp-1 transition-colors group-hover:text-violet-700">
        {app.name}
      </h3>
      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-500">{app.short_description}</p>

      <div className="mt-auto pt-3 flex items-center justify-between">
        <div className="flex items-center gap-1">
          {[1,2,3,4,5].map(i => (
            <Star key={i} size={10}
              className={i <= Math.round(app.rating_avg) ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'} />
          ))}
          <span className="ml-1 text-[10px] text-slate-400">
            {app.rating_avg > 0 ? app.rating_avg.toFixed(1) : 'New'}
          </span>
        </div>
        <span className="flex items-center gap-1 text-[10px] text-slate-400">
          <Download size={10} /> {app.download_count}
        </span>
      </div>

      {app.category_name && (
        <span className={`mt-2 inline-flex self-start rounded-full px-2 py-0.5 text-[10px] font-medium ${catCls}`}>
          {app.category_name}
        </span>
      )}
    </Link>
  )
}

// ── Main Home page ────────────────────────────────────────────────────────────
export default function Home() {
  const { user } = useAuth()
  const navigate  = useNavigate()
  const [search,    setSearch]    = useState('')
  const [gateOpen,  setGateOpen]  = useState(false)

  // If logged in, navigate to the project; otherwise open the auth gate modal
  const guardedNavigate = (path) => {
    if (user) navigate(path)
    else setGateOpen(true)
  }

  const { data: stats } = useQuery({
    queryKey: ['publicStats'],
    queryFn:  () => api.get('projects/stats/').then(r => r.data),
  })

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn:  () => api.get('projects/categories/').then(r => r.data.results ?? r.data),
  })

  const { data: featured } = useQuery({
    queryKey: ['featuredProjects'],
    queryFn:  () => api.get('projects/?ordering=-download_count&status=approved').then(r => r.data),
  })

  const { data: recent } = useQuery({
    queryKey: ['recentProjects'],
    queryFn:  () => api.get('projects/?ordering=-created_at&status=approved').then(r => r.data),
  })

  const { data: storeApps } = useQuery({
    queryKey: ['homeStoreApps'],
    queryFn:  () => api.get('store/?ordering=-download_count').then(r => r.data),
  })

  const { data: storeNew } = useQuery({
    queryKey: ['homeStoreNew'],
    queryFn:  () => api.get('store/?ordering=-created_at').then(r => r.data),
  })

  const featuredList   = featured?.results?.slice(0, 4)  ?? []
  const recentList     = recent?.results?.slice(0, 8)    ?? []
  const topAppsList    = storeApps?.results?.slice(0, 4) ?? []
  const newAppsList    = storeNew?.results?.slice(0, 8)  ?? []

  const handleSearch = (e) => {
    e.preventDefault()
    if (search.trim()) navigate(`/search?q=${encodeURIComponent(search.trim())}`)
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Header />

      {/* ── Hero ── */}
      <section className="relative overflow-hidden bg-gradient-to-br from-indigo-800 via-indigo-700 to-sky-600 text-white">
        {/* decorative blobs */}
        <div className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-white/5 blur-3xl" />
        <div className="pointer-events-none absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-sky-400/20 blur-3xl" />

        <div className="relative mx-auto max-w-5xl px-4 py-20 sm:px-6 lg:px-8 text-center">
          {/* badge */}
          <span className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-white/80">
            <Star size={11} className="fill-yellow-300 text-yellow-300" />
            University of Dodoma — Academic Project Repository
          </span>

          <h1 className="text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl lg:text-6xl">
            Discover &amp; Access<br />
            <span className="bg-gradient-to-r from-sky-300 to-cyan-200 bg-clip-text text-transparent">
              UDOM Projects
            </span>
          </h1>

          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-white/75 sm:text-lg">
            Browse thousands of student projects across all departments — reports, source code, APKs, and documentation — all in one place.
          </p>

          {/* Search bar */}
          <form onSubmit={handleSearch} className="mx-auto mt-8 flex max-w-xl gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={17} />
              <input
                type="text"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Search projects, keywords, department…"
                className="w-full rounded-2xl border-0 bg-white py-3.5 pl-11 pr-4 text-sm text-slate-900 shadow-lg outline-none placeholder:text-slate-400 focus:ring-2 focus:ring-sky-400"
              />
            </div>
            <button
              type="submit"
              className="flex items-center gap-2 rounded-2xl bg-sky-400 px-5 py-3.5 text-sm font-bold text-white shadow-lg transition hover:bg-sky-300"
            >
              Search <ArrowRight size={15} />
            </button>
          </form>

          {/* CTA buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {user ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-md transition hover:bg-indigo-50"
              >
                <FolderOpen size={15} /> Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 shadow-md transition hover:bg-indigo-50"
                >
                  <UserPlus size={15} /> Get Started — Free
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  <LogIn size={15} /> Sign In
                </Link>
              </>
            )}
          </div>

          {/* Stats bar */}
          {stats && (
            <div className="mx-auto mt-12 grid max-w-2xl grid-cols-2 gap-6 sm:grid-cols-4">
              <StatPill icon={<FolderOpen size={18} />}  value={stats.total_projects}  label="Projects" />
              <StatPill icon={<Download size={18} />}    value={stats.total_downloads} label="Downloads" />
              <StatPill icon={<Users size={18} />}       value={stats.total_users}     label="Users" />
              <StatPill icon={<TrendingUp size={18} />}  value={stats.departments}     label="Departments" />
            </div>
          )}
        </div>
      </section>

      {/* ── Campus Showcase ── */}
      <section className="relative overflow-hidden">
        <div className="relative h-72 sm:h-96 lg:h-[420px] w-full">
          <img
            src="https://upload.wikimedia.org/wikipedia/commons/thumb/a/a6/University_of_Dodoma.jpg/1280px-University_of_Dodoma.jpg"
            alt="University of Dodoma Campus"
            className="h-full w-full object-cover object-center"
          />
          {/* gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-r from-indigo-900/80 via-indigo-800/50 to-transparent" />
          {/* text */}
          <div className="absolute inset-0 flex flex-col justify-center px-8 sm:px-16 lg:px-24">
            <span className="mb-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-white/90 backdrop-blur-sm">
              <Star size={10} className="fill-yellow-300 text-yellow-300" /> Est. 2007 · Dodoma, Tanzania
            </span>
            <h2 className="max-w-lg text-2xl font-extrabold leading-snug text-white sm:text-3xl lg:text-4xl">
              University of Dodoma
            </h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-white/80 sm:text-base">
              A centre of academic excellence in the heart of Tanzania — empowering the next generation of innovators.
            </p>
            <a
              href="https://www.udom.ac.tz"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex w-fit items-center gap-1.5 rounded-2xl bg-white/20 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/30"
            >
              Visit Official Website <ChevronRight size={14} />
            </a>
          </div>
        </div>
      </section>

      {/* ── Access tiers ── */}
      <section className="bg-white border-b border-slate-100">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid gap-4 sm:grid-cols-2">
            {/* UDOM internal */}
            <div className="flex items-start gap-4 rounded-2xl border border-indigo-100 bg-indigo-50 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600 text-white">
                <Shield size={22} />
              </div>
              <div>
                <p className="font-bold text-slate-900">UDOM Students &amp; Staff</p>
                <p className="mt-0.5 text-sm text-slate-600">Free full access — browse, download reports, request source code from lecturers.</p>
                <span className="mt-2 inline-block rounded-full bg-indigo-100 px-3 py-0.5 text-xs font-semibold text-indigo-700">Free · @udom.ac.tz email</span>
              </div>
            </div>
            {/* External */}
            <div className="flex items-start gap-4 rounded-2xl border border-amber-100 bg-amber-50 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white">
                <Globe size={22} />
              </div>
              <div>
                <p className="font-bold text-slate-900">External Researchers &amp; Industry</p>
                <p className="mt-0.5 text-sm text-slate-600">Subscribe to browse projects, download reports and documentation. Source code not available externally.</p>
                <span className="mt-2 inline-block rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-700">TZS 10,000/month · TZS 80,000/year</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Browse by category ── */}
      {categories?.length > 0 && (
        <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Browse by Category</h2>
              <p className="mt-0.5 text-sm text-slate-500">Explore projects by academic discipline</p>
            </div>
            <Link to="/search" className="flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
              See all <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categories.slice(0, 8).map(cat => (
              <Link
                key={cat.id}
                to={`/search?category=${cat.id}`}
                className="group flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 transition group-hover:bg-indigo-600 group-hover:text-white">
                  {categoryIcon(cat.name)}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-800 group-hover:text-indigo-700">{cat.name}</p>
                  {cat.description && (
                    <p className="line-clamp-1 text-[11px] text-slate-400">{cat.description}</p>
                  )}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ── Featured / Top Downloaded ── */}
      {featuredList.length > 0 && (
        <section className="bg-gradient-to-b from-slate-50 to-white">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <TrendingUp size={16} className="text-indigo-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">Top Charts</span>
                </div>
                <h2 className="text-xl font-bold text-slate-900">Most Downloaded Projects</h2>
              </div>
              <Link to="/search?ordering=-download_count" className="flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                See all <ChevronRight size={14} />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredList.map(p => (
                <ProjectCard key={p.id} project={p} big
                  onGuardedClick={() => guardedNavigate(`/projects/${p.project_id}`)} />
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ── Recently Added ── */}
      {recentList.length > 0 && (
        <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <Zap size={15} className="text-sky-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-sky-600">New Arrivals</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">Recently Added</h2>
            </div>
            <Link to="/search?ordering=-created_at" className="flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
              See all <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recentList.map(p => (
              <ProjectCard key={p.id} project={p}
                onGuardedClick={() => guardedNavigate(`/projects/${p.project_id}`)} />
            ))}
          </div>
        </section>
      )}

      {/* ── Top Apps from the Store ── */}
      {topAppsList.length > 0 && (
        <section className="bg-gradient-to-b from-white to-violet-50">
          <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <div className="mb-1 flex items-center gap-2">
                  <Package size={15} className="text-violet-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-violet-600">Software Store</span>
                </div>
                <h2 className="text-xl font-bold text-slate-900">Top Apps &amp; Systems</h2>
                <p className="mt-0.5 text-sm text-slate-500">Most downloaded software from the UDOM Store</p>
              </div>
              <Link to="/store" className="flex items-center gap-1 text-sm font-semibold text-violet-600 hover:text-violet-700">
                Browse Store <ChevronRight size={14} />
              </Link>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {topAppsList.map(app => <AppCard key={app.id} app={app} />)}
            </div>
          </div>
        </section>
      )}

      {/* ── New in Store ── */}
      {newAppsList.length > 0 && (
        <section className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <div className="mb-1 flex items-center gap-2">
                <Zap size={14} className="text-violet-500" />
                <span className="text-xs font-bold uppercase tracking-wider text-violet-600">Just Added</span>
              </div>
              <h2 className="text-xl font-bold text-slate-900">New in the Store</h2>
            </div>
            <Link to="/store" className="flex items-center gap-1 text-sm font-semibold text-violet-600 hover:text-violet-700">
              See all <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {newAppsList.map(app => <AppCard key={app.id} app={app} />)}
          </div>
        </section>
      )}

      {/* ── How it works ── */}
      <section className="bg-indigo-50 border-y border-indigo-100">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="mb-10 text-center">
            <h2 className="text-xl font-bold text-slate-900">How It Works</h2>
            <p className="mt-1 text-sm text-slate-500">Simple steps to find and access academic projects</p>
          </div>
          <div className="grid gap-6 sm:grid-cols-3">
            {[
              { step: '01', icon: <Search size={24} />, title: 'Browse & Search', desc: 'Search thousands of UDOM projects by title, keyword, department, or academic year.' },
              { step: '02', icon: <BookOpen size={24} />, title: 'View Details', desc: 'Read full abstracts, view authors, supervisors, and see what files are available before downloading.' },
              { step: '03', icon: <Download size={24} />, title: 'Download & Use', desc: 'Download reports, documentation, and APK files. UDOM students can request source code access.' },
            ].map(s => (
              <div key={s.step} className="relative flex flex-col items-center rounded-2xl bg-white p-6 text-center shadow-sm">
                <span className="absolute -top-3 left-5 rounded-full bg-indigo-600 px-2.5 py-0.5 text-xs font-bold text-white">
                  {s.step}
                </span>
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  {s.icon}
                </div>
                <h3 className="mb-2 font-bold text-slate-900">{s.title}</h3>
                <p className="text-sm leading-6 text-slate-500">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      {!user && (
        <section className="bg-gradient-to-br from-indigo-700 to-sky-600 text-white">
          <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 lg:px-8 text-center">
            <h2 className="text-3xl font-extrabold">Ready to get started?</h2>
            <p className="mt-3 text-base text-white/75">
              UDOM students and staff get free access. External users can subscribe for full browsing and download rights.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-4">
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-2xl bg-white px-8 py-3.5 text-sm font-bold text-indigo-700 shadow-lg transition hover:bg-indigo-50"
              >
                <UserPlus size={16} /> Create Account
              </Link>
              <Link
                to="/login"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <LogIn size={16} /> Sign In
              </Link>
            </div>
          </div>
        </section>
      )}

      <Footer />

      {gateOpen && <AuthGateModal onClose={() => setGateOpen(false)} />}
    </div>
  )
}
