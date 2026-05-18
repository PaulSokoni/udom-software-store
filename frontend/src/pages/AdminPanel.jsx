import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useQuery, useQueryClient, useMutation } from '@tanstack/react-query'
import { Users, ShieldCheck, UserPlus, X, Eye, EyeOff, Pencil, Trash2, Package, CheckCircle2, XCircle, ExternalLink, Clock, ShieldAlert } from 'lucide-react'
import { toast } from 'react-toastify'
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

const inputCls = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100'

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

const EMPTY_FORM = {
  full_name: '', registration_number: '', email: '',
  department: '', phone: '', role: 'student', password: '', password2: '',
}

// ── Create User Modal ─────────────────────────────────────────────────────────
function CreateUserModal({ onClose, onCreated }) {
  const [form, setForm]       = useState(EMPTY_FORM)
  const [showPwd, setShowPwd] = useState(false)
  const [saving, setSaving]   = useState(false)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password !== form.password2) { toast.error('Passwords do not match.'); return }
    if (form.password.length < 8)         { toast.error('Password must be at least 8 characters.'); return }
    setSaving(true)
    try {
      const { data } = await api.post('auth/users/', form)
      toast.success(`Account created for ${data.user.full_name}.`)
      onCreated(); onClose()
    } catch (err) {
      const d = err.response?.data
      toast.error(Object.values(d ?? {}).flat().filter(Boolean)[0] || 'Failed to create account.')
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <h2 className="text-base font-semibold text-slate-900">Create account</h2>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Full name *</label>
              <input value={form.full_name} onChange={e => set('full_name', e.target.value)} required placeholder="e.g. John Doe" className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Registration number *</label>
              <input value={form.registration_number} onChange={e => set('registration_number', e.target.value)} required placeholder="T/UDOM/2024/001" className={inputCls} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Email address *</label>
              <input value={form.email} onChange={e => set('email', e.target.value)} required type="email" placeholder="name@udom.ac.tz" className={inputCls} />
              <p className="mt-1 text-xs text-slate-400">Use @udom.ac.tz or @students.udom.ac.tz</p>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Role *</label>
              <select value={form.role} onChange={e => set('role', e.target.value)} className={inputCls}>
                <option value="student">Student</option>
                <option value="lecturer">Lecturer</option>
                <option value="coordinator">Coordinator</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Department</label>
              <input value={form.department} onChange={e => set('department', e.target.value)} placeholder="e.g. Computer Science" className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Phone</label>
              <input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+255 7XX XXX XXX" className={inputCls} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Password *</label>
              <div className="relative">
                <input value={form.password} onChange={e => set('password', e.target.value)} required type={showPwd ? 'text' : 'password'} placeholder="Min. 8 characters" className={inputCls + ' pr-10'} />
                <button type="button" onClick={() => setShowPwd(p => !p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Confirm password *</label>
              <input value={form.password2} onChange={e => set('password2', e.target.value)} required type={showPwd ? 'text' : 'password'} placeholder="Repeat password" className={inputCls} />
            </div>
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              <UserPlus size={15} />{saving ? 'Creating…' : 'Create account'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Edit User Modal ───────────────────────────────────────────────────────────
function EditUserModal({ user: target, onClose, onSaved, isSuperAdmin }) {
  const [form, setForm] = useState({
    full_name:           target.full_name   ?? '',
    registration_number: target.registration_number ?? '',
    department:          target.department  ?? '',
    phone:               target.phone       ?? '',
    role:                target.role        ?? 'student',
  })
  const [saving, setSaving] = useState(false)
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.patch(`auth/users/${target.id}/`, form)
      toast.success(`${form.full_name} updated successfully.`)
      onSaved(); onClose()
    } catch (err) {
      const d = err.response?.data
      toast.error(Object.values(d ?? {}).flat().filter(Boolean)[0] || 'Failed to update user.')
    } finally { setSaving(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Edit user</h2>
            <p className="text-xs text-slate-500">{target.email}</p>
          </div>
          <button onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Full name *</label>
              <input value={form.full_name} onChange={e => set('full_name', e.target.value)} required className={inputCls} />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Registration number *</label>
              <input value={form.registration_number} onChange={e => set('registration_number', e.target.value)} required className={inputCls} />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Role *</label>
              <select value={form.role} onChange={e => set('role', e.target.value)} className={inputCls}>
                <option value="student">Student</option>
                <option value="lecturer">Lecturer</option>
                <option value="coordinator">Coordinator</option>
                {isSuperAdmin && <option value="admin">Admin</option>}
              </select>
              {!isSuperAdmin && form.role === 'admin' && (
                <p className="mt-1 text-xs text-slate-400">Admin role can only be changed by the super admin.</p>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600">Department</label>
              <input value={form.department} onChange={e => set('department', e.target.value)} placeholder="e.g. Computer Science" className={inputCls} />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-600">Phone</label>
            <input value={form.phone} onChange={e => set('phone', e.target.value)} placeholder="+255 7XX XXX XXX" className={inputCls} />
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
            <button type="submit" disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
              <Pencil size={15} />{saving ? 'Saving…' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ── Delete Confirm Modal ──────────────────────────────────────────────────────
function DeleteConfirmModal({ user: target, onClose, onDeleted }) {
  const [deleting, setDeleting] = useState(false)

  const handleDelete = async () => {
    setDeleting(true)
    try {
      await api.delete(`auth/users/${target.id}/`)
      toast.success(`${target.full_name} has been deleted.`)
      onDeleted(); onClose()
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to delete user.'
      toast.error(msg)
    } finally { setDeleting(false) }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl">
        <div className="p-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100">
            <Trash2 size={24} className="text-rose-600" />
          </div>
          <h2 className="text-base font-semibold text-slate-900">Delete user?</h2>
          <p className="mt-1 text-sm text-slate-500">
            This will permanently delete <span className="font-semibold text-slate-800">{target.full_name}</span> ({target.email}). This action cannot be undone.
          </p>
          <div className="mt-6 flex gap-3">
            <button onClick={onClose} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
            <button onClick={handleDelete} disabled={deleting} className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-rose-600 py-2.5 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-60">
              <Trash2 size={14} />{deleting ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── Main AdminPanel ───────────────────────────────────────────────────────────
export default function AdminPanel() {
  const { user } = useAuth()
  const isSuperAdmin = user?.is_superuser === true
  const queryClient = useQueryClient()
  const [showCreate, setShowCreate] = useState(false)
  const [editTarget, setEditTarget] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [promoteTarget, setPromoteTarget] = useState(null)
  const [search, setSearch] = useState('')

  const { data: users, isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => api.get('auth/users/').then(r => r.data.results ?? r.data),
  })

  const refresh      = () => queryClient.invalidateQueries({ queryKey: ['users'] })
  const refreshApps  = () => queryClient.invalidateQueries({ queryKey: ['pendingApps'] })

  const { mutate: promoteToAdmin, isPending: promoting } = useMutation({
    mutationFn: (targetUser) => api.patch(`auth/users/${targetUser.id}/`, { role: 'admin' }),
    onSuccess: (_, targetUser) => {
      toast.success(`${targetUser.full_name} has been promoted to admin.`)
      setPromoteTarget(null)
      refresh()
    },
    onError: (err) => {
      toast.error(err.response?.data?.error || 'Failed to promote user.')
      setPromoteTarget(null)
    },
  })

  const { data: pendingApps, isLoading: appsLoading } = useQuery({
    queryKey: ['pendingApps'],
    queryFn:  () => api.get('store/?status=pending').then(r => r.data.results ?? r.data),
  })

  const reviewApp = async (slug, newStatus) => {
    try {
      await api.patch(`store/${slug}/review/`, { status: newStatus })
      toast.success(`App ${newStatus === 'approved' ? 'approved' : 'rejected'} successfully.`)
      refreshApps()
    } catch {
      toast.error('Failed to update app status.')
    }
  }

  const total     = users?.length ?? 0
  const roles     = ['student', 'lecturer', 'coordinator', 'admin']
  const firstName = user?.full_name?.split(' ')[0] ?? 'Admin'

  const filtered = users?.filter(u =>
    !search ||
    u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
    u.email?.toLowerCase().includes(search.toLowerCase()) ||
    u.registration_number?.toLowerCase().includes(search.toLowerCase())
  ) ?? []

  return (
    <PageShell
      title="Admin panel"
      subtitle="Manage users, roles, and repository activity."
      actions={[{ label: 'Create user', onClick: () => setShowCreate(true), icon: <UserPlus size={15} /> }]}
    >
      {showCreate    && <CreateUserModal  onClose={() => setShowCreate(false)}   onCreated={refresh} />}
      {editTarget    && <EditUserModal    user={editTarget}   onClose={() => setEditTarget(null)}   onSaved={refresh} isSuperAdmin={isSuperAdmin} />}
      {deleteTarget  && <DeleteConfirmModal user={deleteTarget} onClose={() => setDeleteTarget(null)} onDeleted={refresh} />}

      {/* Promote confirmation overlay */}
      {promoteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white shadow-2xl">
            <div className="p-6 text-center">
              <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-100">
                <ShieldAlert size={24} className="text-violet-600" />
              </div>
              <h2 className="text-base font-semibold text-slate-900">Promote to Admin?</h2>
              <p className="mt-1 text-sm text-slate-500">
                <span className="font-semibold text-slate-800">{promoteTarget.full_name}</span> will be given full admin access to this system.
              </p>
              <div className="mt-6 flex gap-3">
                <button onClick={() => setPromoteTarget(null)} className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50">Cancel</button>
                <button
                  onClick={() => promoteToAdmin(promoteTarget)}
                  disabled={promoting}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 py-2.5 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-60"
                >
                  <ShieldAlert size={14} />{promoting ? 'Promoting…' : 'Confirm'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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

        {/* ── Pending store apps ── */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-50">
                <Package size={18} className="text-violet-600" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-slate-900">Store Apps — Pending Review</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {pendingApps?.length ?? 0} app{(pendingApps?.length ?? 0) !== 1 ? 's' : ''} awaiting approval
                </p>
              </div>
            </div>
            <Link to="/store" className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 transition">
              View Store →
            </Link>
          </div>

          <div className="p-4">
            {appsLoading ? (
              <div className="space-y-3">
                {[1,2].map(i => (
                  <div key={i} className="animate-pulse flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4">
                    <div className="h-10 w-10 rounded-xl bg-slate-200 shrink-0" />
                    <div className="flex-1 space-y-1.5">
                      <div className="h-4 w-40 rounded bg-slate-200" />
                      <div className="h-3 w-64 rounded bg-slate-100" />
                    </div>
                  </div>
                ))}
              </div>
            ) : pendingApps?.length === 0 ? (
              <div className="flex items-center gap-3 py-6 text-center justify-center text-sm text-slate-400">
                <CheckCircle2 size={16} className="text-emerald-400" /> All apps reviewed — nothing pending.
              </div>
            ) : (
              <div className="space-y-2">
                {pendingApps.map(app => (
                  <div key={app.id} className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-100 text-violet-600">
                        <Package size={18} />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{app.name}</p>
                        <p className="text-xs text-slate-500 line-clamp-1">{app.short_description}</p>
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                            <Clock size={9} /> Pending
                          </span>
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] text-slate-600 capitalize">{app.platform?.replace('_',' ')}</span>
                          <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] text-slate-600">by {app.submitted_by_name}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link to={`/store/${app.slug}`} target="_blank"
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-indigo-600 transition"
                        title="Preview app">
                        <ExternalLink size={13} />
                      </Link>
                      <button onClick={() => reviewApp(app.slug, 'rejected')}
                        className="flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition">
                        <XCircle size={13} /> Reject
                      </button>
                      <button onClick={() => reviewApp(app.slug, 'approved')}
                        className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 transition">
                        <CheckCircle2 size={13} /> Approve
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── User directory ── */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-100 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">User directory</h2>
              <p className="text-xs text-slate-500 mt-0.5">{total} user{total !== 1 ? 's' : ''} registered</p>
            </div>
            <div className="flex items-center gap-3">
              <input
                type="text"
                placeholder="Search name, email, reg no…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-56 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
              />
              <button
                onClick={() => setShowCreate(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
              >
                <UserPlus size={13} /> Create user
              </button>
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
                      <div className="h-8 w-8 rounded-xl bg-slate-200" />
                      <div className="h-8 w-8 rounded-xl bg-slate-200" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filtered.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">No users found.</p>
            ) : (
              <div className="space-y-2">
                {filtered.map(u => {
                  const avatarClass  = ROLE_AVATAR[u.role] ?? 'from-slate-400 to-slate-500'
                  const roleClass    = ROLE_STYLES[u.role] ?? 'bg-slate-100 text-slate-600'
                  const initials     = u.full_name?.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase() ?? 'U'
                  const isSelf       = u.id === user?.id
                  return (
                    <div
                      key={u.id}
                      className="flex flex-col gap-3 rounded-xl border border-slate-100 bg-slate-50 p-4 transition hover:border-slate-200 sm:flex-row sm:items-center sm:justify-between"
                    >
                      {/* Avatar + info */}
                      <div className="flex items-center gap-3">
                        <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br ${avatarClass} text-xs font-bold text-white`}>
                          {initials}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">
                            {u.full_name}
                            {isSelf && <span className="ml-2 text-[10px] font-normal text-slate-400">(you)</span>}
                          </p>
                          <p className="text-xs text-slate-500">
                            {u.email}{u.registration_number ? ` · ${u.registration_number}` : ''}
                          </p>
                        </div>
                      </div>

                      {/* Badges + actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${roleClass}`}>
                          {u.role}
                        </span>
                        {u.department && (
                          <span className="inline-flex rounded-full bg-slate-200 px-2.5 py-0.5 text-xs text-slate-600">
                            {u.department}
                          </span>
                        )}
                        {u.is_external && (
                          <span className="inline-flex rounded-full bg-amber-100 px-2.5 py-0.5 text-xs text-amber-700">
                            External
                          </span>
                        )}

                        {/* Promote to Admin — super admin only, coordinators only */}
                        {isSuperAdmin && u.role === 'coordinator' && (
                          <button
                            onClick={() => setPromoteTarget(u)}
                            className="ml-1 flex items-center gap-1.5 rounded-xl border border-violet-200 bg-violet-50 px-3 h-8 text-xs font-semibold text-violet-700 transition hover:bg-violet-100"
                            title="Promote to admin"
                          >
                            <ShieldAlert size={12} /> Make Admin
                          </button>
                        )}

                        {/* Edit button */}
                        <button
                          onClick={() => setEditTarget(u)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                          title="Edit user"
                        >
                          <Pencil size={13} />
                        </button>

                        {/* Delete button — disabled for self */}
                        <button
                          onClick={() => !isSelf && setDeleteTarget(u)}
                          disabled={isSelf}
                          className={`flex h-8 w-8 items-center justify-center rounded-xl border transition ${
                            isSelf
                              ? 'border-slate-100 bg-slate-50 text-slate-300 cursor-not-allowed'
                              : 'border-slate-200 bg-white text-slate-500 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-600'
                          }`}
                          title={isSelf ? 'Cannot delete your own account' : 'Delete user'}
                        >
                          <Trash2 size={13} />
                        </button>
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
