import { useState, useEffect } from 'react'
import { Link, useSearchParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Search as SearchIcon, ArrowRight, Eye, Download,
  X, Filter, BookOpen, Building2, Calendar, Tag, CreditCard, Lock, LogIn,
} from 'lucide-react'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'
import Header from '../components/Header'
import Footer from '../components/Footer'

function ProjectCardSkeleton() {
  return (
    <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 animate-pulse">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="h-5 w-28 rounded-full bg-slate-200" />
        <div className="h-4 w-16 rounded bg-slate-200" />
      </div>
      <div className="mb-3 space-y-2">
        <div className="h-5 w-full rounded bg-slate-200" />
        <div className="h-5 w-3/4 rounded bg-slate-200" />
      </div>
      <div className="mb-4 space-y-2">
        <div className="h-4 w-full rounded bg-slate-100" />
        <div className="h-4 w-full rounded bg-slate-100" />
        <div className="h-4 w-2/3 rounded bg-slate-100" />
      </div>
      <div className="flex items-center justify-between">
        <div className="flex gap-2">
          <div className="h-6 w-20 rounded-full bg-slate-100" />
          <div className="h-6 w-14 rounded-full bg-slate-100" />
        </div>
        <div className="h-8 w-8 rounded-full bg-slate-100" />
      </div>
    </div>
  )
}

function deptColor(dept) {
  if (!dept) return 'bg-slate-100 text-slate-600'
  const palette = [
    'bg-indigo-100 text-indigo-700',
    'bg-violet-100 text-violet-700',
    'bg-sky-100 text-sky-700',
    'bg-emerald-100 text-emerald-700',
    'bg-amber-100 text-amber-700',
    'bg-rose-100 text-rose-700',
    'bg-teal-100 text-teal-700',
    'bg-orange-100 text-orange-700',
  ]
  let hash = 0
  for (let i = 0; i < dept.length; i++) hash = dept.charCodeAt(i) + ((hash << 5) - hash)
  return palette[Math.abs(hash) % palette.length]
}

const inputClass =
  'w-full pl-10 pr-4 py-3 border border-slate-200 rounded-2xl bg-slate-50 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100'

