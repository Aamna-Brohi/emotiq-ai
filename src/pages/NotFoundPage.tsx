import { Link } from 'react-router-dom'
import { buttonStyles } from '../components/ui/buttonStyles'
import { Container } from '../components/ui/Container'

export function NotFoundPage() {
  return (
    <section className="py-12 text-center md:py-20">
      <Container>
        <p className="text-base font-semibold uppercase tracking-[0.12em] text-darkgray">
          404 · Page not found
        </p>
        <h1 className="mt-4 text-4xl leading-tight font-semibold tracking-tight text-charcoal md:text-6xl">
          This page doesn’t exist.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-base leading-7 text-darkgray">
          The link may be out of date, or the page may have moved.
        </p>
        <Link className={`${buttonStyles()} mt-8`} to="/">
          Back to home
        </Link>
      </Container>
    </section>
  )
}
