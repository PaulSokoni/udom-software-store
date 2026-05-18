import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { toast } from 'react-toastify'
import { useQuery } from '@tanstack/react-query'
import {
  Upload, FileText, X, PlusCircle, BookOpen, Star, CheckCircle, GitBranch, Copy, ArrowRight,
} from 'lucide-react'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import Header from '../components/Header'
import Footer from '../components/Footer'

const schema = yup.object({
  title:         yup.string().required('Title is required'),
  abstract:      yup.string().required('Abstract is required'),
  keywords:      yup.string().required('Keywords are required'),
  department:    yup.string().required('Department is required'),
  course_code:   yup.string(),
  academic_year: yup.string().required('Academic year is required'),
  category_id:   yup.number().typeError('Category is required').required('Category is required'),
  supervisor_id: yup.string().transform(v => v || undefined),
})

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 px-4 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100'

const FILE_TYPE_OPTIONS = [
  { value: 'report',        label: 'Final Report' },
  { value: 'source_code',   label: 'Source Code' },
  { value: 'documentation', label: 'Documentation' },
  { value: 'proposal',      label: 'Proposal' },
  { value: 'apk',           label: 'APK' },
  { value: 'other',         label: 'Other' },
]

const FILE_TYPE_COLORS = {
  report:        'bg-indigo-50 text-indigo-700',
  source_code:   'bg-violet-50 text-violet-700',
  documentation: 'bg-sky-50 text-sky-700',
  proposal:      'bg-amber-50 text-amber-700',
  apk:           'bg-emerald-50 text-emerald-700',
  other:         'bg-slate-100 text-slate-600',
}

function FieldError({ message }) {
  if (!message) return null
  return <p className="mt-1.5 text-xs text-rose-500">{message}</p>
}

function copyText(text) {
  navigator.clipboard?.writeText(text)
  toast.success('Copied to clipboard!')
}

function GitInstructions({ project }) {
  const pushUrl  = project.git_push_url  || project.gitea_repo_url
  const cloneUrl = project.gitea_repo_url

  const commands = pushUrl
    ? [
        'cd your-project-folder',
        'git init',
        'git add .',
        'git commit -m "Initial commit"',
        `git remote add origin ${pushUrl}`,
        'git push -u origin main',
      ].join('\n')
    : null

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-indigo-50 flex flex-col">
      <Header />
      <div className="flex-1 flex items-center justify-center py-10 px-4">
        <div className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl shadow-indigo-100/60 p-10">

          <div className="mb-8 flex flex-col items-center text-center">
            <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-emerald-50">
              <CheckCircle size={40} className="text-emerald-500" />
            </div>
            <h1 className="text-2xl font-bold text-slate-900">Project submitted!</h1>
            <p className="mt-1 text-sm text-slate-500">
              <span className="font-semibold text-indigo-600">{project.project_id}</span> is pending review by a lecturer.
            </p>
          </div>

          {pushUrl ? (
            <>
              <div className="mb-6 rounded-2xl border border-indigo-100 bg-indigo-50 px-5 py-4">
                <div className="mb-2 flex items-center gap-2">
                  <GitBranch size={16} className="text-indigo-600" />
                  <p className="text-sm font-semibold text-indigo-700">Source-code repository created</p>
                </div>
                <p className="break-all text-xs text-slate-600">{cloneUrl}</p>
              </div>

              <div className="mb-2 flex items-center justify-between">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Push your source code</p>
                <button
                  onClick={() => copyText(commands)}
                  className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-200 transition"
                >
                  <Copy size={12} /> Copy all
                </button>
              </div>
              <pre className="overflow-x-auto rounded-xl bg-slate-900 p-5 text-xs leading-6 text-emerald-300">
                {commands}
              </pre>
              <p className="mt-3 text-[11px] text-slate-400">
                Run these commands inside your project's source-code folder. The repository is private — only visible on your Gitea server.
              </p>
            </>
          ) : (
            <div className="rounded-2xl border border-amber-100 bg-amber-50 px-5 py-4 text-sm text-amber-700">
              Gitea is not configured yet. Ask your administrator to set the <code className="rounded bg-amber-100 px-1">GITEA_ADMIN_TOKEN</code> in the backend .env, and a repository will be created automatically on the next submission.
            </div>
          )}

          <div className="mt-8 flex gap-3">
            <button
              onClick={() => window.location.reload()}
              className="flex-1 rounded-xl border border-slate-200 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50 transition"
            >
              Submit another
            </button>
            <a
              href="/dashboard"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition"
            >
              Go to dashboard <ArrowRight size={15} />
            </a>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  )
}