export default function Search() {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [query,      setQuery]      = useState(() => searchParams.get('q') ?? '')
  const [department, setDepartment] = useState('')
  const [year,       setYear]       = useState('')
  const [category,   setCategory]   = useState(() => searchParams.get('category') ?? '')
  const [ordering,   setOrdering]   = useState(() => searchParams.get('ordering') ?? '')

  // If not authenticated, show login prompt (after auth state resolves)
  const unauthenticated = !loading && !user

  const isExternalBlocked = user?.is_external && user?.subscription_status !== 'active'

  const { data: categories } = useQuery({
    queryKey: ['searchCategories'],
    queryFn: () => api.get('projects/categories/').then(r => r.data.results ?? r.data),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['searchProjects', query, department, year, category, ordering],
    queryFn: () => {
      const params = new URLSearchParams()
      if (query)      params.set('search', query)
      if (department) params.set('department', department)
      if (year)       params.set('academic_year', year)
      if (category)   params.set('category', category)
      if (ordering)   params.set('ordering', ordering)
      return api.get(`projects/?${params.toString()}`).then(r => r.data)
    },
    placeholderData: (prev) => prev,
    enabled: !unauthenticated,
  })

  const activeFilters = [
    department && { key: 'department', label: `Dept: ${department}`, clear: () => setDepartment('') },
    year       && { key: 'year',       label: `Year: ${year}`,       clear: () => setYear('') },
    ordering   && { key: 'ordering',   label: ordering === '-download_count' ? 'Most downloaded' : ordering === '-created_at' ? 'Newest first' : `Sort: ${ordering}`, clear: () => setOrdering('') },
    category   && {
      key: 'category',
      label: `Cat: ${categories?.find(c => String(c.id) === String(category))?.name ?? category}`,
      clear: () => setCategory(''),
    },
  ].filter(Boolean)

  const hasFilters = query || department || year || category || ordering
  const clearAll = () => { setQuery(''); setDepartment(''); setYear(''); setCategory(''); setOrdering('') }
  const resultCount = data?.count ?? data?.results?.length ?? 0

  if (unauthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />
        <main className="flex flex-1 items-center justify-center px-4 py-20">
          <div className="w-full max-w-md text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50">
              <SearchIcon size={28} className="text-indigo-500" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Sign in to search</h1>
            <p className="mt-2 text-sm text-slate-500">
              Create a free UDOM account or sign in to browse and search the full project repository.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                onClick={() => navigate('/login', { state: { from: window.location.pathname + window.location.search } })}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white hover:bg-indigo-700 transition"
              >
                <LogIn size={15} /> Sign In
              </button>
              <button
                onClick={() => navigate('/register')}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
              >
                Create Free Account
              </button>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    )
  }

  return (
    <PageShell
      title="Search projects"
      subtitle="Find past projects by title, supervisor, keywords or department."
    >
      <div className="grid gap-6">

        {/* ── Subscription wall for external users ── */}
        {isExternalBlocked && (
          <div className="flex flex-col items-center justify-center rounded-[1.5rem] border border-dashed border-amber-300 bg-amber-50 py-20 text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-100">
              <Lock size={28} className="text-amber-500" />
            </div>
            <h2 className="text-lg font-semibold text-slate-800">Subscription required</h2>
            <p className="mt-2 max-w-sm text-sm text-slate-500">
              {user?.subscription_status === 'pending'
                ? 'Your subscription request is under review. You will gain access once a coordinator approves it.'
                : 'As an external user, you need an active subscription to browse and download projects.'}
            </p>
            {user?.subscription_status !== 'pending' && (
              <Link to="/subscribe"
                className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">
                <CreditCard size={15} /> Request subscription
              </Link>
            )}
          </div>
        )}

        {!isExternalBlocked && <>

        {/* ── Filter card ── */}
        <div className="rounded-[1.5rem] border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-700">
              <Filter size={15} className="text-slate-400" />
              <span className="text-sm font-semibold">Filter projects</span>
            </div>
            {hasFilters && (
              <button
                onClick={clearAll}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition"
              >
                Clear all
              </button>
            )}
          </div>

          <div className="grid gap-4 md:grid-cols-4">
            {/* Search */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Search
              </label>
              <div className="relative">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <input
                  value={query}
                  onChange={e => setQuery(e.target.value)}
                  className={inputClass}
                  placeholder="Title, keywords, author…"
                />
              </div>
            </div>

            {/* Department */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Department
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <input
                  value={department}
                  onChange={e => setDepartment(e.target.value)}
                  className={inputClass}
                  placeholder="e.g. Computer Science"
                />
              </div>
            </div>

            {/* Academic Year */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Academic Year
              </label>
              <div className="relative">
                <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <input
                  value={year}
                  onChange={e => setYear(e.target.value)}
                  className={inputClass}
                  placeholder="e.g. 2023/2024"
                />
              </div>
            </div>

            {/* Category */}
            <div>
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
                Category
              </label>
              <div className="relative">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                <select
                  value={category}
                  onChange={e => setCategory(e.target.value)}
                  className={`${inputClass} appearance-none`}
                >
                  <option value="">All categories</option>
                  {categories?.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Active filter chips */}
          {activeFilters.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {activeFilters.map(f => (
                <button
                  key={f.key}
                  onClick={f.clear}
                  className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition"
                >
                  {f.label}
                  <X size={11} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ── Result count ── */}
        {!isLoading && (
          <div className="flex items-center px-1">
            <p className="text-sm text-slate-500">
              <span className="font-semibold text-slate-800">{resultCount}</span>
              {' '}
              {hasFilters
                ? `result${resultCount !== 1 ? 's' : ''} found`
                : `project${resultCount !== 1 ? 's' : ''} in repository`}
            </p>
          </div>
        )}

        {/* ── Results ── */}
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => <ProjectCardSkeleton key={i} />)}
          </div>
        ) : data?.results?.length === 0 ? (
          <div className="rounded-[1.5rem] border border-dashed border-slate-300 bg-white p-16 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
              <BookOpen size={24} className="text-slate-400" />
            </div>
            <p className="font-semibold text-slate-700">No projects match your search</p>
            <p className="mt-1 text-sm text-slate-500">Try adjusting your filters or search terms.</p>
            {hasFilters && (
              <button
                onClick={clearAll}
                className="mt-5 rounded-2xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 transition"
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {data?.results?.map(project => (
              <Link
                key={project.id}
                to={`/projects/${project.project_id}`}
                className="group flex flex-col rounded-[1.5rem] border border-slate-200 bg-white p-6 transition hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl"
              >
                {/* Department + year row */}
                <div className="mb-4 flex items-center justify-between gap-3 text-xs">
                  <span className={`inline-flex rounded-full px-3 py-1 font-semibold uppercase tracking-[0.15em] ${deptColor(project.department)}`}>
                    {project.department}
                  </span>
                  <span className="font-medium text-slate-400">{project.academic_year}</span>
                </div>

                {/* Title */}
                <h2 className="mb-2 line-clamp-2 text-base font-semibold text-slate-900 transition-colors group-hover:text-indigo-700">
                  {project.title}
                </h2>

                {/* Abstract */}
                <p className="mb-5 line-clamp-3 flex-1 text-sm leading-6 text-slate-500">
                  {project.abstract}
                </p>

                {/* Footer: tags + arrow */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                    {project.category?.name && (
                      <span className="inline-flex rounded-full bg-slate-100 px-3 py-1">
                        {project.category.name}
                      </span>
                    )}
                    {project.view_count != null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                        <Eye size={11} />
                        {project.view_count}
                      </span>
                    )}
                    {project.download_count != null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 py-1">
                        <Download size={11} />
                        {project.download_count}
                      </span>
                    )}
                  </div>
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-400 transition group-hover:bg-indigo-600 group-hover:text-white">
                    <ArrowRight size={14} />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
        </>}
      </div>
    </PageShell>
  )
}
