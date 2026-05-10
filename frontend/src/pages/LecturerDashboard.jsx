import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import {
  CheckCircle, ArrowRight, ClipboardList, Clock, Inbox, Search,
  BadgeCheck, KeyRound, XCircle, User, CreditCard, Globe,
} from 'lucide-react'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'

function StatCard({ icon, accent, border, label, value }) {
  return (
    <div className={`rounded-2xl border-l-4 bg-white p-5 shadow-sm ${border}`}>
      <div className={`mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl ${accent}`}>{icon}</div>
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

export default function LecturerDashboard() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [reviewingId, setReviewingId] = useState(null)

  const { data, isLoading } = useQuery({
    queryKey: ['pendingProjects'],
    queryFn:  () => api.get('projects/?status=pending').then(r => r.data),
  })

  const { data: approvedData } = useQuery({
    queryKey: ['approvedProjects'],
    queryFn:  () => api.get('projects/?status=approved').then(r => r.data),
  })

  const { data: accessRequests } = useQuery({
    queryKey: ['accessRequests'],
    queryFn:  () => api.get('projects/access-requests/?status=pending').then(r => r.data.results ?? r.data),
  })

  const { data: subscriptions, refetch: refetchSubs } = useQuery({
    queryKey: ['pendingSubscriptions'],
    queryFn:  () => api.get('projects/subscriptions/?status=pending').then(r => r.data.results ?? r.data),
    enabled:  user?.role === 'coordinator' || user?.role === 'admin',
  })

  const handleSubReview = async (id, action) => {
    setReviewingId(id)
    try {
      await api.patch(`projects/subscriptions/${id}/approve/`, { action })
      toast.success(`Subscription ${action === 'approve' ? 'approved' : 'rejected'}.`)
      refetchSubs()
    } catch { toast.error('Action failed.') }
    finally   { setReviewingId(null) }
  }

  const handleAccessReview = async (id, action) => {
    setReviewingId(id)
    try {
      await api.patch(`projects/access-requests/${id}/review/`, { action })
      toast.success(`Access request ${action === 'approve' ? 'approved' : 'rejected'}.`)
      queryClient.invalidateQueries({ queryKey: ['accessRequests'] })
    } catch { toast.error('Action failed.') }
    finally   { setReviewingId(null) }
  }

  const firstName   = user?.full_name?.split(' ')[0] ?? 'Lecturer'
  const pendingCnt  = data?.count ?? 0
  const approvedCnt = approvedData?.count ?? 0
  const accessCnt   = accessRequests?.length ?? 0

  return (
    <PageShell title="Lecturer dashboard" subtitle="Review and approve student project submissions.">
      <div className="grid gap-6">

        {/* Greeting */}
        <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-sky-600 to-indigo-500 px-6 py-5 text-white shadow-md shadow-sky-200/50">
          <div>
            <p className="text-sm font-medium text-sky-100">{hour()},</p>
            <p className="mt-0.5 text-xl font-bold">{firstName} 📋</p>
          </div>
          <Link to="/search"
            className="inline-flex items-center gap-2 rounded-xl bg-white/20 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/30">
            <Search size={14} /> Browse projects
          </Link>
        </div>

        {/* Stats */}
        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard icon={<ClipboardList size={20} className="text-indigo-600" />}
            accent="bg-indigo-50" border="border-indigo-400" label="Pending reviews" value={pendingCnt} />
          <StatCard icon={<BadgeCheck size={20} className="text-emerald-600" />}
            accent="bg-emerald-50" border="border-emerald-400" label="Total approved" value={approvedCnt} />
          <StatCard icon={<KeyRound size={20} className="text-violet-600" />}
            accent="bg-violet-50" border="border-violet-400" label="Source code requests" value={accessCnt} />
        </div>

        {/* Source code access requests */}
        {accessCnt > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Source code access requests</h2>
                <p className="text-xs text-slate-500 mt-0.5">Students requesting permission to access source code.</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700">
                <KeyRound size={12} /> {accessCnt} pending
              </span>
            </div>
            <div className="p-4 space-y-3">
              {accessRequests?.map(req => (
                <div key={req.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <User size={13} className="text-slate-400" />
                        <p className="text-sm font-semibold text-slate-900">{req.user?.full_name}</p>
                        <span className="text-xs text-slate-400">{req.user?.email}</span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Project: <span className="font-medium text-slate-700">{req.project?.title}</span>
                      </p>
                      {req.message && (
                        <p className="mt-1 text-xs text-slate-600 italic">"{req.message}"</p>
                      )}
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => handleAccessReview(req.id, 'approve')}
                        disabled={reviewingId === req.id}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60">
                        <CheckCircle size={12} /> Approve
                      </button>
                      <button
                        onClick={() => handleAccessReview(req.id, 'reject')}
                        disabled={reviewingId === req.id}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 disabled:opacity-60">
                        <XCircle size={12} /> Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Subscription requests (coordinators/admins only) */}
        {(user?.role === 'coordinator' || user?.role === 'admin') && subscriptions?.length > 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">External subscription requests</h2>
                <p className="text-xs text-slate-500 mt-0.5">External users requesting access to browse the repository.</p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
                <CreditCard size={12} /> {subscriptions.length} pending
              </span>
            </div>
            <div className="p-4 space-y-3">
              {subscriptions.map(sub => (
                <div key={sub.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <Globe size={13} className="text-slate-400" />
                        <p className="text-sm font-semibold text-slate-900">{sub.user?.full_name}</p>
                        <span className="text-xs text-slate-400">{sub.user?.email}</span>
                      </div>
                      <p className="text-xs text-slate-500">
                        Plan: <span className="font-medium text-slate-700 capitalize">{sub.plan}</span>
                      </p>
                      {sub.purpose && (
                        <p className="mt-1 text-xs text-slate-600 italic">"{sub.purpose}"</p>
                      )}
                    </div>
                    <div className="flex gap-2 shrink-0">
                      <button
                        onClick={() => handleSubReview(sub.id, 'approve')}
                        disabled={reviewingId === sub.id}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60">
                        <CheckCircle size={12} /> Approve
                      </button>
                      <button
                        onClick={() => handleSubReview(sub.id, 'reject')}
                        disabled={reviewingId === sub.id}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-semibold text-rose-600 transition hover:bg-rose-100 disabled:opacity-60">
                        <XCircle size={12} /> Reject
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Review queue */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Projects awaiting review</h2>
              <p className="text-xs text-slate-500 mt-0.5">Click a project to open and review it.</p>
            </div>
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${
              pendingCnt > 0 ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-emerald-700'
            }`}>
              <Inbox size={12} />
              {pendingCnt > 0 ? `${pendingCnt} pending` : 'All clear'}
            </span>
          </div>

          <div className="p-4">
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="animate-pulse rounded-xl border border-slate-100 bg-slate-50 p-5">
                    <div className="mb-2 h-5 w-2/3 rounded bg-slate-200" />
                    <div className="h-4 w-full rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ) : data?.results?.length ? (
              <div className="space-y-2">
                {data.results.map(project => (
                  <Link key={project.id} to={`/projects/${project.project_id}`}
                    className="group flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-indigo-200 hover:bg-indigo-50/30">
                    <div className="min-w-0 flex-1 pr-4">
                      <h3 className="line-clamp-1 text-sm font-semibold text-slate-900 transition-colors group-hover:text-indigo-700">
                        {project.title}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{project.abstract}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                        {project.category?.name && (
                          <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-600">{project.category.name}</span>
                        )}
                        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-600">{project.department}</span>
                        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 text-slate-600">{project.academic_year}</span>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold uppercase text-amber-700">{project.status}</span>
                      <span className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-400 transition group-hover:border-indigo-500 group-hover:bg-indigo-600 group-hover:text-white">
                        <ArrowRight size={13} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-14 text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50">
                  <CheckCircle size={24} className="text-emerald-500" />
                </div>
                <p className="font-semibold text-slate-700">All caught up!</p>
                <p className="mt-1 text-sm text-slate-500">No pending submissions at the moment.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  )
}
