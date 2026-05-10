import { useState, useEffect, useRef } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'react-toastify'
import {
  CreditCard, CheckCircle, Clock, XCircle, Globe, CalendarDays,
  Smartphone, RefreshCw, AlertCircle, ArrowLeft,
} from 'lucide-react'
import api from '../api/axiosInstance'
import { useAuth } from '../context/AuthContext'
import PageShell from '../components/PageShell'

const PLANS = [
  { value: 'monthly', label: 'Monthly',  price: 10000, duration: '30 days' },
  { value: 'annual',  label: 'Annual',   price: 80000, duration: '365 days' },
]

const METHODS = [
  { value: 'Mpesa',    label: 'M-Pesa',      provider: 'Vodacom',  color: 'bg-red-50 border-red-200',    active: 'border-red-500 bg-red-50',   dot: 'bg-red-500' },
  { value: 'Tigopesa', label: 'Tigo Pesa',   provider: 'MIC Tanzania', color: 'bg-blue-50 border-blue-200', active: 'border-blue-500 bg-blue-50', dot: 'bg-blue-500' },
  { value: 'Airtel',   label: 'Airtel Money', provider: 'Airtel',  color: 'bg-orange-50 border-orange-200', active: 'border-orange-500 bg-orange-50', dot: 'bg-orange-500' },
  { value: 'Halopesa', label: 'Halopesa',    provider: 'CRDB',     color: 'bg-green-50 border-green-200',  active: 'border-green-600 bg-green-50', dot: 'bg-green-600' },
]

const STATUS_STYLES = {
  active:   'bg-emerald-50 text-emerald-700 ring-emerald-200',
  pending:  'bg-amber-50 text-amber-700 ring-amber-200',
  expired:  'bg-rose-50 text-rose-700 ring-rose-200',
  rejected: 'bg-rose-50 text-rose-700 ring-rose-200',
  none:     'bg-slate-100 text-slate-600 ring-slate-200',
}

const STATUS_ICONS = {
  active:   <CheckCircle size={14} />,
  pending:  <Clock size={14} />,
  expired:  <XCircle size={14} />,
  rejected: <XCircle size={14} />,
}

function fmt(n) {
  return `TZS ${n.toLocaleString()}`
}

// ── Polling hook ─────────────────────────────────────────────────────────────
function usePollPayment(reference, onComplete) {
  const intervalRef = useRef(null)
  const attemptsRef = useRef(0)

  useEffect(() => {
    if (!reference) return
    attemptsRef.current = 0

    intervalRef.current = setInterval(async () => {
      attemptsRef.current += 1
      if (attemptsRef.current > 40) {           // stop after ~2 min
        clearInterval(intervalRef.current)
        onComplete({ status: 'timeout' })
        return
      }
      try {
        const { data } = await api.get(`projects/payments/${reference}/status/`)
        if (data.status !== 'pending') {
          clearInterval(intervalRef.current)
          onComplete(data)
        }
      } catch (_) { /* keep polling */ }
    }, 3000)

    return () => clearInterval(intervalRef.current)
  }, [reference])
}

