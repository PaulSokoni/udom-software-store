import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  Globe, CheckCircle, CreditCard, ArrowRight, Package,
  BookOpen, Download, Eye, Lock, Star, Zap, CalendarDays,
  ShieldCheck, Users, FolderOpen, TrendingUp,
} from 'lucide-react'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'

const PLANS = [
  { value: 'monthly', label: 'Monthly',  price: 'TZS 10,000', duration: '30 days',  badge: null },
  { value: 'annual',  label: 'Annual',   price: 'TZS 80,000', duration: '365 days', badge: 'Best value' },
]

const WHAT_YOU_GET = [
  'Browse all approved final-year projects',
  'Read full abstracts, keywords and metadata',
  'Download reports, documentation and APK files',
  'Access software apps and tools in the Store',
  'View project author and supervisor details',
]

const WHAT_YOU_DONT = [
  'Source code (internal UDOM students only)',
]

function hour() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function StatPill({ icon, value, label }) {
  return (
    <div className="flex flex-col items-center gap-1 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
        {icon}
      </div>
      <p className="text-2xl font-extrabold text-slate-900">{Number(value).toLocaleString()}+</p>
      <p className="text-xs text-slate-500">{label}</p>
    </div>
  )
}

function LockedAppCard({ app }) {
  return (
    <div className="relative flex flex-col rounded-2xl border border-slate-200 bg-white p-4 opacity-75">
      <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/60 backdrop-blur-[1px] z-10">
        <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-700">
          <Lock size={11} /> Subscribe to download
        </span>
      </div>
      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
        <Package size={22} />
      </div>
      <p className="text-sm font-bold text-slate-900 line-clamp-1">{app.name}</p>
      <p className="mt-1 line-clamp-2 text-xs text-slate-500">{app.short_description}</p>
    </div>
  )
}

function LockedProjectCard({ project }) {
  return (
    <div className="relative flex flex-col rounded-2xl border border-slate-200 bg-white p-4 opacity-75">
      <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-white/60 backdrop-blur-[1px] z-10">
        <span className="flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-700">
          <Lock size={11} /> Subscribe to access
        </span>
      </div>
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white">
        <BookOpen size={18} />
      </div>
      <p className="text-sm font-bold text-slate-900 line-clamp-2">{project.title}</p>
      <p className="mt-1 text-xs text-slate-400">{project.department} · {project.academic_year}</p>
    </div>
  )
}

