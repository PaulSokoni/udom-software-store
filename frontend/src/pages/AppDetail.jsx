import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Download, Star, ArrowLeft, Package, Globe, Monitor, Smartphone,
  AppWindow, Code2, Wrench, Gamepad2, ShieldCheck, ExternalLink,
  CheckCircle2, Lock, CreditCard, ChevronRight, LogIn,
} from 'lucide-react'
import { toast } from 'react-toastify'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'
import Header from '../components/Header'
import Footer from '../components/Footer'

const PLATFORM_LABELS = {
  windows: 'Windows', macos: 'macOS', linux: 'Linux',
  android: 'Android', ios: 'iOS', web: 'Web App',
  cross_platform: 'Cross-platform', other: 'Other',
}

const TYPE_LABELS = {
  system: 'System Software', web_app: 'Web Application', mobile_app: 'Mobile App',
  library: 'Library / Framework', tool: 'Tool & Utility', game: 'Game', other: 'Other',
}

const CAT_COLORS = {
  slate: 'bg-slate-100 text-slate-700', sky: 'bg-sky-100 text-sky-700',
  emerald: 'bg-emerald-100 text-emerald-700', violet: 'bg-violet-100 text-violet-700',
  amber: 'bg-amber-100 text-amber-700', orange: 'bg-orange-100 text-orange-700',
  rose: 'bg-rose-100 text-rose-700', red: 'bg-red-100 text-red-700',
  indigo: 'bg-indigo-100 text-indigo-700',
}

function StarRating({ value, size = 14 }) {
  return (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => (
        <Star key={i} size={size}
          className={i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'} />
      ))}
    </span>
  )
}

