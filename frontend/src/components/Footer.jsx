import { Link } from 'react-router-dom'
import { BookOpen, Mail, Phone, MapPin } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Footer() {
  const { user } = useAuth()
  const canUpload = user && !user.is_external && ['student', 'admin'].includes(user.role)

  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3 mb-4">
              <div className="rounded-xl bg-indigo-600 p-2">
                <BookOpen className="text-white" size={20} />
              </div>
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-400">UDOM e-Store</p>
                <p className="text-xs text-slate-400">Project Repository</p>
              </div>
            </div>
            <p className="text-sm text-slate-300 leading-6 max-w-md">
              A secure platform for UDOM students and staff to upload, review, and access academic projects.
              Supporting collaboration and knowledge sharing across departments.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Quick Links</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/"          className="hover:text-indigo-400 transition">Home</Link></li>
              <li><Link to="/store"     className="hover:text-indigo-400 transition">Software Store</Link></li>
              <li><Link to="/search"    className="hover:text-indigo-400 transition">Search Projects</Link></li>
              {canUpload && (
                <li><Link to="/upload"  className="hover:text-indigo-400 transition">Upload Project</Link></li>
              )}
              <li><Link to="/dashboard" className="hover:text-indigo-400 transition">Dashboard</Link></li>
              {!user && <li><Link to="/register" className="hover:text-indigo-400 transition">Register</Link></li>}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Contact</h3>
            <ul className="space-y-3 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail size={16} />
                <span>support@udom.ac.tz</span>
              </li>
              <li className="flex items-center gap-2">
                <Phone size={16} />
                <span>+255 123 456 789</span>
              </li>
              <li className="flex items-start gap-2">
                <MapPin size={16} className="mt-0.5" />
                <span>University of Dodoma<br />Dodoma, Tanzania</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-slate-800">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-slate-400">
              © {new Date().getFullYear()} University of Dodoma. All rights reserved.
            </p>
            <div className="flex gap-6 text-sm text-slate-400">
              <a href="#" className="hover:text-indigo-400 transition">Privacy Policy</a>
              <a href="#" className="hover:text-indigo-400 transition">Terms of Service</a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}