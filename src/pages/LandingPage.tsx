import { Link } from 'react-router-dom'
import { Button, buttonStyles } from '../components/ui/Button'
import { Container } from '../components/ui/Container'

export function LandingPage() {
  return (
    <section className="py-24 text-center sm:py-32">
      <Container>
        <h1 className="mx-auto max-w-4xl text-4xl font-semibold tracking-tight text-charcoal sm:text-6xl">
          Emotional Intelligence, Every School Day.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-darkgray">
          A thoughtful curriculum and lesson planning experience for every school.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Button>Get Started</Button>
          <Link className={buttonStyles({ variant: 'secondary' })} to="/login">
            Log in
          </Link>
        </div>
      </Container>
    </section>
  )
}