export default function ExternalDashboard() {
  const { user } = useAuth()

  const firstName  = user?.full_name?.split(' ')[0] ?? 'there'
  const subStatus  = user?.subscription_status ?? 'none'
  const isActive   = subStatus === 'active'
  const isPending  = subStatus === 'pending'

  const { data: stats } = useQuery({
    queryKey: ['publicStats'],
    queryFn:  () => api.get('projects/stats/').then(r => r.data),
  })

  const { data: storeStats } = useQuery({
    queryKey: ['storeStats'],
    queryFn:  () => api.get('store/stats/').then(r => r.data),
  })

  const { data: previewApps } = useQuery({
    queryKey: ['externalPreviewApps'],
    queryFn:  () => api.get('store/?ordering=-download_count').then(r => r.data),
    enabled:  !isActive,
  })

  const { data: previewProjects } = useQuery({
    queryKey: ['externalPreviewProjects'],
    queryFn:  () => api.get('projects/?status=approved&ordering=-download_count').then(r => r.data),
    enabled:  !isActive,
  })

  const { data: featuredApps } = useQuery({
    queryKey: ['extFeaturedApps'],
    queryFn:  () => api.get('store/?is_featured=true&ordering=-download_count').then(r => r.data),
    enabled:  isActive,
  })

  const { data: recentProjects } = useQuery({
    queryKey: ['extRecentProjects'],
    queryFn:  () => api.get('projects/?status=approved&ordering=-created_at').then(r => r.data),
    enabled:  isActive,
  })

  const appPreviewList     = previewApps?.results?.slice(0, 4)     ?? []
  const projectPreviewList = previewProjects?.results?.slice(0, 4) ?? []
  const featuredAppList    = featuredApps?.results?.slice(0, 4)    ?? []
  const recentProjectList  = recentProjects?.results?.slice(0, 4)  ?? []

  return (
    <PageShell title="My Dashboard" subtitle="Welcome to UDOM e-Store.">
      <div className="space-y-6">

        {/* ── Welcome banner ── */}
        <div className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-indigo-600 to-sky-500 px-6 py-5 text-white shadow-md shadow-indigo-200/50 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-medium text-indigo-100">{hour()},</p>
            <p className="mt-0.5 text-xl font-bold">{firstName}</p>
            <p className="mt-1 text-xs text-indigo-200">{user?.email}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize
              ${isActive  ? 'bg-emerald-500/30 text-emerald-100 ring-1 ring-emerald-400/40'
              : isPending ? 'bg-amber-400/30  text-amber-100   ring-1 ring-amber-400/40'
              :             'bg-rose-400/30   text-rose-100    ring-1 ring-rose-400/40'}`}>
              <Globe size={11} />
              {isActive ? 'Subscription active' : isPending ? 'Pending review' : 'No subscription'}
            </span>
          </div>
        </div>

        {/* ── Platform stats ── */}
        {(stats || storeStats) && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatPill icon={<FolderOpen size={18} />}  value={stats?.total_projects  ?? 0} label="Projects" />
            <StatPill icon={<Package size={18} />}     value={storeStats?.total_apps ?? 0} label="Apps" />
            <StatPill icon={<Download size={18} />}    value={stats?.total_downloads ?? 0} label="Downloads" />
            <StatPill icon={<Users size={18} />}       value={stats?.total_users     ?? 0} label="Users" />
          </div>
        )}

        {/* ════════════════════════════════════════════════════
            ACTIVE SUBSCRIPTION — browsing experience
        ════════════════════════════════════════════════════ */}
        {isActive && (
          <>
            {/* Subscription status card */}
            <div className="flex items-start justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4">
              <div className="flex items-start gap-3">
                <ShieldCheck size={20} className="mt-0.5 shrink-0 text-emerald-600" />
                <div>
                  <p className="text-sm font-bold text-emerald-900">Full access active</p>
                  <p className="mt-0.5 text-xs text-emerald-700">
                    You can browse, search, and download projects and apps.
                  </p>
                  {user?.subscription_expires && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-emerald-600">
                      <CalendarDays size={11} />
                      Expires {new Date(user.subscription_expires).toLocaleDateString()}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 flex-col gap-2 sm:flex-row">
                <Link to="/store" className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700">
                  <Package size={12} /> Browse Store
                </Link>
                <Link to="/search" className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-700 transition hover:bg-emerald-50">
                  <BookOpen size={12} /> Projects
                </Link>
              </div>
            </div>

            {/* Featured apps */}
            {featuredAppList.length > 0 && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <div className="mb-1 flex items-center gap-2">
                      <TrendingUp size={14} className="text-violet-600" />
                      <span className="text-xs font-bold uppercase tracking-wider text-violet-600">Store</span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900">Top Apps</h2>
                  </div>
                  <Link to="/store" className="flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                    See all <ArrowRight size={14} />
                  </Link>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {featuredAppList.map(app => (
                    <Link key={app.id} to={`/store/${app.slug}`}
                      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-1 hover:border-violet-200 hover:shadow-xl">
                      <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 shadow-sm">
                        {app.icon_url
                          ? <img src={app.icon_url} alt={app.name} className="h-10 w-10 rounded-xl object-cover" />
                          : <Package size={24} />}
                      </div>
                      <p className="text-sm font-bold text-slate-900 line-clamp-1">{app.name}</p>
                      <p className="mt-1 line-clamp-2 text-xs text-slate-500">{app.short_description}</p>
                      <div className="mt-auto flex items-center gap-1 pt-3">
                        <Download size={10} className="text-slate-400" />
                        <span className="text-[10px] text-slate-400">{app.download_count}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Recent projects */}
            {recentProjectList.length > 0 && (
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <div className="mb-1 flex items-center gap-2">
                      <Zap size={14} className="text-sky-500" />
                      <span className="text-xs font-bold uppercase tracking-wider text-sky-600">New Arrivals</span>
                    </div>
                    <h2 className="text-base font-bold text-slate-900">Recently Added Projects</h2>
                  </div>
                  <Link to="/search" className="flex items-center gap-1 text-sm font-semibold text-indigo-600 hover:text-indigo-700">
                    See all <ArrowRight size={14} />
                  </Link>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {recentProjectList.map(p => (
                    <Link key={p.project_id} to={`/projects/${p.project_id}`}
                      className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-1 hover:border-indigo-200 hover:shadow-xl">
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-sky-500 text-white shadow-sm">
                        <BookOpen size={18} />
                      </div>
                      <p className="text-sm font-bold text-slate-900 line-clamp-2">{p.title}</p>
                      <p className="mt-1 text-xs text-slate-400">{p.department} · {p.academic_year}</p>
                      <div className="mt-auto flex gap-3 pt-3 text-[10px] text-slate-400">
                        <span className="flex items-center gap-1"><Download size={10} /> {p.download_count}</span>
                        <span className="flex items-center gap-1"><Eye size={10} /> {p.view_count}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ════════════════════════════════════════════════════
            PENDING — waiting for approval
        ════════════════════════════════════════════════════ */}
        {isPending && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 px-6 py-8 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100">
              <CreditCard size={28} className="text-amber-600" />
            </div>
            <h3 className="text-base font-bold text-amber-900">Subscription under review</h3>
            <p className="mx-auto mt-2 max-w-sm text-sm text-amber-700">
              Your payment has been received and is being processed. You will gain full access once confirmed — usually within a few minutes.
            </p>
          </div>
        )}

        {/* ════════════════════════════════════════════════════
            NO SUBSCRIPTION — upgrade prompt
        ════════════════════════════════════════════════════ */}
        {!isActive && !isPending && (
          <>
            {/* Plans */}
            <div className="rounded-2xl border border-indigo-100 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-indigo-50 bg-gradient-to-r from-indigo-600 to-sky-500 px-6 py-5 text-white">
                <div className="flex items-center gap-2 mb-1">
                  <Lock size={16} />
                  <h2 className="text-base font-bold">Unlock full access</h2>
                </div>
                <p className="text-sm text-indigo-100">
                  Choose a plan to browse and download all projects, apps, and reports.
                </p>
              </div>
              <div className="p-6 space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
                  {PLANS.map(plan => (
                    <div key={plan.value}
                      className={`relative rounded-xl border p-5 ${plan.badge ? 'border-indigo-400 bg-indigo-50' : 'border-slate-200 bg-slate-50'}`}>
                      {plan.badge && (
                        <span className="absolute -top-2.5 right-4 inline-flex items-center gap-1 rounded-full bg-indigo-600 px-2.5 py-0.5 text-[10px] font-bold text-white">
                          <Star size={9} className="fill-white" /> {plan.badge}
                        </span>
                      )}
                      <p className="text-sm font-bold text-slate-900">{plan.label}</p>
                      <p className="mt-1 text-2xl font-extrabold text-indigo-700">{plan.price}</p>
                      <p className="text-xs text-slate-500">{plan.duration}</p>
                    </div>
                  ))}
                </div>
                <Link to="/subscribe"
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700">
                  <CreditCard size={16} /> Subscribe now
                </Link>
                <p className="text-center text-xs text-slate-400">
                  Secure payment via M-Pesa, Tigo Pesa, Airtel Money or Halopesa
                </p>
              </div>
            </div>

            {/* What you get */}
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <CheckCircle size={16} className="text-emerald-500" /> Included with subscription
                </h3>
                <ul className="space-y-2">
                  {WHAT_YOU_GET.map(item => (
                    <li key={item} className="flex items-start gap-2 text-sm text-slate-600">
                      <CheckCircle size={13} className="mt-0.5 shrink-0 text-emerald-500" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50 p-5">
                <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-600">
                  <Lock size={14} className="text-slate-400" /> Source code access
                </h3>
                <ul className="space-y-2">
                  {WHAT_YOU_DONT.map(item => (
                    <li key={item} className="flex items-start gap-2 text-sm text-slate-400">
                      <Lock size={12} className="mt-0.5 shrink-0" />
                      {item}
                    </li>
                  ))}
                </ul>
                <p className="mt-4 rounded-xl bg-white border border-slate-200 px-3 py-2 text-xs text-slate-500">
                  Source code is exclusively available to registered UDOM students and staff.
                </p>
              </div>
            </div>

            {/* Preview — locked */}
            {appPreviewList.length > 0 && (
              <div>
                <div className="mb-3 flex items-center gap-2">
                  <Package size={15} className="text-slate-400" />
                  <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wide">Preview — Apps in the store</h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {appPreviewList.map(app => <LockedAppCard key={app.id} app={app} />)}
                </div>
              </div>
            )}

            {projectPreviewList.length > 0 && (
              <div>
                <div className="mb-3 flex items-center gap-2">
                  <BookOpen size={15} className="text-slate-400" />
                  <h2 className="text-sm font-bold text-slate-500 uppercase tracking-wide">Preview — Academic projects</h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {projectPreviewList.map(p => <LockedProjectCard key={p.project_id} project={p} />)}
                </div>
                <p className="mt-3 text-center text-xs text-slate-400">
                  Subscribe to unlock access to all {stats?.total_projects ?? ''}+ projects
                </p>
              </div>
            )}
          </>
        )}

      </div>
    </PageShell>
  )
}
