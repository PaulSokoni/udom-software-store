import { useNavigate } from 'react-router-dom'
import { X, Lock, UserPlus, LogIn } from 'lucide-react'

export default function AuthGateModal({ onClose }) {
  const navigate = useNavigate()

  const go = (path) => { onClose(); navigate(path) }

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* Panel — stop propagation so clicking inside doesn't close */}
      <div
        className="relative w-full max-w-sm rounded-3xl bg-white p-8 shadow-2xl shadow-indigo-200/50 text-center"
        onClick={e => e.stopPropagation()}
      >
        {/* Close */}
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
        >
          <X size={16} />
        </button>

        {/* Icon */}
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-indigo-50">
          <Lock size={28} className="text-indigo-600" />
        </div>

        <h2 className="text-xl font-bold text-slate-900">Sign in to continue</h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Create a free account or sign in to browse and access academic projects and software at UDOM.
        </p>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            onClick={() => go('/register')}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-indigo-600 py-3 text-sm font-bold text-white hover:bg-indigo-700 transition"
          >
            <UserPlus size={15} /> Create Account — Free
          </button>
          <button
            onClick={() => go('/login')}
            className="inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            <LogIn size={15} /> Sign In
          </button>
        </div>

        <p className="mt-4 text-[11px] text-slate-400">
          UDOM students &amp; staff get free access. External users need a subscription.
        </p>
      </div>
    </div>
  )
}
