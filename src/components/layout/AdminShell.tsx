import { useState } from 'react'
import {
  BookOpenCheck,
  Building2,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  UsersRound,
  X,
} from 'lucide-react'
import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/useAuth'
import { getFriendlyAuthError } from '../../services/auth'
import { Brand } from '../ui/Brand'
import { buttonStyles } from '../ui/buttonStyles'

const navigation = [
  { label: 'Overview', path: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Classes', path: '/admin/classes', icon: BookOpenCheck, end: false },
  { label: 'Teachers', path: '/admin/teachers', icon: UsersRound, end: false },
  { label: 'Lesson Records', path: '/admin/lesson-records', icon: ClipboardList, end: false },
  { label: 'School Profile', path: '/admin/school-profile', icon: Building2, end: false },
]

export function AdminShell() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')

  async function handleSignOut() {
    setLogoutError('')
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (error: unknown) {
      setLogoutError(getFriendlyAuthError(error))
    }
  }

  return (
    <div className="min-h-screen bg-ivory md:flex">
      {sidebarOpen && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-charcoal/50 md:hidden"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-charcoal p-5 text-white transition-transform duration-200 md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Administrator navigation"
      >
        <div className="flex items-center justify-between">
          <Brand light />
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white md:hidden"
            aria-label="Close navigation"
            onClick={() => setSidebarOpen(false)}
          >
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        <p className="mb-5 mt-8 text-sm font-medium text-white/60">School administration</p>
        <nav className="grid gap-1">
          {navigation.map(({ label, path, icon: Icon, end }) => (
            <NavLink
              key={path}
              to={path}
              end={end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex min-h-11 items-center gap-3 rounded-lg px-3 text-base transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                  isActive
                    ? 'bg-white text-charcoal'
                    : 'text-white/80 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
              {label}
            </NavLink>
          ))}
        </nav>
        <p className="mt-auto text-sm leading-6 text-white/65">
          Emotional Intelligence, Every School Day.
        </p>
      </aside>

      <div className="min-w-0 flex-1 md:ml-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-softgray bg-white px-4 sm:px-6 lg:px-8">
          <button
            type="button"
            className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-charcoal hover:bg-ivory focus-visible:outline-2 focus-visible:outline-charcoal md:hidden"
            aria-label="Open navigation"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen(true)}
          >
            <Menu aria-hidden="true" className="h-5 w-5" />
          </button>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold text-charcoal">
                {profile?.full_name ?? 'Administrator'}
              </p>
              <p className="text-sm text-darkgray">School administrator</p>
            </div>
            <button
              type="button"
              className={buttonStyles({
                variant: 'secondary',
                className: 'gap-2',
              })}
              onClick={() => void handleSignOut()}
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              <span className="hidden sm:inline">Log out</span>
            </button>
          </div>
        </header>
        {logoutError && (
          <p className="border-b border-softgray bg-white px-4 py-2 text-sm text-charcoal sm:px-6 lg:px-8" role="alert">
            {logoutError}
          </p>
        )}
        <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 md:py-10 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
