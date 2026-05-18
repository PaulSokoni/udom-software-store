import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, Download, Eye, FileText, Calendar, Tag, User, Building2, Hash,
  CheckCircle, XCircle, Lock, KeyRound, Send, CreditCard, LogIn,
} from 'lucide-react'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'

const STATUS_STYLES = {
  approved: 'bg-emerald-100 text-emerald-700 ring-emerald-200',
  pending:  'bg-amber-100 text-amber-700 ring-amber-200',
  rejected: 'bg-rose-100 text-rose-700 ring-rose-200',
  draft:    'bg-slate-100 text-slate-600 ring-slate-200',
}

const FILE_TYPE_COLORS = {
  report:        'bg-indigo-50 text-indigo-700',
  source_code:   'bg-violet-50 text-violet-700',
  documentation: 'bg-sky-50 text-sky-700',
  proposal:      'bg-amber-50 text-amber-700',
  apk:           'bg-emerald-50 text-emerald-700',
  other:         'bg-slate-100 text-slate-600',
}

function MetaItem({ icon, label, value }) {
  if (!value) return null
  return (
    <div className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400">
        {icon}{label}
      </div>
      <p className="text-sm font-medium text-slate-800">{value}</p>
    </div>
  )
}

export default function ProjectDetail() {
  const { projectId } = useParams()
  const navigate      = useNavigate()
  const { user }      = useAuth()
  const queryClient   = useQueryClient()

  const [reviewAction, setReviewAction]       = useState('')
  const [reviewComment, setReviewComment]     = useState('')
  const [reviewing, setReviewing]             = useState(false)
  const [changingDecision, setChangingDecision] = useState(false)
  const [accessMsg, setAccessMsg]             = useState('')
  const [requestingAccess, setRequestingAccess] = useState(false)

  const canReview  = ['lecturer', 'coordinator', 'admin'].includes(user?.role)
  const isExternal = user?.is_external
  const isStaff    = ['lecturer', 'coordinator', 'admin'].includes(user?.role)

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', projectId],
    queryFn:  () => api.get(`projects/${projectId}/`).then(r => r.data),
  })

  const { data: myAccessRequests } = useQuery({
    queryKey: ['myAccessRequests'],
    queryFn:  () => api.get('projects/my-access-requests/').then(r => r.data.results ?? r.data),
    enabled:  !isExternal && !isStaff,
  })

  const accessRequestForThisProject = myAccessRequests?.find(r => r.project?.project_id === projectId)

  const handleReview = async () => {
    if (!reviewAction) { toast.error('Select approve or reject first.'); return }
    setReviewing(true)
    try {
      await api.patch(`projects/${projectId}/review/`, { action: reviewAction, comment: reviewComment })
      toast.success(`Project ${reviewAction === 'approve' ? 'approved' : 'rejected'}.`)
      setChangingDecision(false); setReviewAction(''); setReviewComment('')
      queryClient.invalidateQueries({ queryKey: ['project', projectId] })
      queryClient.invalidateQueries({ queryKey: ['pendingProjects'] })
    } catch { toast.error('Review failed. Please try again.') }
    finally   { setReviewing(false) }
  }

  const handleDownload = async (fileId, filename, fileType) => {
    if (!user) { navigate('/register'); return }
    if (fileType === 'source_code' && isExternal) {
      toast.error('Source code is available to UDOM students only.')
      return
    }
    try {
      const response = await api.get(`projects/${projectId}/files/${fileId}/`, { responseType: 'blob' })
      const url  = window.URL.createObjectURL(new Blob([response.data]))
      const link = document.createElement('a')
      link.href = url; link.setAttribute('download', filename)
      document.body.appendChild(link); link.click(); link.remove()
      toast.success('Download started')
    } catch (err) {
      const errData = err.response?.data
      if (errData?.error === 'source_code_locked') {
        toast.error('You need permission to access this source code.')
      } else if (errData?.error === 'subscription_required') {
        navigate('/subscribe')
      } else {
        toast.error('Download failed')
      }
    }
  }

  const handleRequestAccess = async () => {
    setRequestingAccess(true)
    try {
      await api.post(`projects/${projectId}/request-source-access/`, { message: accessMsg })
      toast.success('Access request sent! A lecturer will review it.')
      setAccessMsg('')
      queryClient.invalidateQueries({ queryKey: ['myAccessRequests'] })
    } catch { toast.error('Could not send request. Try again.') }
    finally   { setRequestingAccess(false) }
  }

  if (isLoading) {
    return (
      <PageShell>
        <div className="max-w-4xl mx-auto animate-pulse space-y-4">
          <div className="h-5 w-36 rounded bg-slate-200" />
          <div className="rounded-[1.5rem] border border-slate-200 bg-white p-8 space-y-6">
            <div className="h-8 w-3/4 rounded bg-slate-200" />
            <div className="grid md:grid-cols-3 gap-4">
              {[1,2,3].map(i => <div key={i} className="h-20 rounded-2xl bg-slate-100" />)}
            </div>
            <div className="space-y-2">
              {[1,2,3].map(i => <div key={i} className="h-4 rounded bg-slate-100" />)}
            </div>
          </div>
        </div>
      </PageShell>
    )
  }

  if (!project) {
    return (
      <PageShell>
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-100">
            <FileText size={28} className="text-slate-400" />
          </div>
          <h2 className="text-xl font-semibold text-slate-900">Project not found</h2>
          <p className="mt-2 text-sm text-slate-500">This project may have been removed or the link is incorrect.</p>
          <button onClick={() => navigate('/dashboard')}
            className="mt-6 rounded-2xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition">
            Back to dashboard
          </button>
        </div>
      </PageShell>
    )
  }

  const statusStyle = STATUS_STYLES[project.status] ?? STATUS_STYLES.draft

  return (
    <PageShell>
      <div className="max-w-4xl mx-auto">

        <button onClick={() => navigate(-1)}
          className="mb-6 inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50">
          <ArrowLeft size={16} /> Back
        </button>

        <div className="rounded-[1.5rem] border border-slate-200 bg-white shadow-sm overflow-hidden">

          {/* Header */}
          <div className="border-b border-slate-100 p-6 sm:p-8">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{project.title}</h1>
                <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                  <span className="flex items-center gap-1.5"><Calendar size={14} /> {project.academic_year}</span>
                  {project.category?.name && (
                    <span className="flex items-center gap-1.5"><Tag size={14} /> {project.category.name}</span>
                  )}
                  <span className="flex items-center gap-1.5"><Eye size={14} /> {project.view_count} views</span>
                  <span className="flex items-center gap-1.5"><Download size={14} /> {project.download_count} downloads</span>
                </div>
              </div>
              <span className={`inline-flex rounded-full px-4 py-1.5 text-xs font-semibold capitalize ring-1 ${statusStyle}`}>
                {project.status}
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-8">

            {/* Meta */}
            <div className="grid gap-3 sm:grid-cols-3">
              <MetaItem icon={<Building2 size={12} />} label="Department" value={project.department} />
              <MetaItem icon={<User size={12} />} label="Supervisor" value={project.supervisor?.full_name} />
              <MetaItem icon={<User size={12} />} label="Authors" value={project.authors?.map(a => a.full_name).join(', ')} />
              {project.course_code && <MetaItem icon={<Hash size={12} />} label="Course Code" value={project.course_code} />}
            </div>

            {/* Abstract */}
            <div>
              <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Abstract</h3>
              <p className="text-sm leading-7 text-slate-700">{project.abstract}</p>
            </div>

            {/* Keywords */}
            {project.keywords && (
              <div>
                <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">Keywords</h3>
                <div className="flex flex-wrap gap-2">
                  {project.keywords.split(',').map((kw, i) => (
                    <span key={i} className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
                      {kw.trim()}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Files */}
            {project.files?.length > 0 && (
              <div>
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">
                  Project files ({project.files.length})
                </h3>
                <div className="space-y-3">
                  {project.files.map(file => {
                    const typeStyle  = FILE_TYPE_COLORS[file.file_type] ?? FILE_TYPE_COLORS.other
                    const isSourceCode = file.file_type === 'source_code'
                    const staffAccess  = isStaff
                    const granted      = isSourceCode && !isExternal && accessRequestForThisProject?.status === 'approved'
                    const canDownload  = !isSourceCode || staffAccess || granted
                    const reqStatus    = isSourceCode && !isExternal && !isStaff
                      ? (accessRequestForThisProject?.status ?? null)
                      : null

                    return (
                      <div key={file.id}
                        className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 p-4">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${typeStyle}`}>
                            {isSourceCode && !canDownload ? <Lock size={16} /> : <FileText size={18} />}
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-medium text-slate-900 text-sm">{file.original_filename}</p>
                            <p className="text-xs text-slate-500 capitalize">
                              {file.file_type?.replace('_', ' ')} &bull; {(file.file_size / 1024 / 1024).toFixed(2)} MB
                            </p>
                          </div>
                        </div>

                        <div className="ml-4 shrink-0">
                          {!user ? (
                            <Link to="/register"
                              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700">
                              <LogIn size={14} /> Register to download
                            </Link>
                          ) : isExternal && user.subscription_status !== 'active' ? (
                            <Link to="/subscribe"
                              className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-600">
                              <CreditCard size={14} /> Subscribe to download
                            </Link>
                          ) : canDownload ? (
                            <button
                              onClick={() => handleDownload(file.id, file.original_filename, file.file_type)}
                              className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700">
                              <Download size={15} /> Download
                            </button>
                          ) : isExternal ? (
                            <span className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500">
                              <Lock size={12} /> Not available
                            </span>
                          ) : reqStatus === 'pending' ? (
                            <span className="inline-flex items-center gap-1.5 rounded-2xl bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-700">
                              <Send size={12} /> Request sent
                            </span>
                          ) : reqStatus === 'rejected' ? (
                            <span className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600">
                              <XCircle size={12} /> Rejected
                            </span>
                          ) : (
                            <button
                              onClick={() => document.getElementById('access-request-form')?.scrollIntoView({ behavior: 'smooth' })}
                              className="inline-flex items-center gap-2 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-2 text-sm font-semibold text-violet-700 transition hover:bg-violet-100">
                              <KeyRound size={14} /> Request access
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Source code access request form (internal students only) */}
            {!isExternal && !isStaff && project.files?.some(f => f.file_type === 'source_code') &&
              !accessRequestForThisProject && (
              <div id="access-request-form" className="rounded-2xl border border-violet-100 bg-violet-50 p-5">
                <div className="mb-3 flex items-center gap-2">
                  <KeyRound size={16} className="text-violet-600" />
                  <h3 className="text-sm font-semibold text-violet-800">Request source code access</h3>
                </div>
                <p className="mb-4 text-xs text-violet-700 leading-5">
                  Source code requires permission from a lecturer or coordinator. Explain your reason below.
                </p>
                <textarea
                  value={accessMsg}
                  onChange={e => setAccessMsg(e.target.value)}
                  rows={3}
                  placeholder="e.g. I need this for my final year project extension research…"
                  className="w-full resize-none rounded-xl border border-violet-200 bg-white px-4 py-3 text-sm text-slate-900 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100"
                />
                <button
                  onClick={handleRequestAccess}
                  disabled={requestingAccess}
                  className="mt-3 inline-flex items-center gap-2 rounded-xl bg-violet-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60">
                  <Send size={14} />
                  {requestingAccess ? 'Sending…' : 'Send request'}
                </button>
              </div>
            )}

            {/* ── Review panel (staff only) ── */}
            {canReview && (
              <div className="border-t border-slate-100 pt-8">
                <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">Review decision</h3>

                {project.status !== 'pending' && !changingDecision && (
                  <div className={`rounded-2xl border p-5 ${project.status === 'approved' ? 'border-emerald-100 bg-emerald-50' : 'border-rose-100 bg-rose-50'}`}>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {project.status === 'approved'
                          ? <CheckCircle size={16} className="text-emerald-600" />
                          : <XCircle size={16} className="text-rose-600" />}
                        <p className="text-sm font-semibold capitalize text-slate-800">
                          {project.status}{project.reviewed_by && ` · by ${project.reviewed_by.full_name}`}
                        </p>
                      </div>
                      <button onClick={() => setChangingDecision(true)}
                        className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition">
                        Change
                      </button>
                    </div>
                    {project.review_comment && (
                      <p className="mt-2 pl-6 text-sm text-slate-600">{project.review_comment}</p>
                    )}
                  </div>
                )}

                {(project.status === 'pending' || changingDecision) && (
                  <div className="space-y-4">
                    <div className="flex gap-3">
                      <button onClick={() => setReviewAction('approve')}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-semibold transition ${
                          reviewAction === 'approve' ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-emerald-300 hover:text-emerald-700'
                        }`}>
                        <CheckCircle size={15} /> Approve
                      </button>
                      <button onClick={() => setReviewAction('reject')}
                        className={`flex flex-1 items-center justify-center gap-2 rounded-2xl border py-3 text-sm font-semibold transition ${
                          reviewAction === 'reject' ? 'border-rose-500 bg-rose-50 text-rose-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-rose-300 hover:text-rose-700'
                        }`}>
                        <XCircle size={15} /> Reject
                      </button>
                    </div>
                    <textarea
                      value={reviewComment} onChange={e => setReviewComment(e.target.value)}
                      rows={3} placeholder="Add a comment for the student (optional)…"
                      className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
                    />
                    <div className="flex gap-3">
                      {changingDecision && (
                        <button onClick={() => { setChangingDecision(false); setReviewAction(''); setReviewComment('') }}
                          className="flex-1 rounded-2xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition">
                          Cancel
                        </button>
                      )}
                      <button onClick={handleReview} disabled={!reviewAction || reviewing}
                        className={`flex-1 rounded-2xl py-3 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
                          reviewAction === 'reject' ? 'bg-rose-600 hover:bg-rose-700'
                          : reviewAction === 'approve' ? 'bg-emerald-600 hover:bg-emerald-700'
                          : 'bg-slate-400'
                        }`}>
                        {reviewing ? 'Submitting…' : reviewAction
                          ? `${reviewAction === 'approve' ? 'Approve' : 'Reject'} project`
                          : 'Select a decision'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </PageShell>
  )
}
