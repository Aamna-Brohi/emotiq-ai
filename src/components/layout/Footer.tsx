import { Link } from 'react-router-dom'
import { Brand } from '../ui/Brand'
import { Container } from '../ui/Container'

export function Footer() {
  return (
    <footer className="bg-charcoal py-10 text-white">
      <Container className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-3">
          <Brand light />
          <p className="max-w-sm text-sm leading-6 text-white/70">
            Emotional Intelligence, Every School Day.
          </p>
        </div>
        <nav
          className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-white/75 md:text-base"
          aria-label="Footer navigation"
        >
          <a
            className="inline-flex min-h-11 items-center rounded-sm hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            href="/#features"
          >
            Features
          </a>
          <a
            className="inline-flex min-h-11 items-center rounded-sm hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            href="/#how-it-works"
          >
            How it works
          </a>
          <Link
            className="inline-flex min-h-11 items-center rounded-sm hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            to="/login"
          >
            Log in
          </Link>
          <Link
            className="inline-flex min-h-11 items-center rounded-sm hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            to="/signup"
          >
            Get Started
          </Link>
        </nav>
      </Container>
    </footer>
  )
}
