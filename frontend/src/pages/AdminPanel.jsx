import { useQuery } from '@tanstack/react-query'
import { Users, ShieldCheck, ClipboardList, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'

const ROLE_STYLES = {
  admin:       'bg-rose-100   text-rose-700',
  lecturer:    'bg-sky-100    text-sky-700',
  coordinator: 'bg-violet-100 text-violet-700',
  student:     'bg-emerald-100 text-emerald-700',
}

const ROLE_BAR = {
  admin:       'bg-rose-400',
  lecturer:    'bg-sky-400',
  coordinator: 'bg-violet-400',
  student:     'bg-emerald-400',
}

const ROLE_AVATAR = {
  admin:       'from-rose-500 to-pink-600',
  lecturer:    'from-sky-500 to-blue-600',
  coordinator: 'from-violet-500 to-purple-600',
  student:     'from-emerald-500 to-teal-600',
}

function RoleRow({ role, count, total }) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0
  return (
    <div>
      <div className="mb-1 flex items-center justify-between">
        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${ROLE_STYLES[role] ?? 'bg-slate-100 text-slate-600'}`}>
          {role}
        </span>
        <span className="text-xs font-semibold text-slate-700">{count} <span className="font-normal text-slate-400">({pct}%)</span></span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full transition-all ${ROLE_BAR[role] ?? 'bg-slate-400'}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function hour() {
  const h = new Date().getHours()
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function AdminPanel() {
  const { user } = useAuth()
  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get('auth/users/').then(r => r.data.results),
  })

  const total = users?.length ?? 0
  const roles = ['student', 'lecturer', 'coordinator', 'admin']
  const firstName = user?.full_name?.split(' ')[0] ?? 'Admin'

  return (
    <PageShell
      title="Admin panel"
      subtitle="Manage users, roles, and repository activity."
    >
      <div className="grid gap-6">

        {/* ── Greeting ── */}
        <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-rose-500 to-pink-500 px-6 py-5 text-white shadow-md shadow-rose-200/50">
          <div>
            <p className="text-sm font-medium text-rose-100">{hour()},</p>
            <p className="mt-0.5 text-xl font-bold">{firstName} 🛡️</p>
          </div>
          <div className="text-right">
            <p className="text-2xl font-bold">{total}</p>
            <p className="text-xs text-rose-100">registered users</p>
          </div>
        </div>

        {/* ── Summary cards ── */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border-l-4 border-indigo-400 bg-white p-6 shadow-sm">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50">
              <ShieldCheck size={20} className="text-indigo-600" />
            </div>
            <p className="text-4xl font-bold text-slate-900">{total}</p>
            <p className="mt-1 text-sm text-slate-500">Total registered users</p>
          </div>

          <div className="rounded-2xl border-l-4 border-slate-300 bg-white p-6 shadow-sm">
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100">
              <Users size={20} className="text-slate-600" />
            </div>
            <p className="mb-4 text-sm font-semibold text-slate-700">Roles breakdown</p>
            <div className="space-y-3">
              {roles.map(role => (
                <RoleRow
                  key={role}
                  role={role}
                  count={users?.filter(u => u.role === role).length ?? 0}
                  total={total}
                />
              ))}
            </div>
          </div>
        </div>

        {/* ── User directory ── */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">User directory</h2>
              <p className="text-xs text-slate-500 mt-0.5">{total} user{total !== 1 ? 's' : ''} registered</p>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700">
              <ClipboardList size={12} />
              All users
            </div>
          </div>

          <div className="p-4">
            {isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="animate-pulse flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-slate-200" />
                      <div className="space-y-1.5">
                        <div className="h-4 w-36 rounded bg-slate-200" />
                        <div className="h-3 w-48 rounded bg-slate-100" />
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <div className="h-5 w-16 rounded-full bg-slate-200" />
                      <div className="h-5 w-24 rounded-full bg-slate-200" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                {users?.map(u => {
                  const avatarClass = ROLE_AVATAR[u.role] ?? 'from-slate-400 to-slate-500'
                  const roleClass   = ROLE_STYLES[u.role] ?? 'bg-slate-100 text-slate-600'
                  const initials    = u.full_name?.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() ?? 'U'
                  return (
                    <div
                      key={u.id}
                      className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-slate-200 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${avatarClass} text-xs font-bold text-white`}>
                          {initials}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{u.full_name}</p>
                          <p className="text-xs text-slate-500">
                            {u.email}
                            {u.registration_number ? ` · ${u.registration_number}` : ''}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 sm:items-center">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${roleClass}`}>
                          {u.role}
                        </span>
                        {u.department && (
                          <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs text-slate-600">
                            {u.department}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  )
}
