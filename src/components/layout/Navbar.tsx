import { useEffect, useRef, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { Brand } from '../ui/Brand'
import { buttonStyles } from '../ui/buttonStyles'
import { useAuth } from '../../contexts/useAuth'
import { getFriendlyAuthError } from '../../services/auth'

const links = [
  { label: 'Home', href: '/' },
  { label: 'Features', href: '/#features' },
  { label: 'How it works', href: '/#how-it-works' },
]

export function Navbar() {
  const navigate = useNavigate()
  const { session, profile, signOut } = useAuth()
  const [menuOpen, setMenuOpen] = useState(false)
  const [logoutError, setLogoutError] = useState('')
  const menuButtonRef = useRef<HTMLButtonElement>(null)

  function closeMenu() {
    setMenuOpen(false)
  }

  async function handleSignOut() {
    setLogoutError('')
    try {
      await signOut()
      closeMenu()
      navigate('/')
    } catch (signOutError: unknown) {
      setLogoutError(getFriendlyAuthError(signOutError))
    }
  }

  const workspacePath = profile?.role === 'admin' ? '/admin' : '/teacher'

  useEffect(() => {
    if (!menuOpen) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [menuOpen])

  return (
    <header className="sticky top-0 z-50 bg-charcoal text-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Brand light />

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {links.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              className="inline-flex min-h-11 items-center rounded-sm text-sm font-medium text-white/75 transition hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:text-base"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {session ? (
            <>
              {profile && (
                <Link
                  to={workspacePath}
                  className={buttonStyles({
                    variant: 'ghost',
                    className: 'text-white hover:bg-white/10 focus-visible:outline-white',
                  })}
                >
                  Workspace
                </Link>
              )}
              <button
                type="button"
                className={buttonStyles({
                  variant: 'secondary',
                  className: 'cursor-pointer',
                })}
                onClick={() => void handleSignOut()}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={buttonStyles({
                  variant: 'ghost',
                  className: 'text-white hover:bg-white/10 focus-visible:outline-white',
                })}
              >
                Log in
              </Link>
              <Link to="/signup" className={buttonStyles({ variant: 'secondary' })}>
                Get Started
              </Link>
            </>
          )}
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg p-2 text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:hidden"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>

      <nav
        id="mobile-navigation"
        className={`${menuOpen ? 'grid' : 'hidden'} gap-1 border-t border-white/15 px-5 py-4 md:hidden`}
        aria-label="Mobile navigation"
      >
        {links.map(({ label, href }) => (
          <a
            key={label}
            href={href}
            className="flex min-h-11 items-center rounded-lg px-3 py-3 text-base font-medium text-white/80 hover:bg-white/10 hover:text-white"
            onClick={closeMenu}
          >
            {label}
          </a>
        ))}
        <div className="mt-3 grid grid-cols-2 gap-3">
          {session ? (
            <>
              {profile && (
                <Link
                  to={workspacePath}
                  className={buttonStyles({ variant: 'secondary' })}
                  onClick={closeMenu}
                >
                  Workspace
                </Link>
              )}
              <button
                type="button"
                className={buttonStyles({
                  variant: 'ghost',
                  className: 'cursor-pointer text-white hover:bg-white/10',
                })}
                onClick={() => void handleSignOut()}
              >
                Log out
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className={buttonStyles({
                  variant: 'ghost',
                  className: 'text-white hover:bg-white/10 focus-visible:outline-white',
                })}
                onClick={closeMenu}
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className={buttonStyles({ variant: 'secondary' })}
                onClick={closeMenu}
              >
                Get Started
              </Link>
            </>
          )}
        </div>
      </nav>
      {logoutError && (
        <p className="px-5 pb-3 text-center text-base text-white" role="alert">
          {logoutError}
        </p>
      )}
    </header>
  )
}