// ── Payment form ──────────────────────────────────────────────────────────────
function PaymentForm({ onSuccess }) {
  const [plan,     setPlan]     = useState('monthly')
  const [method,   setMethod]   = useState(null)
  const [phone,    setPhone]    = useState('')
  const [step,     setStep]     = useState('form')   // form | waiting | done | failed
  const [result,   setResult]   = useState(null)
  const [pendingRef, setPendingRef] = useState(null)
  const [submitting, setSubmitting] = useState(null)
  const queryClient = useQueryClient()

  usePollPayment(pendingRef, (data) => {
    setResult(data)
    if (data.status === 'completed') {
      setStep('done')
      queryClient.invalidateQueries({ queryKey: ['mySubscription'] })
      onSuccess?.()
    } else {
      setStep('failed')
    }
  })

  const selectedPlan = PLANS.find(p => p.value === plan)
  const isMobile = METHODS.some(m => m.value === method)

  const handlePay = async () => {
    if (!method) { toast.error('Please choose a payment method.'); return }
    if (isMobile && !phone.trim()) { toast.error('Enter your mobile money number.'); return }

    setSubmitting(true)
    try {
      const { data } = await api.post('projects/payments/initiate/', {
        plan, method, phone: phone.trim(),
      })

      if (data.status === 'completed') {
        // demo / instant mode
        setResult(data)
        setStep('done')
        queryClient.invalidateQueries({ queryKey: ['mySubscription'] })
        onSuccess?.()
      } else {
        setPendingRef(data.reference)
        setStep('waiting')
      }
    } catch (err) {
      toast.error(err.response?.data?.error || 'Could not initiate payment.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Success screen ──────────────────────────────────────────────────────────
  if (step === 'done') {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
          <CheckCircle size={32} className="text-emerald-600" />
        </div>
        <h3 className="text-lg font-bold text-emerald-800">Payment successful!</h3>
        <p className="mt-2 text-sm text-emerald-700">
          Your <span className="font-semibold capitalize">{plan}</span> subscription is now active.
          You have full access to browse and download project files.
        </p>
        {result?.payment?.reference && (
          <p className="mt-3 text-xs text-emerald-600">
            Reference: <span className="font-mono">{result.payment.reference}</span>
          </p>
        )}
      </div>
    )
  }

  // ── Waiting / polling screen ─────────────────────────────────────────────
  if (step === 'waiting') {
    return (
      <div className="rounded-2xl border border-indigo-100 bg-white p-8 text-center shadow-sm">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-50">
          <Smartphone size={28} className="text-indigo-600 animate-pulse" />
        </div>
        <h3 className="text-base font-bold text-slate-900">Waiting for payment…</h3>
        <p className="mt-2 text-sm text-slate-500">
          A payment prompt has been sent to <span className="font-semibold text-slate-700">{phone}</span>.
          Open the prompt and enter your PIN to complete the payment.
        </p>
        <div className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-400">
          <RefreshCw size={12} className="animate-spin" />
          Checking payment status…
        </div>
        <button
          onClick={() => { setStep('form'); setPendingRef(null) }}
          className="mt-6 inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-700"
        >
          <ArrowLeft size={12} /> Cancel and go back
        </button>
      </div>
    )
  }

  // ── Failed / timeout screen ───────────────────────────────────────────────
  if (step === 'failed') {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center shadow-sm">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-rose-100">
          <XCircle size={32} className="text-rose-600" />
        </div>
        <h3 className="text-base font-bold text-rose-800">
          {result?.status === 'timeout' ? 'Payment timed out' : 'Payment failed'}
        </h3>
        <p className="mt-2 text-sm text-rose-700">
          {result?.status === 'timeout'
            ? 'No payment confirmation received. Please try again.'
            : 'The payment was not completed. Please check your balance and try again.'}
        </p>
        <button
          onClick={() => { setStep('form'); setPendingRef(null); setResult(null) }}
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-rose-700"
        >
          <ArrowLeft size={14} /> Try again
        </button>
      </div>
    )
  }

  // ── Main payment form ────────────────────────────────────────────────────
  return (
    <div className="rounded-2xl border border-indigo-100 bg-white p-6 shadow-sm space-y-6">
      <div className="flex items-center gap-2">
        <CreditCard size={18} className="text-indigo-600" />
        <h2 className="text-base font-semibold text-slate-900">Subscribe &amp; Pay</h2>
      </div>

      {/* Plan selection */}
      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">Choose a plan</label>
        <div className="grid grid-cols-2 gap-3">
          {PLANS.map(p => (
            <button
              key={p.value}
              type="button"
              onClick={() => setPlan(p.value)}
              className={`rounded-xl border p-4 text-left transition ${
                plan === p.value
                  ? 'border-indigo-500 bg-indigo-50 ring-2 ring-indigo-100'
                  : 'border-slate-200 bg-slate-50 hover:border-indigo-200'
              }`}
            >
              <p className="text-sm font-bold text-slate-900">{p.label}</p>
              <p className="mt-0.5 text-lg font-extrabold text-indigo-700">{fmt(p.price)}</p>
              <p className="text-xs text-slate-500">{p.duration}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Payment method */}
      <div>
        <label className="mb-2 block text-sm font-medium text-slate-700">Payment method</label>
        <div className="grid grid-cols-2 gap-2">
          {METHODS.map(m => (
            <button
              key={m.value}
              type="button"
              onClick={() => setMethod(m.value)}
              className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition ${
                method === m.value ? m.active + ' ring-2 ring-offset-0' : m.color + ' hover:opacity-90'
              }`}
            >
              <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${m.dot}`} />
              <span>
                <span className="block text-sm font-semibold text-slate-900">{m.label}</span>
                <span className="text-[11px] text-slate-500">{m.provider}</span>
              </span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-400 flex items-center gap-1">
          <AlertCircle size={11} />
          Bank card payments coming soon. Use mobile money for now.
        </p>
      </div>

      {/* Phone number */}
      {isMobile && (
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">
            Mobile money number
          </label>
          <div className="relative">
            <span className="absolute inset-y-0 left-4 flex items-center text-sm text-slate-400">+255</span>
            <input
              type="tel"
              value={phone}
              onChange={e => setPhone(e.target.value)}
              placeholder="7XXXXXXXX"
              maxLength={9}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-14 pr-4 text-sm text-slate-900 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100"
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-400">
            You will receive a payment prompt on this number.
          </p>
        </div>
      )}

      {/* Summary & CTA */}
      <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 flex items-center justify-between">
        <div>
          <p className="text-xs text-slate-500 capitalize">{selectedPlan?.label} subscription</p>
          <p className="text-lg font-extrabold text-slate-900">{fmt(selectedPlan?.price ?? 0)}</p>
        </div>
        {method && (
          <span className="text-xs text-slate-500">via {METHODS.find(m => m.value === method)?.label}</span>
        )}
      </div>

      <button
        onClick={handlePay}
        disabled={submitting}
        className="w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700 disabled:opacity-60"
      >
        {submitting ? 'Initiating payment…' : `Pay ${fmt(selectedPlan?.price ?? 0)}`}
      </button>
    </div>
  )
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function Subscribe() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [paid, setPaid] = useState(false)

  const { data: subscription, isLoading, refetch } = useQuery({
    queryKey: ['mySubscription'],
    queryFn:  () => api.get('projects/subscriptions/mine/').then(r => r.data),
  })

  const subStatus = subscription?.status ?? 'none'
  const hasActive = subStatus === 'active'
  const showForm  = !hasActive || paid === false

  return (
    <PageShell title="Subscription" subtitle="Manage your access to the UDOM e-Store.">
      <div className="max-w-2xl mx-auto space-y-6">

        {/* Current status */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-base font-semibold text-slate-900">Current status</h2>
          {isLoading ? (
            <div className="h-10 animate-pulse rounded-xl bg-slate-100" />
          ) : (
            <div className="flex items-center gap-3 flex-wrap">
              <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold ring-1 capitalize ${STATUS_STYLES[subStatus] ?? STATUS_STYLES.none}`}>
                {STATUS_ICONS[subStatus]}
                {subStatus === 'none' ? 'No subscription' : subStatus}
              </span>
              {subscription?.expires_at && subStatus === 'active' && (
                <span className="flex items-center gap-1.5 text-sm text-slate-500">
                  <CalendarDays size={14} />
                  Expires {new Date(subscription.expires_at).toLocaleDateString()}
                </span>
              )}
            </div>
          )}

          {subStatus === 'active' && (
            <div className="mt-4 rounded-xl bg-emerald-50 border border-emerald-100 px-4 py-3 text-sm text-emerald-700">
              You have full access to browse and download project files.
            </div>
          )}
          {subStatus === 'pending' && (
            <div className="mt-4 rounded-xl bg-amber-50 border border-amber-100 px-4 py-3 text-sm text-amber-700">
              Your subscription is pending payment or coordinator review.
            </div>
          )}
          {subStatus === 'rejected' && (
            <div className="mt-4 rounded-xl bg-rose-50 border border-rose-100 px-4 py-3 text-sm text-rose-700">
              Your subscription was rejected. You may try again.
            </div>
          )}
        </div>

        {/* What you get */}
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <Globe size={18} className="text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">What's included</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-600">
            {[
              'Browse and search all approved final-year projects',
              'Read full abstracts, keywords, and metadata',
              'Download reports, documentation, and APK files',
              'View project details and author information',
            ].map(item => (
              <li key={item} className="flex items-start gap-2">
                <CheckCircle size={14} className="mt-0.5 shrink-0 text-emerald-500" />
                {item}
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-xs text-slate-500">
            Source code is exclusively available to registered UDOM students and staff with explicit lecturer permission.
          </div>
        </div>

        {/* Payment form */}
        {(subStatus === 'none' || subStatus === 'rejected' || subStatus === 'expired') && (
          <PaymentForm onSuccess={() => { refetch(); setPaid(true) }} />
        )}
      </div>
    </PageShell>
  )
}
