import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { Input } from '../components/ui/Input'

type AuthPageProps = {
  mode: 'login' | 'signup'
}

export function AuthPage({ mode }: AuthPageProps) {
  const isSignup = mode === 'signup'
  const [notice, setNotice] = useState('')

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setNotice('Authentication is not connected yet. Your information was not sent.')
  }

  return (
    <section className="py-12 md:py-20">
      <Container>
        <Card className="mx-auto max-w-2xl p-5 md:p-6">
          <p className="mb-3 text-base font-semibold uppercase tracking-[0.12em] text-darkgray">
            {isSignup ? 'For your school' : 'School administrator sign-in'}
          </p>
          <h1 className="text-4xl leading-tight font-semibold tracking-tight text-charcoal md:text-6xl">
            {isSignup ? 'Create your school account' : 'Log in to EMOTIQ'}
          </h1>
          <p className="mt-3 text-base leading-7 text-darkgray">
            {isSignup
              ? 'Get your school ready to plan and track emotional intelligence lessons.'
              : 'Sign in to continue to your school’s EI curriculum workspace.'}
          </p>

          <form className="mt-8 grid gap-5" onSubmit={handleSubmit}>
            {isSignup && (
              <>
                <Input
                  label="School name"
                  name="schoolName"
                  autoComplete="organization"
                  required
                />
                <Input label="Your name" name="name" autoComplete="name" required />
              </>
            )}
            <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
            <Input
              label="Password"
              name="password"
              type="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              required
            />
            <Button className="mt-1 w-full" type="submit">
              {isSignup ? 'Create account' : 'Log in'}
            </Button>
          </form>

          {notice && (
            <p
              className="mt-4 rounded-lg bg-ivory p-3 text-base leading-7 text-darkgray"
              role="status"
            >
              {notice}
            </p>
          )}

          <p className="mt-6 text-center text-base text-darkgray">
            {isSignup ? 'Already have an account?' : 'New to EMOTIQ?'}{' '}
            <Link
              className="inline-flex min-h-11 items-center rounded-sm px-1 font-semibold text-charcoal underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal"
              to={isSignup ? '/login' : '/signup'}
            >
              {isSignup ? 'Log in' : 'Get Started'}
            </Link>
          </p>
        </Card>
      </Container>
    </section>
  )
}
