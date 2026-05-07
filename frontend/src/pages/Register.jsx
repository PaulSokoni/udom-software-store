import { useForm } from 'react-hook-form'
import { yupResolver } from '@hookform/resolvers/yup'
import * as yup from 'yup'
import { useNavigate, Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import {
  BookOpen, UserPlus, Star,
  User, Hash, Mail, Phone, Building2, Lock, GraduationCap,
} from 'lucide-react'
import api from '../api/axiosInstance'
import Header from '../components/Header'
import Footer from '../components/Footer'

const schema = yup.object({
  full_name:           yup.string().required('Full name is required'),
  registration_number: yup.string().required('Registration number is required'),
  email:               yup.string().email('Invalid email').required('Email is required'),
  department:          yup.string(),
  phone:               yup.string(),
  role:                yup.string()
    .oneOf(['student', 'lecturer', 'coordinator'], 'Select a valid role')
    .required('Role is required'),
  password:            yup.string().min(8, 'Minimum 8 characters').required('Password is required'),
  password2:           yup.string()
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

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    resolver: yupResolver(schema),
    defaultValues: { role: 'student' },
  })

  const onSubmit = async (data) => {
    try {
      await api.post('auth/register/', data)
      toast.success('Account created! Please sign in.')
      navigate('/login')
    } catch (err) {
      const msg =
        err.response?.data?.email?.[0] ||
        err.response?.data?.registration_number?.[0] ||
        err.response?.data?.non_field_errors?.[0] ||
        err.response?.data?.detail ||
        'Registration failed. Please try again.'
      toast.error(msg)
    }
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
                Join the academic<br />project community
              </h2>
              <p className="mt-3 text-sm leading-7 text-white/75">
                Create your account and start uploading, discovering, and sharing final-year projects at the University of Dodoma.
              </p>

              <div className="mt-8 space-y-3">
                {[
                  'Access and download past project reports',
                  'Track your submission and approval status',
                  'Connect with supervisors and peers',
                ].map(item => (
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

              {/* Full name — full width */}
              <Field label="Full name" icon={<User size={15} />} error={errors.full_name?.message}>
                <input {...register('full_name')} type="text" placeholder="e.g. John Doe" className={inputClass} />
              </Field>

              {/* Registration number — full width */}
              <Field label="Registration number" icon={<Hash size={15} />} error={errors.registration_number?.message}>
                <input {...register('registration_number')} type="text" placeholder="T/UDOM/2020/12345" className={inputClass} />
              </Field>

              {/* Email | Department */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email address" icon={<Mail size={15} />} error={errors.email?.message}>
                  <input {...register('email')} type="email" placeholder="you@udom.ac.tz" className={inputClass} />
                </Field>
                <Field label="Department (optional)" icon={<Building2 size={15} />} error={errors.department?.message}>
                  <input {...register('department')} type="text" placeholder="e.g. Computer Science" className={inputClass} />
                </Field>
              </div>

              {/* Phone | Role */}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Phone (optional)" icon={<Phone size={15} />} error={errors.phone?.message}>
                  <input {...register('phone')} type="text" placeholder="+255 712 345 678" className={inputClass} />
                </Field>
                <Field label="Role" icon={<GraduationCap size={15} />} error={errors.role?.message}>
                  <select {...register('role')} className={inputClass}>
                    <option value="student">Student</option>
                    <option value="lecturer">Lecturer</option>
                    <option value="coordinator">Coordinator</option>
                  </select>
                </Field>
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

              <button
                type="submit"
                disabled={isSubmitting}
                className="mt-2 w-full rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-sm shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60 flex items-center justify-center gap-2"
              >
                <UserPlus size={16} />
                {isSubmitting ? 'Creating account…' : 'Create account'}
              </button>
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
