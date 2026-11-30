import { useEffect, useRef, useState } from 'react'
import { BrainCircuit, Menu, X } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { buttonStyles } from '../ui/buttonStyles'
import { useAuth } from '../../contexts/useAuth'
import { getFriendlyAuthError } from '../../services/auth'
import { getPublicSectionHref } from './publicNavigation'

const sectionLinks = [
  { label: 'Challenge', sectionId: 'challenge' },
  { label: 'Solution', sectionId: 'solution' },
  { label: 'How it works', sectionId: 'how-it-works' },
]

export function Navbar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { session, profile, signOut } = useAuth()
  const [openMenuLocation, setOpenMenuLocation] = useState<string | null>(null)
  const [openLoginLocation, setOpenLoginLocation] = useState<string | null>(null)
  const [logoutError, setLogoutError] = useState('')
  const [activeSection, setActiveSection] = useState(location.hash.slice(1))
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const loginButtonRef = useRef<HTMLButtonElement>(null)
  const loginDropdownRef = useRef<HTMLDivElement>(null)
  const menuLocation = `${location.pathname}${location.search}${location.hash}`
  const menuOpen = openMenuLocation === menuLocation
  const loginMenuOpen = openLoginLocation === menuLocation
  const highlightedSection =
    location.pathname === '/'
      ? location.hash.slice(1) || activeSection
      : location.hash.slice(1)

  function closeMenu() {
    setOpenMenuLocation(null)
    setLogoutError('')
  }

  function closeLoginMenu() {
    setOpenLoginLocation(null)
  }

  useEffect(() => {
    if (location.pathname !== '/') return

    const sections = sectionLinks
      .map(({ sectionId }) => document.getElementById(sectionId))
      .filter((section): section is HTMLElement => section !== null)
    const updateActiveSection = () => {
      const visibleSection = sections
        .map((section) => ({
          section,
          bounds: section.getBoundingClientRect(),
        }))
        .filter(
          ({ bounds }) =>
            bounds.top < window.innerHeight * 0.8 &&
            bounds.bottom > window.innerHeight * 0.2,
        )
        .sort((first, second) => first.bounds.top - second.bounds.top)[0]
      setActiveSection(visibleSection?.section.id ?? '')
    }

    const observer = new IntersectionObserver(updateActiveSection, {
      threshold: 0.01,
    })
    sections.forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [location.pathname])

  useEffect(() => {
    if (!loginMenuOpen) return

    function handlePointerDown(event: PointerEvent) {
      if (
        event.target instanceof Node &&
        !loginDropdownRef.current?.contains(event.target)
      ) {
        closeLoginMenu()
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        closeLoginMenu()
        loginButtonRef.current?.focus()
      }
    }

    document.addEventListener('pointerdown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [loginMenuOpen])

  useEffect(() => {
    if (!menuOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpenMenuLocation(null)
        menuButtonRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  async function handleSignOut() {
    closeMenu()
    closeLoginMenu()
    try {
      await signOut()
      navigate('/')
    } catch (signOutError: unknown) {
      setLogoutError(getFriendlyAuthError(signOutError))
    }
  }

  const sessionRole = session?.user.user_metadata.role
  const role =
    profile?.role ??
    (sessionRole === 'admin' || sessionRole === 'teacher' ? sessionRole : null)
  const dashboardPath =
    role === 'admin' ? '/admin' : role === 'teacher' ? '/teacher' : '/login'
  const homeActive = location.pathname === '/' && !location.hash

  function sectionLinkClass(active: boolean, mobile = false) {
    return mobile
      ? `flex min-h-11 items-center rounded-lg px-3 text-base font-medium transition hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
          active ? 'text-white underline underline-offset-4' : 'text-white/80'
        }`
      : `inline-flex min-h-11 items-center rounded-sm text-base font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
          active
            ? 'text-white underline underline-offset-8'
            : 'text-white/75 hover:text-white'
        }`
  }

  return (
    <header className="sticky top-0 z-50 bg-charcoal text-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 md:px-8">
        <Link
          to="/"
          onClick={closeMenu}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg text-lg font-semibold tracking-[0.01em] text-white"
          aria-label="EMOTIQ home"
          aria-current={homeActive ? 'page' : undefined}
        >
          <BrainCircuit aria-hidden="true" className="h-5 w-5" strokeWidth={1.8} />
          <span>EMOTIQ</span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex" aria-label="Main navigation">
          <Link
            to="/"
            onClick={closeMenu}
            aria-current={homeActive ? 'page' : undefined}
            className={sectionLinkClass(homeActive)}
          >
            Home
          </Link>
          {sectionLinks.map(({ label, sectionId }) => {
            const active = highlightedSection === sectionId
            return (
              <Link
                key={sectionId}
                to={getPublicSectionHref(location.pathname, sectionId)}
                aria-current={active ? 'location' : undefined}
                className={sectionLinkClass(active)}
              >
                {label}
              </Link>
            )
          })}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {session ? (
            <>
              <Link
                to={dashboardPath}
                className={buttonStyles({ variant: 'secondary' })}
              >
                Dashboard
              </Link>
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-sm px-3 text-base font-medium text-white/80 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                onClick={() => void handleSignOut()}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <div ref={loginDropdownRef} className="relative">
                <button
                  ref={loginButtonRef}
                  type="button"
                  className={buttonStyles({
                    variant: 'ghost',
                    className: 'text-white hover:bg-white/10 hover:text-white focus-visible:outline-white',
                  })}
                  aria-haspopup="true"
                  aria-expanded={loginMenuOpen}
                  aria-controls="login-options"
                  onClick={() =>
                    setOpenLoginLocation((current) =>
                      current === menuLocation ? null : menuLocation,
                    )
                  }
                >
                  Log in
                </button>
                {loginMenuOpen && (
                  <div
                    id="login-options"
                    className="absolute right-0 top-full z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-softgray bg-white p-2 text-charcoal shadow-lg"
                  >
                    <Link
                      to="/login?role=teacher"
                      className="flex min-h-11 items-center rounded-lg px-3 text-base hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-charcoal"
                      onClick={closeLoginMenu}
                    >
                      Login as Teacher
                    </Link>
                    <Link
                      to="/login?role=admin"
                      className="flex min-h-11 items-center rounded-lg px-3 text-base hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-charcoal"
                      onClick={closeLoginMenu}
                    >
                      Login as School Administrator
                    </Link>
                    <div className="my-2 border-t border-softgray" />
                    <Link
                      to="/signup"
                      className="flex min-h-11 items-center rounded-lg px-3 text-base hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-charcoal"
                      onClick={closeLoginMenu}
                    >
                      Register your school
                    </Link>
                  </div>
                )}
              </div>
              <Link
                to="/signup"
                className={buttonStyles({ variant: 'secondary' })}
              >
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className="inline-flex h-11 min-h-11 w-11 min-w-11 items-center justify-center rounded-lg p-2 text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:hidden"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() =>
            setOpenMenuLocation((current) =>
              current === menuLocation ? null : menuLocation,
            )
          }
        >
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>

      <nav
        id="mobile-navigation"
        className={`${menuOpen ? 'grid' : 'hidden'} gap-1 border-t border-white/15 px-4 py-4 md:hidden`}
        aria-label="Mobile navigation"
      >
        <Link
          to="/"
          aria-current={homeActive ? 'page' : undefined}
          className={sectionLinkClass(homeActive, true)}
          onClick={closeMenu}
        >
          Home
        </Link>
        {sectionLinks.map(({ label, sectionId }) => {
          const active = highlightedSection === sectionId
          return (
            <Link
              key={sectionId}
              to={getPublicSectionHref(location.pathname, sectionId)}
              aria-current={active ? 'location' : undefined}
              className={sectionLinkClass(active, true)}
              onClick={closeMenu}
            >
              {label}
            </Link>
          )
        })}
        {!session ? (
          <>
            <div className="my-2 border-t border-white/15" />
            <Link
              to="/login?role=teacher"
              className={sectionLinkClass(false, true)}
              onClick={closeMenu}
            >
              Login as Teacher
            </Link>
            <Link
              to="/login?role=admin"
              className={sectionLinkClass(false, true)}
              onClick={closeMenu}
            >
              Login as School Administrator
            </Link>
            <div className="my-2 border-t border-white/15" />
            <Link
              to="/signup"
              className={sectionLinkClass(false, true)}
              onClick={closeMenu}
            >
              Register your school
            </Link>
            <Link
              to="/signup"
              className={`${sectionLinkClass(false, true)} font-semibold text-white`}
              onClick={closeMenu}
            >
              Get Started
            </Link>
          </>
        ) : (
          <>
            <Link
              to={dashboardPath}
              className={sectionLinkClass(false, true)}
              onClick={closeMenu}
            >
              Dashboard
            </Link>
            <button
              type="button"
              className={`${sectionLinkClass(false, true)} w-full cursor-pointer border-0 bg-transparent text-left`}
              onClick={() => void handleSignOut()}
            >
              Log out
            </button>
          </>
        )}
      </nav>
      {logoutError && (
        <p className="px-5 pb-3 text-center text-base text-white" role="alert">
          {logoutError}
        </p>
      )}
    </header>
  )
}
