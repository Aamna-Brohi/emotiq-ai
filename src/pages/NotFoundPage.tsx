import { Link } from 'react-router-dom'
import { buttonStyles } from '../components/ui/buttonStyles'
import { Container } from '../components/ui/Container'

export function NotFoundPage() {
  return (
    <section className="py-24 text-center sm:py-32">
      <Container>
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-darkgray">
          404 · Page not found
        </p>
        <h1 className="mt-4 text-4xl font-semibold tracking-tight text-charcoal">
          This page doesn’t exist.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-darkgray">
          The link may be out of date, or the page may have moved.
        </p>
        <Link className={`${buttonStyles()} mt-8`} to="/">
          Back to home
        </Link>
      </Container>
    </section>
  )
}
