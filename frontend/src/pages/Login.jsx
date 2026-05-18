import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useNavigate, Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAuth } from '../context/AuthContext'
import { BookOpen, LogIn, ShieldCheck, Mail, Lock, CheckCircle2 } from 'lucide-react'
import Header from '../components/Header'
import Footer from '../components/Footer'

const schema = yup.object({
  email:    yup.string().email('Enter a valid email address').required('Email is required'),
  password: yup.string().min(8, 'Minimum 8 characters').required('Password is required'),
})

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100'

export default function Login() {
  const { login } = useAuth()
  const navigate   = useNavigate()
  const [success,   setSuccess]   = useState(null)  // { name, redirectTo }
  const [countdown, setCountdown] = useState(3)

  useEffect(() => {
    if (!success) return
    if (countdown === 0) { navigate(success.redirectTo); return }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000)
    return () => clearTimeout(t)
  }, [success, countdown, navigate])

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(schema),
  })

  const onSubmit = async (data) => {
    try {
      const user = await login(data.email, data.password)
      const redirectTo = (user.is_external && user.subscription_status !== 'active')
        ? '/subscribe'
        : '/dashboard'
      setSuccess({ name: user.full_name, redirectTo })
    } catch (err) {
      if (!err.response) {
        toast.error('Cannot reach the server. Make sure the backend is running on port 8001.')
        return
      }
      const d = err.response.data
      const raw = d?.non_field_errors?.[0] || d?.detail || d?.error
      toast.error(raw || 'Invalid email or password.')
    }
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-700 to-sky-600 flex flex-col items-center justify-center text-white px-4">
        <div className="text-center">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
            <CheckCircle2 size={40} className="text-white" />
          </div>
          <h2 className="text-3xl font-extrabold">Welcome back!</h2>
          <p className="mt-2 text-lg text-white/80">{success.name}</p>
          {success.redirectTo === '/subscribe' && (
            <div className="mt-4 rounded-2xl border border-white/20 bg-white/10 px-5 py-3 text-sm text-white/90">
              One more step — activate your subscription to start downloading.
            </div>
          )}
          <p className="mt-6 text-sm text-white/70">
            Redirecting in <span className="font-bold text-white text-lg">{countdown}</span>…
          </p>
          <div className="mt-4 h-1.5 w-48 mx-auto rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-1000"
              style={{ width: `${((3 - countdown) / 3) * 100}%` }}
            />
          </div>
          <button
            onClick={() => navigate(success.redirectTo)}
            className="mt-6 rounded-2xl border border-white/30 bg-white/15 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/25 transition"
          >
            Go now
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-indigo-50 flex flex-col">
      <Header />

      <div className="flex-1 flex items-center justify-center py-10 px-4">
        <div className="w-full max-w-4xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-indigo-100/60 sm:grid sm:grid-cols-[1.1fr_0.9fr]">

          {/* ── Left panel ── */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-sky-500 px-8 py-10 text-white sm:px-10">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-16 -left-8  h-48 w-48 rounded-full bg-sky-400/20 blur-3xl" />

            <div className="relative">
              <div className="mb-8 flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/15">
                  <BookOpen size={24} />
                </div>
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/70">UDOM e-Store</p>
                  <p className="text-lg font-semibold leading-tight">Project Repository</p>
                </div>
              </div>

              <h2 className="text-2xl font-bold leading-snug sm:text-3xl">
                Secure access for<br />students &amp; staff
              </h2>
              <p className="mt-3 text-sm leading-7 text-white/75">
                Sign in to search, upload and review academic projects — all in one place, built for UDOM.
              </p>

              <div className="mt-8 space-y-3">
                {[
                  'Browse the full project repository',
                  'Track submission approvals',
                  'Access files securely',
                ].map(item => (
                  <div key={item} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3">
                    <ShieldCheck size={16} className="shrink-0 text-cyan-200" />
                    <p className="text-sm text-white/90">{item}</p>
                  </div>
                ))}
              </div>
            </div>

            <p className="relative mt-8 text-xs text-white/50">
              University of Dodoma &bull; Dodoma, Tanzania
            </p>
          </div>

          {/* ── Right panel ── */}
          <div className="flex flex-col justify-center px-8 py-10 sm:px-10">
            <div className="mb-7">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-indigo-600">Welcome back</p>
              <h1 className="mt-1.5 text-2xl font-bold text-slate-900">Sign in to your account</h1>
              <p className="mt-1 text-sm text-slate-500">Enter your email address and password to continue.</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Email */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <input
                    {...register('email')}
                    type="email"
                    placeholder="you@udom.ac.tz"
                    className={inputClass}
                    autoComplete="email"
                  />
                </div>
                {errors.email && (
                  <p className="mt-1.5 text-xs text-rose-500">{errors.email.message}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                  <input
                    {...register('password')}
                    type="password"
                    placeholder="••••••••"
                    className={inputClass}
                  />
                </div>
                {errors.password && <p className="mt-1.5 text-xs text-rose-500">{errors.password.message}</p>}
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <LogIn size={16} />
                {isSubmitting ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              Don't have an account?{' '}
              <Link to="/register" className="font-semibold text-indigo-600 hover:text-indigo-700">
                Register now
              </Link>
            </p>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}
