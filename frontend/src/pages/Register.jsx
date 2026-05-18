import { useState, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useNavigate, Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import {
  BookOpen, UserPlus, Star,
  User, Hash, Mail, Phone, Building2, Lock, GraduationCap,
  AlertCircle, CheckCircle2, CreditCard, ChevronDown,
} from 'lucide-react'
import api from '../api/axiosInstance'
import Header from '../components/Header'
import Footer from '../components/Footer'

const INTERNAL_DOMAINS = ['udom.ac.tz', 'students.udom.ac.tz']

const isInternalEmail = (email) => {
  if (!email || !email.includes('@')) return false
  return INTERNAL_DOMAINS.includes(email.split('@')[1]?.toLowerCase())
}

// ID options available only to external users
const ID_TYPES = [
  {
    value:       'national_id',
    label:       'National ID (NIDA)',
    placeholder: 'e.g. 19901231-12345-00001-3',
    minLen:      10,
    hint:        'Your NIDA national identification number as printed on your ID card.',
  },
  {
    value:       'passport',
    label:       'Passport Number',
    placeholder: 'e.g. AB1234567',
    minLen:      6,
    hint:        'The document number printed on your passport photo page.',
  },
  {
    value:       'employee_id',
    label:       'Employee / Staff ID',
    placeholder: 'e.g. EMP-2024-001',
    minLen:      4,
    hint:        'Your employee or staff identification number as shown on your work card.',
  },
  {
    value:       'drivers_license',
    label:       "Driver's Licence No.",
    placeholder: 'e.g. DL-TZ-123456',
    minLen:      5,
    hint:        'Your Tanzania driving licence number.',
  },
  {
    value:       'other',
    label:       'Other Government ID',
    placeholder: 'Enter your ID number',
    minLen:      3,
    hint:        'Any other government-issued identification document number.',
  },
]

const schema = yup.object({
  full_name: yup.string().required('Full name is required'),

  // For UDOM users: required + format. For external: handled separately via state, yup just passes through.
  registration_number: yup.string().when('email', {
    is:        isInternalEmail,
    then:      (s) => s
      .required('UDOM registration number is required')
      .matches(/^[A-Za-z]\/UDOM\//i, 'Must follow UDOM format, e.g. T/UDOM/2020/12345'),
    otherwise: (s) => s.optional(),
  }),

  email:      yup.string().email('Invalid email').required('Email is required'),
  department: yup.string(),
  phone:      yup.string(),

  role: yup.string()
    .oneOf(['student', 'lecturer', 'coordinator'], 'Select a valid role')
    .required('Role is required'),

  password:  yup.string().min(8, 'Minimum 8 characters').required('Password is required'),
  password2: yup.string()
    .oneOf([yup.ref('password')], 'Passwords must match')
    .required('Confirm password is required'),
})

const inputClass =
  'w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none transition focus:border-indigo-400 focus:bg-white focus:ring-2 focus:ring-indigo-100'

function Field({ label, icon, error, children }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">{icon}</span>
        {children}
      </div>
      {error && <p className="mt-1.5 text-xs text-rose-500">{error}</p>}
    </div>
  )
}

export default function Register() {
  const navigate = useNavigate()
  const [success,   setSuccess]   = useState(false)
  const [countdown, setCountdown] = useState(4)

  // External-user ID state (managed outside yup)
  const [idType,   setIdType]   = useState('national_id')
  const [idNumber, setIdNumber] = useState('')
  const [idError,  setIdError]  = useState('')

  useEffect(() => {
    if (!success) return
    if (countdown === 0) { navigate('/login'); return }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000)
    return () => clearTimeout(t)
  }, [success, countdown, navigate])

  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { role: 'student' },
  })

  const watchedEmail = watch('email', '')
  const isExternal = watchedEmail.includes('@') &&
    !INTERNAL_DOMAINS.includes(watchedEmail.split('@')[1]?.toLowerCase())

  // Reset role when switching to external email
  useEffect(() => {
    if (isExternal) setValue('role', 'student', { shouldValidate: false })
  }, [isExternal, setValue])

  // Clear external ID error when the user edits the number
  useEffect(() => { setIdError('') }, [idNumber, idType])

  const selectedType = ID_TYPES.find(t => t.value === idType) ?? ID_TYPES[0]

  const onSubmit = async (data) => {
    // For external users validate and inject the ID into registration_number
    if (isExternal) {
      const trimmed = idNumber.trim()
      if (!trimmed) {
        setIdError('ID number is required.')
        return
      }
      if (trimmed.length < selectedType.minLen) {
        setIdError(`Must be at least ${selectedType.minLen} characters for ${selectedType.label}.`)
        return
      }
      data.registration_number = `${selectedType.label}: ${trimmed}`
    }

    try {
      await api.post('auth/register/', data)
      setSuccess(true)
    } catch (err) {
      if (!err.response) {
        toast.error('Cannot reach the server. Make sure the backend is running on port 8001.')
        return
      }
      const d = err.response.data
      const allErrors = d ? Object.values(d).flat().filter(Boolean) : []
      toast.error(allErrors[0] || 'Registration failed. Please try again.')
    }
  }

  if (success) {
    const registeredExternal = isExternal
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-700 to-sky-600 flex flex-col items-center justify-center text-white px-4">
        <div className="text-center max-w-sm">
          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
            <CheckCircle2 size={40} className="text-white" />
          </div>
          <h2 className="text-3xl font-extrabold">Account created!</h2>
          <p className="mt-2 text-white/80">Your account has been registered successfully.</p>

          {registeredExternal && (
            <div className="mt-5 rounded-2xl border border-white/20 bg-white/10 px-5 py-4 text-sm text-white/90 text-left space-y-1.5 backdrop-blur-sm">
              <p className="font-bold text-white">Next step — Subscribe</p>
              <p className="text-white/80 text-xs leading-5">Sign in and go to your dashboard to choose a plan and activate your subscription via mobile money.</p>
            </div>
          )}

          <p className="mt-6 text-sm text-white/70">
            Redirecting to sign in in <span className="font-bold text-white text-lg">{countdown}</span>…
          </p>
          <div className="mt-4 h-1.5 w-48 mx-auto rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-white transition-all duration-1000"
              style={{ width: `${((4 - countdown) / 4) * 100}%` }}
            />
          </div>
          <button
            onClick={() => navigate('/login')}
            className="mt-6 rounded-2xl border border-white/30 bg-white/15 px-6 py-2.5 text-sm font-semibold text-white hover:bg-white/25 transition"
          >
            Sign in now
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 to-indigo-50 flex flex-col">
      <Header />

      <div className="flex-1 flex items-center justify-center py-10 px-4">
        <div className="w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl shadow-indigo-100/60 sm:grid sm:grid-cols-[1fr_1.3fr]">

          {/* ── Left panel ── */}
          <div className="relative flex flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-sky-500 px-8 py-10 text-white sm:px-10">
            <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
            <div className="absolute -bottom-16 -left-8  h-48 w-48 rounded-full bg-sky-400/20 blur-3xl" />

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
                {isExternal
                  ? <>Access UDOM&apos;s<br />digital knowledge base</>
                  : <>Join the academic<br />project community</>}
              </h2>
              <p className="mt-3 text-sm leading-7 text-white/75">
                {isExternal
                  ? 'Register as an external user and subscribe to browse, download and explore thousands of UDOM projects and applications.'
                  : 'Create your account and start discovering and accessing academic projects at the University of Dodoma.'}
              </p>

              <div className="mt-8 space-y-3">
                {(isExternal ? [
                  'Browse thousands of final-year projects',
                  'Download reports, docs and APK files',
                  'Access software apps & tools in the Store',
                ] : [
                  'Access and download past project reports',
                  'Track your submission and approval status',
                  'Connect with supervisors and peers',
                ]).map(item => (
                  <div key={item} className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3">
                    <Star size={15} className="shrink-0 text-yellow-300 fill-yellow-300" />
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
          <div className="px-8 py-10 sm:px-10 overflow-y-auto">
            <div className="mb-6">
              <p className="text-xs font-semibold uppercase tracking-[0.24em] text-indigo-600">Get started</p>
              <h1 className="mt-1.5 text-2xl font-bold text-slate-900">Create your account</h1>
              <p className="mt-1 text-sm text-slate-500">Fill in the details below to register.</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">

              {/* Full name */}
              <Field label="Full name" icon={<User size={15} />} error={errors.full_name?.message}>
                <input {...register('full_name')} type="text" placeholder="e.g. John Doe" className={inputClass} />
              </Field>

              {/* ── ID section: differs completely by account type ── */}
              {isExternal ? (
                /* External users: ID Type + ID Number (no UDOM references) */
                <div className="rounded-xl border border-amber-100 bg-amber-50 p-4 space-y-3">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 uppercase tracking-wide">
                    <CreditCard size={12} /> Identity Verification
                  </p>

                  {/* ID Type */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">ID document type *</label>
                    <div className="relative">
                      <CreditCard size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <select
                        value={idType}
                        onChange={e => { setIdType(e.target.value); setIdNumber('') }}
                        className={inputClass + ' appearance-none'}
                      >
                        {ID_TYPES.map(t => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                      <ChevronDown size={14} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    </div>
                  </div>

                  {/* ID Number */}
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">
                      {selectedType.label} number *
                    </label>
                    <div className="relative">
                      <Hash size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={idNumber}
                        onChange={e => setIdNumber(e.target.value)}
                        placeholder={selectedType.placeholder}
                        className={inputClass + (idError ? ' border-rose-300 bg-rose-50' : '')}
                      />
                    </div>
                    {idError
                      ? <p className="mt-1.5 text-xs text-rose-500">{idError}</p>
                      : <p className="mt-1.5 text-[11px] text-slate-400">{selectedType.hint}</p>
                    }
                  </div>
                </div>
              ) : (
                /* UDOM internal users: classic registration number */
                <div>
                  <Field
                    label="UDOM Registration Number *"
                    icon={<Hash size={15} />}
                    error={errors.registration_number?.message}
                  >
                    <input
                      {...register('registration_number')}
                      type="text"
                      placeholder="T/UDOM/2020/12345"
                      className={inputClass}
                    />
                  </Field>
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    Format: T/UDOM/YEAR/NUMBER — as shown on your student or staff card.
                  </p>
                </div>
              )}

              {/* Email | Department */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email address" icon={<Mail size={15} />} error={errors.email?.message}>
                  <input
                    {...register('email')}
                    type="email"
                    placeholder={isExternal ? 'you@example.com' : 'you@udom.ac.tz'}
                    className={inputClass}
                  />
                </Field>
                <Field label="Organisation / Department (optional)" icon={<Building2 size={15} />} error={errors.department?.message}>
                  <input
                    {...register('department')}
                    type="text"
                    placeholder={isExternal ? 'e.g. Ministry of Education' : 'e.g. Computer Science'}
                    className={inputClass}
                  />
                </Field>
              </div>

              {/* Phone | Role */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone (optional)" icon={<Phone size={15} />} error={errors.phone?.message}>
                  <input {...register('phone')} type="text" placeholder="+255 712 345 678" className={inputClass} />
                </Field>
                {isExternal ? (
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-slate-700">Account type</label>
                    <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 h-[42px]">
                      <GraduationCap size={15} className="text-amber-500 shrink-0" />
                      <span className="text-sm font-medium text-amber-800">Public Account</span>
                    </div>
                    <input type="hidden" {...register('role')} />
                  </div>
                ) : (
                  <Field label="Role" icon={<GraduationCap size={15} />} error={errors.role?.message}>
                    <select {...register('role')} className={inputClass}>
                      <option value="student">Student</option>
                      <option value="lecturer">Lecturer</option>
                      <option value="coordinator">Coordinator</option>
                    </select>
                  </Field>
                )}
              </div>

              {/* Password | Confirm password */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Password" icon={<Lock size={15} />} error={errors.password?.message}>
                  <input {...register('password')} type="password" placeholder="Min. 8 characters" className={inputClass} />
                </Field>
                <Field label="Confirm password" icon={<Lock size={15} />} error={errors.password2?.message}>
                  <input {...register('password2')} type="password" placeholder="Repeat password" className={inputClass} />
                </Field>
              </div>


              {/* Internal email — blocked from self-registration */}
              {!isExternal && watchedEmail.includes('@') && (
                <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
                  <AlertCircle size={16} className="mt-0.5 shrink-0 text-rose-500" />
                  <p>
                    <span className="font-semibold">UDOM account:</span> Internal accounts are created by the administrator.
                    Please contact your system administrator to get your account set up.
                  </p>
                </div>
              )}

              {/* Submit — only for external or no email typed yet */}
              {(isExternal || !watchedEmail.includes('@')) && (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="mt-2 w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 flex items-center justify-center gap-2"
                >
                  <UserPlus size={16} />
                  {isSubmitting ? 'Creating account…' : 'Create account'}
                </button>
              )}
            </form>

            <p className="mt-5 text-center text-sm text-slate-500">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-indigo-600 hover:text-indigo-700">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>

      <Footer />
    </div>
  )
}
