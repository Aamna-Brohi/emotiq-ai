import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { Input } from '../components/ui/Input'
import { useAuth } from '../contexts/useAuth'
import { getFriendlyAuthError } from '../services/auth'

type AuthPageProps = {
  mode: 'login' | 'signup'
}

function fieldValue(formData: FormData, name: string, trim = true) {
  const value = formData.get(name)
  if (typeof value !== 'string') return ''
  return trim ? value.trim() : value
}

export function AuthPage({ mode }: AuthPageProps) {
  const isSignup = mode === 'signup'
  const navigate = useNavigate()
  const { session, profile, loading, error: authError, signUp, signIn } = useAuth()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (!session || !profile || loading) return
    navigate(profile.role === 'admin' ? '/admin' : '/teacher', { replace: true })
  }, [loading, navigate, profile, session])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmitting(true)
    setMessage('')
    setFormError('')

    const formData = new FormData(event.currentTarget)

    try {
      if (isSignup) {
        const hasSession = await signUp({
          schoolName: fieldValue(formData, 'schoolName'),
          schoolEmail: fieldValue(formData, 'schoolEmail'),
          schoolType: fieldValue(formData, 'schoolType'),
          location: fieldValue(formData, 'location'),
          timings: fieldValue(formData, 'timings'),
          fullName: fieldValue(formData, 'fullName'),
          email: fieldValue(formData, 'email'),
          password: fieldValue(formData, 'password', false),
        })

        if (hasSession) {
          setMessage('Your school workspace is ready. Opening the administrator workspace.')
        } else {
          setMessage(
            'Check the administrator email address you entered for a confirmation link. After confirming, log in to finish setting up your school workspace.',
          )
        }
      } else {
        await signIn(
          fieldValue(formData, 'email'),
          fieldValue(formData, 'password', false),
        )
      }
    } catch (submitError: unknown) {
      setFormError(getFriendlyAuthError(submitError))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="flex items-center py-12 md:min-h-[calc(100vh-8rem)] md:py-16">
      <Container>
        <Card className={`mx-auto w-full p-6 md:p-8 ${isSignup ? 'max-w-[520px]' : 'max-w-[440px]'}`}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.08em] text-darkgray">
            {isSignup ? 'For your school' : 'School account sign-in'}
          </p>
          <h1 className="text-2xl leading-tight font-semibold tracking-tight text-charcoal md:text-3xl">
            {isSignup ? 'Create your school account' : 'Log in to EMOTIQ'}
          </h1>
          <p className="mt-2 text-sm leading-6 text-darkgray md:text-base md:leading-[1.6]">
            {isSignup
              ? 'Set up an administrator account to plan and track emotional intelligence lessons across your school.'
              : 'Sign in to open your school’s emotional intelligence curriculum workspace.'}
          </p>

          <form
            className="mt-6 grid gap-4"
            onSubmit={handleSubmit}
            aria-busy={isSubmitting}
          >
            {isSignup && (
              <>
                <Input
                  label="School name"
                  name="schoolName"
                  autoComplete="organization"
                  required
                />
                <Input
                  label="School email"
                  name="schoolEmail"
                  type="email"
                  autoComplete="organization"
                  required
                />
                <Input
                  label="School type"
                  name="schoolType"
                  placeholder="For example, public or private"
                  required
                />
                <Input
                  label="School location"
                  name="location"
                  autoComplete="address-level2"
                  required
                />
                <Input
                  label="School timings (optional)"
                  name="timings"
                  placeholder="For example, 8:00 am–2:00 pm"
                />
                <Input label="Administrator name" name="fullName" autoComplete="name" required />
              </>
            )}
            <Input
              label={isSignup ? 'Administrator email' : 'Email address'}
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
              minLength={6}
              required
            />
            <Button className="mt-1 w-full" type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? isSignup
                  ? 'Creating school account…'
                  : 'Logging in…'
                : isSignup
                  ? 'Create school account'
                  : 'Log in'}
            </Button>
          </form>

          {(formError || authError) && (
            <p
              className="mt-4 rounded-lg border border-softgray bg-white p-3 text-sm leading-6 text-charcoal"
              role="alert"
            >
              {formError || authError}
            </p>
          )}

          {message && (
            <p
              className="mt-4 rounded-lg bg-ivory p-3 text-sm leading-6 text-charcoal"
              role="status"
            >
              {message}
            </p>
          )}

          <p className="mt-4 text-center text-sm text-darkgray">
            {isSignup ? 'Already have a school account?' : 'New to EMOTIQ?'}{' '}
            <Link
              className="inline-flex min-h-11 items-center rounded-sm px-1 font-semibold text-charcoal underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal"
              to={isSignup ? '/login' : '/signup'}
            >
              {isSignup ? 'Log in' : 'Register your school'}
            </Link>
          </p>
        </Card>
      </Container>
    </section>
  )
}
