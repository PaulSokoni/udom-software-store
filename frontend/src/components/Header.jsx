import { Link } from 'react-router-dom'
import { BookOpen } from 'lucide-react'

export default function Header() {
  return (
    <header className="bg-white border-b border-slate-200 shadow-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-3">
            <div className="rounded-xl bg-indigo-600 p-2">
              <BookOpen className="text-white" size={20} />
            </div>
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-600">UDOM e-Store</p>
              <p className="text-xs text-slate-500">Project Repository</p>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link to="/search" className="text-sm font-medium text-slate-700 hover:text-indigo-600 transition">
              Search
            </Link>
            <Link to="/upload" className="text-sm font-medium text-slate-700 hover:text-indigo-600 transition">
              Upload
            </Link>
            <Link to="/dashboard" className="text-sm font-medium text-slate-700 hover:text-indigo-600 transition">
              Dashboard
            </Link>
          </nav>
        </div>
      </div>
    </header>
  )
}