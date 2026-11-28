import { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Brand } from '../ui/Brand'
import { buttonStyles } from '../ui/buttonStyles'

const links = [
  { label: 'Home', href: '/' },
  { label: 'Features', href: '/#features' },
  { label: 'How it works', href: '/#how-it-works' },
]

export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)

  function closeMenu() {
    setMenuOpen(false)
  }

  return (
    <header className="sticky top-0 z-50 bg-charcoal text-white shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-4 sm:px-8 lg:px-10">
        <Brand light />

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main navigation">
          {links.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              className="text-sm font-medium text-white/75 transition hover:text-white"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/login"
            className={buttonStyles({
              variant: 'ghost',
              className: 'text-white hover:bg-white/10',
            })}
          >
            Log in
          </Link>
          <Link to="/signup" className={buttonStyles({ variant: 'secondary' })}>
            Get Started
          </Link>
        </div>

        <button
          type="button"
          className="rounded-lg p-2 text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white md:hidden"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>

      {menuOpen && (
        <nav
          id="mobile-navigation"
          className="grid gap-1 border-t border-white/15 px-5 py-4 md:hidden"
          aria-label="Mobile navigation"
        >
          {links.map(({ label, href }) => (
            <a
              key={label}
              href={href}
              className="rounded-lg px-3 py-2.5 text-sm font-medium text-white/80 hover:bg-white/10 hover:text-white"
              onClick={closeMenu}
            >
              {label}
            </a>
          ))}
          <div className="mt-3 grid grid-cols-2 gap-3">
            <Link
              to="/login"
              className={buttonStyles({
                variant: 'ghost',
                className: 'text-white hover:bg-white/10',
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
          </div>
        </nav>
      )}
    </header>
  )
}
