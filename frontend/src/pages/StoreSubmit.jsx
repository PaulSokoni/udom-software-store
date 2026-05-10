import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  Upload, Package, ArrowLeft, Image, FileArchive,
  Globe, X, CheckCircle2,
} from 'lucide-react'
import { toast } from 'react-toastify'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'

const inputCls = 'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100'
const labelCls = 'mb-1.5 block text-xs font-medium text-slate-600'

const PLATFORMS = [
  { value: 'windows',       label: 'Windows' },
  { value: 'macos',         label: 'macOS' },
  { value: 'linux',         label: 'Linux' },
  { value: 'android',       label: 'Android' },
  { value: 'ios',           label: 'iOS' },
  { value: 'web',           label: 'Web Application' },
  { value: 'cross_platform',label: 'Cross Platform' },
  { value: 'other',         label: 'Other' },
]

const APP_TYPES = [
  { value: 'system',     label: 'System Software' },
  { value: 'web_app',    label: 'Web Application' },
  { value: 'mobile_app', label: 'Mobile Application' },
  { value: 'library',    label: 'Library / Framework' },
  { value: 'tool',       label: 'Tool & Utility' },
  { value: 'game',       label: 'Game' },
  { value: 'other',      label: 'Other' },
]

export default function StoreSubmit() {
  const { user }   = useAuth()
  const navigate   = useNavigate()
  const [saving, setSaving] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const [form, setForm] = useState({
    name: '', short_description: '', description: '',
    category: '', platform: 'cross_platform', app_type: 'other',
    version: '1.0.0', external_url: '', tags: '',
  })
  const [iconFile,     setIconFile]     = useState(null)
  const [downloadFile, setDownloadFile] = useState(null)

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }))

  const { data: categories } = useQuery({
    queryKey: ['storeCategories'],
    queryFn:  () => api.get('store/categories/').then(r => r.data),
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.name.trim())              { toast.error('App name is required.');           return }
    if (!form.short_description.trim()) { toast.error('Short description is required.');  return }
    if (!form.description.trim())       { toast.error('Full description is required.');   return }
    if (!downloadFile && !form.external_url.trim()) {
      toast.error('Provide either a download file or an external URL.'); return
    }

    setSaving(true)
    try {
      const fd = new FormData()
      Object.entries(form).forEach(([k, v]) => { if (v) fd.append(k, v) })
      if (iconFile)     fd.append('icon', iconFile)
      if (downloadFile) fd.append('download_file', downloadFile)

      await api.post('store/', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setSubmitted(true)
    } catch (err) {
      const d = err.response?.data
      const msg = Object.values(d ?? {}).flat().filter(Boolean)[0]
      toast.error(msg || 'Submission failed. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  if (submitted) {
    return (
      <PageShell title="App submitted" subtitle="Software Store">
        <div className="mx-auto max-w-md py-16 text-center">
          <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100">
            <CheckCircle2 size={32} className="text-emerald-600" />
          </div>
          <h2 className="text-xl font-bold text-slate-900">Submitted for review</h2>
          <p className="mt-2 text-sm text-slate-500">
            Your app has been submitted and is pending admin approval. It will appear in the store once approved.
          </p>
          <div className="mt-8 flex justify-center gap-3">
            <Link to="/store" className="rounded-2xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 transition">
              Back to Store
            </Link>
            <button onClick={() => setSubmitted(false)} className="rounded-2xl border border-slate-200 px-6 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition">
              Submit another
            </button>
          </div>
        </div>
      </PageShell>
    )
  }

  return (
    <PageShell title="Submit an app" subtitle="Add software to the UDOM Store — it will be reviewed by an admin before going live.">
      <div className="mx-auto max-w-2xl">
        <Link to="/store" className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-indigo-600 transition">
          <ArrowLeft size={14} /> Back to Store
        </Link>

        <form onSubmit={handleSubmit} className="space-y-6">

          {/* ── Basic info ── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">Basic Information</h2>
            <div className="space-y-4">
              <div>
                <label className={labelCls}>App name *</label>
                <input value={form.name} onChange={e => set('name', e.target.value)}
                  required placeholder="e.g. UDOM Attendance System" className={inputCls} />
              </div>

              <div>
                <label className={labelCls}>Short description * <span className="text-slate-400">(shown on cards, max 300 chars)</span></label>
                <input value={form.short_description} onChange={e => set('short_description', e.target.value)}
                  required maxLength={300} placeholder="One-line summary of what the app does"
                  className={inputCls} />
                <p className="mt-1 text-right text-[10px] text-slate-400">{form.short_description.length}/300</p>
              </div>

              <div>
                <label className={labelCls}>Full description *</label>
                <textarea value={form.description} onChange={e => set('description', e.target.value)}
                  required rows={5} placeholder="Describe features, requirements, how to install/use…"
                  className={inputCls + ' resize-none'} />
              </div>

              <div>
                <label className={labelCls}>Tags <span className="text-slate-400">(comma-separated)</span></label>
                <input value={form.tags} onChange={e => set('tags', e.target.value)}
                  placeholder="e.g. attendance, management, offline" className={inputCls} />
              </div>
            </div>
          </div>

          {/* ── Classification ── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-slate-900">Classification</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className={labelCls}>Category</label>
                <select value={form.category} onChange={e => set('category', e.target.value)} className={inputCls}>
                  <option value="">— Select category —</option>
                  {categories?.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className={labelCls}>Platform *</label>
                <select value={form.platform} onChange={e => set('platform', e.target.value)} className={inputCls}>
                  {PLATFORMS.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
                </select>
              </div>

              <div>
                <label className={labelCls}>App type *</label>
                <select value={form.app_type} onChange={e => set('app_type', e.target.value)} className={inputCls}>
                  {APP_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>

              <div>
                <label className={labelCls}>Version</label>
                <input value={form.version} onChange={e => set('version', e.target.value)}
                  placeholder="1.0.0" className={inputCls} />
              </div>
            </div>
          </div>

          {/* ── Files ── */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-1 text-sm font-semibold text-slate-900">App Icon</h2>
            <p className="mb-4 text-xs text-slate-400">PNG or JPG, recommended 512×512 px</p>

            <label className="flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-8 transition hover:border-indigo-300 hover:bg-indigo-50">
              {iconFile ? (
                <div className="flex items-center gap-3">
                  <img src={URL.createObjectURL(iconFile)} alt="icon preview" className="h-16 w-16 rounded-2xl object-cover shadow" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{iconFile.name}</p>
                    <p className="text-xs text-slate-400">{(iconFile.size / 1024).toFixed(1)} KB</p>
                  </div>
                  <button type="button" onClick={e => { e.preventDefault(); setIconFile(null) }} className="ml-2 text-slate-400 hover:text-rose-500">
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <Image size={28} className="text-slate-400" />
                  <div className="text-center">
                    <p className="text-sm font-medium text-slate-600">Click to upload icon</p>
                    <p className="text-xs text-slate-400">PNG, JPG up to 5 MB</p>
                  </div>
                </>
              )}
              <input type="file" accept="image/*" className="hidden"
                onChange={e => setIconFile(e.target.files[0] ?? null)} />
            </label>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-1 text-sm font-semibold text-slate-900">Download File or External URL</h2>
            <p className="mb-4 text-xs text-slate-400">Upload the installer/APK/ZIP, or provide an external download link. At least one is required.</p>

            {/* File upload */}
            <label className="mb-4 flex cursor-pointer flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-6 py-6 transition hover:border-indigo-300 hover:bg-indigo-50">
              {downloadFile ? (
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-100">
                    <FileArchive size={22} className="text-indigo-600" />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-slate-800">{downloadFile.name}</p>
                    <p className="text-xs text-slate-400">{(downloadFile.size / (1024*1024)).toFixed(2)} MB</p>
                  </div>
                  <button type="button" onClick={e => { e.preventDefault(); setDownloadFile(null) }} className="ml-2 text-slate-400 hover:text-rose-500">
                    <X size={16} />
                  </button>
                </div>
              ) : (
                <>
                  <Upload size={24} className="text-slate-400" />
                  <div className="text-center">
                    <p className="text-sm font-medium text-slate-600">Click to upload file</p>
                    <p className="text-xs text-slate-400">APK, EXE, ZIP, DMG, DEB, AppImage…</p>
                  </div>
                </>
              )}
              <input type="file" className="hidden"
                onChange={e => setDownloadFile(e.target.files[0] ?? null)} />
            </label>

            {/* OR divider */}
            <div className="flex items-center gap-3 my-2">
              <div className="flex-1 border-t border-slate-200" />
              <span className="text-xs text-slate-400 font-medium">OR</span>
              <div className="flex-1 border-t border-slate-200" />
            </div>

            {/* External URL */}
            <div className="mt-3">
              <label className={labelCls}><Globe size={12} className="inline mr-1" />External download / install URL</label>
              <input value={form.external_url} onChange={e => set('external_url', e.target.value)}
                type="url" placeholder="https://example.com/download" className={inputCls} />
              <p className="mt-1 text-xs text-slate-400">Use this for web apps, GitHub releases, or Play Store / App Store links.</p>
            </div>
          </div>

          {/* ── Submit ── */}
          <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <p className="text-sm font-medium text-slate-700">Ready to submit?</p>
              <p className="text-xs text-slate-400">Your app will be reviewed by an admin before it goes live.</p>
            </div>
            <div className="flex gap-3">
              <Link to="/store" className="rounded-xl border border-slate-200 px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 transition">
                Cancel
              </Link>
              <button type="submit" disabled={saving}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60 transition">
                <Package size={15} />
                {saving ? 'Submitting…' : 'Submit App'}
              </button>
            </div>
          </div>

        </form>
      </div>
    </PageShell>
  )
}