export default function ProjectUpload() {
  const { user }  = useAuth()
  const [files, setFiles]         = useState([])
  const [fileType, setFileType]   = useState('report')
  const [submitted, setSubmitted] = useState(null)

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: () => api.get('projects/categories/').then(r => r.data.results ?? r.data),
  })

  const { data: lecturers } = useQuery({
    queryKey: ['lecturers'],
    queryFn: () => api.get('auth/users/?role=lecturer').then(r => r.data.results),
  })

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(schema),
  })

  const onSubmit = async (data) => {
    try {
      const { data: project } = await api.post('projects/', {
        ...data,
        author_ids: user.role === 'student' ? [user.id] : [],
      })
      for (const f of files) {
        const fd = new FormData()
        fd.append('file', f.file)
        fd.append('file_type', f.type)
        await api.post(`projects/${project.project_id}/files/`, fd)
      }
      setSubmitted(project)
    } catch (err) {
      const d = err.response?.data
      const msg = !d
        ? 'Upload failed.'
        : Object.values(d).flat().find(m => typeof m === 'string') ?? 'Upload failed.'
      toast.error(msg)
    }
  }

  if (submitted) return <GitInstructions project={submitted} />

  const handleFileAdd = (e) => {
    const file = e.target.files[0]
    if (file) setFiles(prev => [...prev, { file, type: fileType, name: file.name }])
    e.target.value = ''
  }

  const removeFile = (i) => setFiles(prev => prev.filter((_, idx) => idx !== i))

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-indigo-50 flex flex-col">
      <Header />

      <div className="flex-1 flex items-start justify-center py-10 px-4">
        <div className="w-full max-w-6xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-indigo-100/60 sm:grid sm:grid-cols-[1fr_1.6fr]">

          {/* ── Left panel ── */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-sky-500 px-8 py-10 text-white sm:px-10">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-20 -left-8  h-56 w-56 rounded-full bg-sky-400/20 blur-3xl" />

            <div className="relative">
              <div className="mb-6 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                  <BookOpen size={24} />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/70">UDOM e-Store</p>
                  <p className="text-lg font-semibold leading-tight">Project Repository</p>
                </div>
              </div>

              <h2 className="text-2xl font-bold leading-snug sm:text-3xl">
                Share your research<br />with the community
              </h2>
              <p className="mt-3 text-sm leading-7 text-white/75">
                Submit your final-year project for review and make it accessible to the entire UDOM academic community.
              </p>

              <div className="mt-8 space-y-3">
                {[
                  'Fill in your project title and details',
                  'Attach your report and source files',
                  'Select a supervisor for review',
                  'Track approval from your dashboard',
                ].map(item => (
                  <div key={item} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3">
                    <Star size={15} className="shrink-0 fill-yellow-300 text-yellow-300" />
                    <p className="text-sm text-white/90">{item}</p>
                  </div>
                ))}
              </div>

              <div className="mt-8 rounded-2xl bg-white/10 px-5 py-4">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-white/60">After submission</p>
                <div className="flex items-start gap-2">
                  <CheckCircle size={14} className="mt-0.5 shrink-0 text-emerald-300" />
                  <p className="text-xs leading-5 text-white/80">
                    Your project will be reviewed by a lecturer. Track approval status from your student dashboard.
                  </p>
                </div>
              </div>
            </div>

            <p className="relative mt-10 text-xs text-white/50">
              University of Dodoma &bull; Dodoma, Tanzania
            </p>
          </div>

          {/* ── Right panel (form) ── */}
          <div className="px-8 py-10 sm:px-10">

            <div className="mb-7">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-indigo-600">New submission</p>
              <h1 className="mt-1.5 text-2xl font-bold text-slate-900">Upload your project</h1>
              <p className="mt-1 text-sm text-slate-500">Complete all required fields and attach your project files.</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

              {/* ── Project info ── */}
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-indigo-500">Project info</p>
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Project title</label>
                    <input {...register('title')} type="text" placeholder="Enter the full project title" className={inputClass} />
                    <FieldError message={errors.title?.message} />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Department</label>
                      <input {...register('department')} type="text" placeholder="e.g. Computer Science" className={inputClass} />
                      <FieldError message={errors.department?.message} />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">
                        Course code <span className="font-normal text-slate-400">(optional)</span>
                      </label>
                      <input {...register('course_code')} type="text" placeholder="e.g. CS401" className={inputClass} />
                      <FieldError message={errors.course_code?.message} />
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Academic year</label>
                      <input {...register('academic_year')} type="text" placeholder="e.g. 2023/2024" className={inputClass} />
                      <FieldError message={errors.academic_year?.message} />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-sm font-medium text-slate-700">Category</label>
                      <select {...register('category_id')} className={inputClass}>
                        <option value="">Select category</option>
                        {categories?.map(cat => (
                          <option key={cat.id} value={cat.id}>{cat.name}</option>
                        ))}
                      </select>
                      <FieldError message={errors.category_id?.message} />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      Supervisor <span className="font-normal text-slate-400">(optional)</span>
                    </label>
                    <select {...register('supervisor_id')} className={inputClass}>
                      <option value="">Select supervisor</option>
                      {lecturers?.map(lec => (
                        <option key={lec.id} value={lec.id}>{lec.full_name}</option>
                      ))}
                    </select>
                    <FieldError message={errors.supervisor_id?.message} />
                  </div>
                </div>
              </div>

              {/* ── Content ── */}
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-indigo-500">Content</p>
                <div className="space-y-4">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Keywords</label>
                    <input
                      {...register('keywords')}
                      type="text"
                      placeholder="Comma-separated: machine learning, IoT, mobile app…"
                      className={inputClass}
                    />
                    <FieldError message={errors.keywords?.message} />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Abstract</label>
                    <textarea
                      {...register('abstract')}
                      rows={4}
                      placeholder="Brief description of the project, objectives, and outcomes…"
                      className={`${inputClass} resize-none`}
                    />
                    <FieldError message={errors.abstract?.message} />
                  </div>
                </div>
              </div>

              {/* ── Files ── */}
              <div>
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-indigo-500">
                  Files <span className="normal-case font-normal text-slate-400 tracking-normal">(optional)</span>
                </p>

                <div className="mb-3 flex flex-wrap items-end gap-3">
                  <div className="flex-1 min-w-36">
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">File type</label>
                    <select value={fileType} onChange={e => setFileType(e.target.value)} className={inputClass}>
                      {FILE_TYPE_OPTIONS.map(o => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <input type="file" onChange={handleFileAdd} className="hidden" id="file-upload" />
                    <label
                      htmlFor="file-upload"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
                    >
                      <PlusCircle size={15} />
                      Add file
                    </label>
                  </div>
                </div>

                {files.length > 0 ? (
                  <div className="space-y-2">
                    {files.map((f, i) => {
                      const colorClass = FILE_TYPE_COLORS[f.type] ?? FILE_TYPE_COLORS.other
                      return (
                        <div key={i} className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${colorClass}`}>
                              <FileText size={14} />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-slate-800">{f.name}</p>
                              <p className="text-xs capitalize text-slate-500">{f.type.replace('_', ' ')}</p>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeFile(i)}
                            className="ml-3 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 py-7 text-center text-sm text-slate-400">
                    No files added yet — select a type and click Add file.
                  </div>
                )}
              </div>

              {/* ── Submit ── */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <Upload size={16} />
                {isSubmitting ? 'Submitting…' : 'Submit project'}
              </button>
            </form>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}