function ReviewForm({ slug, onSubmitted }) {
  const [rating,  setRating]  = useState(0)
  const [comment, setComment] = useState('')
  const [saving,  setSaving]  = useState(false)
  const [hover,   setHover]   = useState(0)

  const submit = async (e) => {
    e.preventDefault()
    if (!rating) { toast.error('Please select a star rating.'); return }
    setSaving(true)
    try {
      await api.post(`store/${slug}/reviews/`, { rating, comment })
      toast.success('Review submitted!')
      setRating(0); setComment('')
      onSubmitted()
    } catch (err) {
      const d = err.response?.data
      toast.error(Object.values(d ?? {}).flat()[0] || 'Failed to submit review.')
    } finally { setSaving(false) }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <p className="mb-3 text-sm font-semibold text-slate-800">Write a review</p>
      <div className="mb-3 flex gap-1">
        {[1,2,3,4,5].map(i => (
          <button key={i} type="button" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(0)} onClick={() => setRating(i)}>
            <Star size={24} className={(hover || rating) >= i ? 'fill-amber-400 text-amber-400' : 'fill-slate-200 text-slate-200'} />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={e => setComment(e.target.value)}
        placeholder="Share your experience (optional)…"
        rows={3}
        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
      />
      <div className="mt-3 flex justify-end">
        <button type="submit" disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60">
          {saving ? 'Submitting…' : 'Submit review'}
        </button>
      </div>
    </form>
  )
}

// ── Main AppDetail ────────────────────────────────────────────────────────────
export default function AppDetail() {
  const { slug }     = useParams()
  const { user, loading } = useAuth()
  const navigate     = useNavigate()
  const queryClient  = useQueryClient()
  const [downloading, setDownloading] = useState(false)

  const { data: app, isLoading, error } = useQuery({
    queryKey: ['storeApp', slug],
    queryFn:  () => api.get(`store/${slug}/`).then(r => r.data),
  })

  const handleDownload = async () => {
    if (!user) { navigate('/register'); return }
    setDownloading(true)
    try {
      const { data } = await api.post(`store/${slug}/download/`)
      if (data.external) {
        window.open(data.download_url, '_blank', 'noopener')
      } else {
        const a = document.createElement('a')
        a.href = data.download_url
        a.download = app.name
        a.click()
      }
      toast.success('Download started!')
      queryClient.invalidateQueries({ queryKey: ['storeApp', slug] })
    } catch (err) {
      if (err.response?.status === 402) {
        toast.error('Subscription required. Please subscribe to download.')
        navigate('/subscribe')
      } else {
        toast.error(err.response?.data?.error || 'Download failed.')
      }
    } finally { setDownloading(false) }
  }

  const isBlocked = user?.is_external && user?.subscription_status !== 'active'

  const renderContent = () => {
    if (isLoading) return (
      <div className="animate-pulse space-y-4">
        <div className="h-32 rounded-2xl bg-slate-200" />
        <div className="h-64 rounded-2xl bg-slate-200" />
      </div>
    )
    if (error || !app) return (
      <div className="py-20 text-center">
        <p className="text-slate-500">App not found.</p>
        <Link to="/store" className="mt-4 inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-700">
          <ArrowLeft size={14} /> Back to Store
        </Link>
      </div>
    )

    const catCls  = CAT_COLORS[app.category_color] ?? CAT_COLORS.indigo

    return (
      <div className="space-y-6">
        {/* Back */}
        <Link to="/store" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-indigo-600 transition">
          <ArrowLeft size={14} /> Back to Store
        </Link>

        {/* ── App header card ── */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
            {/* Icon */}
            <div className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl ${catCls} shadow-sm`}>
              {app.icon_url
                ? <img src={app.icon_url} alt={app.name} className="h-16 w-16 rounded-xl object-cover" />
                : <Package size={36} />}
            </div>

            {/* Info */}
            <div className="flex-1">
              <div className="flex flex-wrap items-start gap-2">
                <h1 className="text-2xl font-bold text-slate-900">{app.name}</h1>
                {app.is_featured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-700">
                    <Star size={10} className="fill-amber-500 text-amber-500" /> Featured
                  </span>
                )}
              </div>
              <p className="mt-1 text-sm text-slate-500">{app.short_description}</p>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                {app.category_name && (
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${catCls}`}>{app.category_name}</span>
                )}
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                  {PLATFORM_LABELS[app.platform] ?? app.platform}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                  {TYPE_LABELS[app.app_type] ?? app.app_type}
                </span>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">v{app.version}</span>
              </div>

              <div className="mt-3 flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <StarRating value={app.rating_avg} />
                  <span className="text-sm font-semibold text-slate-700">{app.rating_avg > 0 ? app.rating_avg.toFixed(1) : 'No ratings'}</span>
                  {app.review_count > 0 && <span className="text-xs text-slate-400">({app.review_count} reviews)</span>}
                </div>
                <span className="flex items-center gap-1 text-sm text-slate-500">
                  <Download size={13} /> {app.download_count} downloads
                </span>
                {app.file_size_display && app.file_size_display !== '—' && (
                  <span className="text-sm text-slate-400">{app.file_size_display}</span>
                )}
              </div>
            </div>

            {/* Download button */}
            <div className="shrink-0">
              {!user ? (
                <button onClick={() => navigate('/register')}
                  className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700 transition shadow-md">
                  <LogIn size={15} /> Register to Download
                </button>
              ) : isBlocked ? (
                <div className="text-center">
                  <div className="mb-2 flex items-center gap-2 rounded-xl bg-amber-50 px-4 py-2.5 text-xs text-amber-700 border border-amber-200">
                    <Lock size={13} /> Subscription required
                  </div>
                  <Link to="/subscribe"
                    className="inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-600 transition">
                    <CreditCard size={14} /> Subscribe Now
                  </Link>
                </div>
              ) : (
                <button onClick={handleDownload} disabled={downloading}
                  className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-700 transition shadow-md disabled:opacity-60">
                  {app.external_url
                    ? <><ExternalLink size={15} />{downloading ? 'Opening…' : 'Open / Visit'}</>
                    : <><Download size={15} />{downloading ? 'Downloading…' : 'Download'}</>}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* ── Description + Reviews ── */}
          <div className="space-y-6 lg:col-span-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-3 text-base font-semibold text-slate-900">About this app</h2>
              <p className="whitespace-pre-wrap text-sm leading-7 text-slate-600">{app.description}</p>
              {app.tags && (
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {app.tags.split(',').map(t => t.trim()).filter(Boolean).map(tag => (
                    <span key={tag} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600">{tag}</span>
                  ))}
                </div>
              )}
            </div>

            {/* Reviews */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-base font-semibold text-slate-900">
                Reviews {app.review_count > 0 && <span className="text-slate-400 font-normal text-sm">({app.review_count})</span>}
              </h2>
              {user && !isBlocked && <ReviewForm slug={slug} onSubmitted={() => queryClient.invalidateQueries({ queryKey: ['storeApp', slug] })} />}
              <div className="mt-4 space-y-4">
                {app.recent_reviews?.length > 0 ? app.recent_reviews.map(r => (
                  <div key={r.id} className="border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-800">{r.user_name}</span>
                      <StarRating value={r.rating} size={12} />
                    </div>
                    {r.comment && <p className="mt-1 text-sm text-slate-500">{r.comment}</p>}
                    <p className="mt-1 text-[10px] text-slate-400">{new Date(r.created_at).toLocaleDateString()}</p>
                  </div>
                )) : (
                  <p className="py-4 text-center text-sm text-slate-400">No reviews yet. Be the first!</p>
                )}
              </div>
            </div>
          </div>

          {/* ── Sidebar info ── */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="mb-4 text-sm font-semibold text-slate-900">App Details</h3>
              <dl className="space-y-3 text-sm">
                {[
                  ['Version',   app.version],
                  ['Platform',  PLATFORM_LABELS[app.platform]],
                  ['Type',      TYPE_LABELS[app.app_type]],
                  ['Size',      app.file_size_display !== '—' ? app.file_size_display : 'N/A'],
                  ['By',        app.submitted_by_name],
                  ['Added',     new Date(app.created_at).toLocaleDateString()],
                ].map(([label, val]) => val && (
                  <div key={label} className="flex justify-between gap-2">
                    <dt className="text-slate-500">{label}</dt>
                    <dd className="font-medium text-slate-800 text-right">{val}</dd>
                  </div>
                ))}
              </dl>
            </div>

            {/* Access info based on user state */}
            {user && !user.is_external ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  <p className="text-sm font-semibold text-emerald-800">Free UDOM Access</p>
                </div>
                <p className="text-xs text-emerald-700">As a UDOM member you can download and install this app at no cost.</p>
              </div>
            ) : user && user.is_external && user.subscription_status === 'active' ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 size={15} className="text-emerald-600" />
                  <p className="text-sm font-semibold text-emerald-800">Subscription Active</p>
                </div>
                <p className="text-xs text-emerald-700">Your subscription is active — you can download and install this app.</p>
                {user.subscription_expires && (
                  <p className="mt-1.5 text-[10px] text-emerald-600">
                    Expires: {new Date(user.subscription_expires).toLocaleDateString()}
                  </p>
                )}
              </div>
            ) : app.requires_subscription && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
                <div className="flex items-center gap-2 mb-2">
                  <Lock size={15} className="text-amber-600" />
                  <p className="text-sm font-semibold text-amber-800">Subscription Required</p>
                </div>
                <p className="text-xs text-amber-700">An active subscription is required to download this app.</p>
                {!user ? (
                  <div className="mt-3 flex flex-col gap-1.5">
                    <Link to="/register" className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900">
                      Register (UDOM — free) <ChevronRight size={12} />
                    </Link>
                    <Link to="/subscribe" className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900">
                      Subscribe to access <ChevronRight size={12} />
                    </Link>
                  </div>
                ) : (
                  <Link to="/subscribe" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900">
                    Subscribe now <ChevronRight size={12} />
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    )
  }

  if (loading) return null

  if (!user) {
    return (
      <div className="min-h-screen flex flex-col bg-slate-50">
        <Header />
        <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
          {renderContent()}
        </main>
        <Footer />
      </div>
    )
  }

  return <PageShell title={app?.name ?? 'App Details'} subtitle="Software Store">{renderContent()}</PageShell>
}

