import { Link } from 'react-router-dom'
import { Brand } from '../ui/Brand'
import { Container } from '../ui/Container'

export function Footer() {
  return (
    <footer className="bg-charcoal py-10 text-white">
      <Container className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="grid gap-3">
          <Brand light />
          <p className="max-w-sm text-sm text-white/70">
            Emotional Intelligence, Every School Day.
          </p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-3 text-sm text-white/75" aria-label="Footer navigation">
          <a className="hover:text-white" href="/#features">Features</a>
          <a className="hover:text-white" href="/#how-it-works">How it works</a>
          <Link className="hover:text-white" to="/login">Log in</Link>
          <Link className="hover:text-white" to="/signup">Get Started</Link>
        </nav>
      </Container>
    </footer>
  )
}
