import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Search, BookOpen, Download, Eye, FolderOpen, Clock, ArrowRight, CheckCircle, XCircle, AlertCircle, Globe, CreditCard } from 'lucide-react'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'

const STATUS_STYLES = {
  approved: 'bg-emerald-100 text-emerald-700',
  pending:  'bg-amber-100 text-amber-700',
  rejected: 'bg-rose-100 text-rose-700',
  draft:    'bg-slate-100 text-slate-600',
}

const STATUS_ICONS = {
  approved: <CheckCircle size={11} />,
  pending:  <Clock size={11} />,
  rejected: <XCircle size={11} />,
  draft:    <AlertCircle size={11} />,
}

function StatCard({ icon, label, value, accent, border }) {
  return (
    <div className={`rounded-2xl border-l-4 bg-white p-5 shadow-sm ${border}`}>
      <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}>
        {icon}
      </div>
      <p className="text-3xl font-bold text-slate-900">{value}</p>
      <p className="mt-1 text-sm text-slate-500">{label}</p>
    </div>
  )
}

function hour() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function StudentDashboard() {
  const { user } = useAuth()
  const [search, setSearch] = useState('')

  const { data: profile } = useQuery({
    queryKey: ['profile'],
    queryFn: () => api.get('auth/profile/').then(r => r.data),
  })

  const { data, isLoading } = useQuery({
    queryKey: ['projects', search],
    queryFn: () => api.get(`projects/?search=${encodeURIComponent(search)}`).then(r => r.data),
  })

  const { data: mySubmissions } = useQuery({
    queryKey: ['myProjects'],
    queryFn: () => api.get('projects/?mine=true').then(r => r.data),
  })

  const firstName = user?.full_name?.split(' ')[0] ?? 'Student'

  return (
    <PageShell
      title="Student dashboard"
      subtitle="Browse the repository, track your projects, and submit new work."
    >
      <div className="grid gap-6">

        {/* ── External user subscription banner ── */}
        {user?.is_external && (
          <div className={`flex items-start justify-between gap-4 rounded-2xl border px-5 py-4 ${
            user?.subscription_status === 'active'
              ? 'border-emerald-200 bg-emerald-50'
              : user?.subscription_status === 'pending'
              ? 'border-amber-200 bg-amber-50'
              : 'border-rose-200 bg-rose-50'
          }`}>
            <div className="flex items-start gap-3">
              <Globe size={18} className={`mt-0.5 shrink-0 ${
                user?.subscription_status === 'active' ? 'text-emerald-600'
                : user?.subscription_status === 'pending' ? 'text-amber-600'
                : 'text-rose-500'
              }`} />
              <div>
                <p className="text-sm font-semibold text-slate-800">
                  {user?.subscription_status === 'active' ? 'Subscription active'
                   : user?.subscription_status === 'pending' ? 'Subscription pending approval'
                   : 'Subscription required'}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {user?.subscription_status === 'active'
                    ? `You have full access until ${user?.subscription_expires ? new Date(user.subscription_expires).toLocaleDateString() : 'N/A'}.`
                    : user?.subscription_status === 'pending'
                    ? 'A coordinator is reviewing your request. You will be notified once approved.'
                    : 'You are registered as an external user. Request a subscription to browse and download projects.'}
                </p>
              </div>
            </div>
            {user?.subscription_status !== 'active' && user?.subscription_status !== 'pending' && (
              <Link to="/subscribe"
                className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700">
                <CreditCard size={12} /> Subscribe
              </Link>
            )}
          </div>
        )}

        {/* ── Greeting banner ── */}
        <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-500 px-6 py-5 text-white shadow-md shadow-indigo-200/50">
          <div>
            <p className="text-sm font-medium text-indigo-100">{hour()},</p>
            <p className="mt-0.5 text-xl font-bold">{firstName} 👋</p>
          </div>
          <Link
            to="/search"
            className="inline-flex items-center gap-2 rounded-xl bg-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/30"
          >
            Browse projects
            <ArrowRight size={15} />
          </Link>
        </div>

        {/* ── Stats ── */}
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard
            icon={<FolderOpen size={20} className="text-indigo-600" />}
            accent="bg-indigo-50"
            border="border-indigo-400"
            label="My projects"
            value={profile?.projects_count ?? '—'}
          />
          <StatCard
            icon={<Download size={20} className="text-emerald-600" />}
            accent="bg-emerald-50"
            border="border-emerald-400"
            label="Total downloads"
            value={profile?.total_downloads ?? '—'}
          />
          <StatCard
            icon={<Clock size={20} className="text-amber-600" />}
            accent="bg-amber-50"
            border="border-amber-400"
            label="Pending reviews"
            value={profile?.pending_reviews ?? '—'}
          />
        </div>

        {/* ── My Submissions ── */}
        {mySubmissions?.results?.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">My submissions</h2>
                <p className="text-xs text-slate-500 mt-0.5">Track the status of your submitted projects.</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                <FolderOpen size={12} />
                {mySubmissions.results.length} project{mySubmissions.results.length !== 1 ? 's' : ''}
              </span>
            </div>
            <div className="p-4 space-y-2">
              {mySubmissions.results.map(project => (
                <Link
                  key={project.id}
                  to={`/projects/${project.project_id}`}
                  className="group flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-indigo-200 hover:bg-indigo-50/30"
                >
                  <div className="min-w-0 flex-1 pr-4">
                    <h3 className="line-clamp-1 text-sm font-semibold text-slate-900 transition-colors group-hover:text-indigo-700">
                      {project.title}
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">{project.academic_year} · {project.department}</p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLES[project.status] ?? STATUS_STYLES.draft}`}>
                      {STATUS_ICONS[project.status]}
                      {project.status}
                    </span>
                    <span className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 transition group-hover:border-indigo-500 group-hover:bg-indigo-600 group-hover:text-white">
                      <ArrowRight size={13} />
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* ── Search bar ── */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              placeholder="Search projects by title, author, keywords…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-11 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100"
            />
          </div>
        </div>

        {/* ── Project grid ── */}
        {isLoading ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="animate-pulse rounded-2xl border border-slate-200 bg-white p-5">
                <div className="mb-4 flex justify-between">
                  <div className="h-5 w-20 rounded-full bg-slate-200" />
                  <div className="h-4 w-14 rounded bg-slate-200" />
                </div>
                <div className="mb-2 h-5 w-full rounded bg-slate-200" />
                <div className="mb-4 space-y-1.5">
                  <div className="h-4 w-full rounded bg-slate-100" />
                  <div className="h-4 w-5/6 rounded bg-slate-100" />
                </div>
                <div className="flex gap-2">
                  <div className="h-6 w-16 rounded-full bg-slate-100" />
                  <div className="h-6 w-16 rounded-full bg-slate-100" />
                </div>
              </div>
            ))}
          </div>
        ) : data?.results?.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-14 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100">
              <BookOpen size={24} className="text-slate-400" />
            </div>
            <p className="font-semibold text-slate-700">No projects found</p>
            <p className="mt-1 text-sm text-slate-500">Try a different search term.</p>
          </div>
        ) : (
          <>
            {search && (
              <p className="px-1 text-sm text-slate-500">
                <span className="font-semibold text-slate-800">{data?.count ?? data?.results?.length ?? 0}</span> result{(data?.count ?? 1) !== 1 ? 's' : ''} for &ldquo;{search}&rdquo;
              </p>
            )}
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {data?.results?.map(project => (
                <Link
                  key={project.id}
                  to={`/projects/${project.project_id}`}
                  className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-lg"
                >
                  <div className="mb-3 flex items-center justify-between gap-3 text-xs">
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 font-semibold capitalize ${STATUS_STYLES[project.status] ?? STATUS_STYLES.draft}`}>
                      {project.status}
                    </span>
                    <span className="text-slate-400">{project.academic_year}</span>
                  </div>

                  <h3 className="mb-2 line-clamp-2 text-sm font-semibold text-slate-900 group-hover:text-indigo-700 transition-colors">
                    {project.title}
                  </h3>
                  <p className="mb-4 line-clamp-3 flex-1 text-xs leading-5 text-slate-500">
                    {project.abstract}
                  </p>

                  <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5">
                      <Download size={10} /> {project.download_count}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5">
                      <Eye size={10} /> {project.view_count}
                    </span>
                    {project.department && (
                      <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-sky-700">
                        {project.department}
                      </span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </PageShell>
  )
}
