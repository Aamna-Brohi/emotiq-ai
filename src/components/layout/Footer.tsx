import { Link } from 'react-router-dom'
import { Brand } from '../ui/Brand'
import { Container } from '../ui/Container'

export function Footer() {
  return (
    <footer className="bg-charcoal py-12 text-white md:py-16">
      <Container className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-3">
          <Brand light />
          <p className="max-w-sm text-base leading-7 text-white/70">
            Emotional Intelligence, Every School Day.
          </p>
        </div>
        <nav
          className="flex flex-wrap gap-x-6 gap-y-2 text-base text-white/75"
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
