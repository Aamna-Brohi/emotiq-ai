import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { Input } from '../components/ui/Input'
import { useAuth } from '../contexts/useAuth'
import { getFriendlyAuthError } from '../services/auth'

type AuthPageProps = {
  mode: 'login' | 'signup'
}

type FieldErrors = Record<string, string>
type LoginRole = 'teacher' | 'admin'

const schoolTypes = ['Private', 'Government', 'Semi-government', 'Other']
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function fieldValue(formData: FormData, name: string, trim = true) {
  const value = formData.get(name)
  if (typeof value !== 'string') return ''
  return trim ? value.trim() : value
}

function validateSignup(formData: FormData): FieldErrors {
  const errors: FieldErrors = {}
  const requiredFields = [
    ['schoolName', 'Enter your school name.'],
    ['schoolEmail', 'Enter your school email.'],
    ['location', 'Enter your school location.'],
    ['fullName', 'Enter your name.'],
    ['email', 'Enter your email.'],
    ['password', 'Enter a password.'],
    ['confirmPassword', 'Confirm your password.'],
  ]

  requiredFields.forEach(([name, message]) => {
    if (!fieldValue(formData, name, name !== 'password' && name !== 'confirmPassword')) {
      errors[name] = message
    }
  })

  const schoolEmail = fieldValue(formData, 'schoolEmail')
  if (schoolEmail && !emailPattern.test(schoolEmail)) {
    errors.schoolEmail = 'Enter a valid school email address.'
  }

  const email = fieldValue(formData, 'email')
  if (email && !emailPattern.test(email)) {
    errors.email = 'Enter a valid email address.'
  }

  if (!schoolTypes.includes(fieldValue(formData, 'schoolType'))) {
    errors.schoolType = 'Choose a school type.'
  }

  const password = fieldValue(formData, 'password', false)
  if (password && password.length < 8) {
    errors.password = 'Use at least eight characters.'
  }

  const confirmPassword = fieldValue(formData, 'confirmPassword', false)
  if (confirmPassword && password !== confirmPassword) {
    errors.confirmPassword = 'The passwords do not match.'
  }

  return errors
}

export function AuthPage({ mode }: AuthPageProps) {
  const isSignup = mode === 'signup'
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { session, profile, loading, error: authError, signUp, signIn, signOut } =
    useAuth()
  const selectedRole: LoginRole =
    searchParams.get('role') === 'admin' ? 'admin' : 'teacher'
  const mismatchSession = useRef<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [passwordVisible, setPasswordVisible] = useState(false)
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [message, setMessage] = useState('')
  const [formError, setFormError] = useState('')

  useEffect(() => {
    if (!session || !profile || loading) return

    if (!isSignup && profile.role !== selectedRole) {
      if (mismatchSession.current === session.user.id) return
      mismatchSession.current = session.user.id

      const mismatchMessage =
        profile.role === 'teacher'
          ? 'This account is a teacher account. Please use Login as Teacher.'
          : 'This account is a school administrator account. Please use Login as School Administrator.'

      setIsSubmitting(true)
      void signOut()
        .then(() => setFormError(mismatchMessage))
        .catch((signOutError: unknown) => {
          setFormError(
            `${mismatchMessage} ${getFriendlyAuthError(signOutError)}`,
          )
        })
        .finally(() => setIsSubmitting(false))
      return
    }

    navigate(profile.role === 'admin' ? '/admin' : '/teacher', { replace: true })
  }, [isSignup, loading, navigate, profile, selectedRole, session, signOut])

  function chooseLoginRole(role: LoginRole) {
    mismatchSession.current = null
    setFormError('')
    setFieldErrors({})
    setSearchParams({ role }, { replace: true })
  }

  function clearFieldError(name: string) {
    setFieldErrors((current) => {
      if (!current[name]) return current
      const next = { ...current }
      delete next[name]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setFormError('')

    const formData = new FormData(event.currentTarget)
    if (isSignup) {
      const errors = validateSignup(formData)
      setFieldErrors(errors)
      if (Object.keys(errors).length > 0) return
    } else {
      mismatchSession.current = null
      setFieldErrors({})
    }

    setIsSubmitting(true)
    try {
      if (isSignup) {
        const hasSession = await signUp({
          schoolName: fieldValue(formData, 'schoolName'),
          schoolEmail: fieldValue(formData, 'schoolEmail'),
          schoolType: fieldValue(formData, 'schoolType'),
          location: fieldValue(formData, 'location'),
          timings: '',
          fullName: fieldValue(formData, 'fullName'),
          email: fieldValue(formData, 'email'),
          password: fieldValue(formData, 'password', false),
        })

        if (hasSession) {
          navigate('/admin', { replace: true })
        } else {
          setMessage(
            'Check your email for a confirmation link. After confirming, log in to open your school workspace.',
          )
        }
      } else {
        await signIn(
          fieldValue(formData, 'email'),
          fieldValue(formData, 'password', false),
        )
      }
    } catch (submitError: unknown) {
      const errorMessage = getFriendlyAuthError(submitError)
      setFormError(
        isSignup && errorMessage.includes('six characters')
          ? 'Choose a password with at least eight characters.'
          : errorMessage,
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="flex items-center py-12 md:min-h-[calc(100vh-8rem)] md:py-16">
      <Container>
        <Card
          className={`mx-auto w-full p-5 md:p-8 ${
            isSignup ? 'max-w-[520px]' : 'max-w-[440px]'
          }`}
        >
          {!isSignup && (
            <div
              className="mb-5 grid grid-cols-2 rounded-xl border border-softgray bg-ivory p-1"
              role="group"
              aria-label="Choose login account type"
            >
              {([
                ['teacher', 'Teacher'],
                ['admin', 'School administrator'],
              ] as const).map(([role, label]) => {
                const selected = selectedRole === role
                return (
                  <button
                    key={role}
                    type="button"
                    className={`min-h-11 rounded-lg px-2 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal sm:text-base ${
                      selected
                        ? 'bg-charcoal text-white'
                        : 'text-darkgray hover:bg-white'
                    }`}
                    aria-pressed={selected}
                    onClick={() => chooseLoginRole(role)}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          )}
          <h1 className="font-heading text-3xl font-semibold leading-tight text-charcoal md:text-4xl">
            {isSignup
              ? 'Register your school'
              : selectedRole === 'admin'
                ? 'School administrator login'
                : 'Teacher login'}
          </h1>
          <p className="mt-2 text-base leading-[1.6] text-darkgray">
            {isSignup
              ? 'Create an administrator account for your school.'
              : selectedRole === 'admin'
                ? 'Sign in to manage your school’s emotional intelligence curriculum.'
                : 'Sign in with the account created by your school administrator.'}
          </p>

          <form
            className={`mt-6 grid gap-4 ${
              isSignup ? 'md:grid-cols-2' : 'grid-cols-1'
            }`}
            onSubmit={handleSubmit}
            aria-busy={isSubmitting}
            noValidate={isSignup}
          >
            {isSignup && (
              <>
                <div className="md:col-span-2">
                  <Input
                    label="School name"
                    name="schoolName"
                    autoComplete="organization"
                    required
                    error={fieldErrors.schoolName}
                    onChange={() => clearFieldError('schoolName')}
                  />
                </div>
                <Input
                  label="School email"
                  name="schoolEmail"
                  type="email"
                  autoComplete="work email"
                  required
                  error={fieldErrors.schoolEmail}
                  onChange={() => clearFieldError('schoolEmail')}
                />
                <div className="grid gap-2">
                  <label
                    className="text-base font-medium text-charcoal"
                    htmlFor="schoolType"
                  >
                    School type
                  </label>
                  <select
                    id="schoolType"
                    name="schoolType"
                    defaultValue=""
                    required
                    aria-invalid={fieldErrors.schoolType ? true : undefined}
                    aria-describedby={
                      fieldErrors.schoolType ? 'schoolType-error' : undefined
                    }
                    className={`box-border h-11 min-h-11 w-full rounded-xl border bg-white px-3 py-2 text-base leading-6 text-charcoal outline-none transition focus:border-charcoal focus:ring-2 focus:ring-charcoal/10 ${
                      fieldErrors.schoolType
                        ? 'border-charcoal'
                        : 'border-softgray'
                    }`}
                    onChange={() => clearFieldError('schoolType')}
                  >
                    <option value="" disabled>
                      Select a school type
                    </option>
                    {schoolTypes.map((schoolType) => (
                      <option key={schoolType} value={schoolType}>
                        {schoolType}
                      </option>
                    ))}
                  </select>
                  {fieldErrors.schoolType && (
                    <p
                      id="schoolType-error"
                      className="text-sm leading-5 text-darkgray"
                      role="alert"
                    >
                      {fieldErrors.schoolType}
                    </p>
                  )}
                </div>
                <Input
                  label="Location"
                  name="location"
                  autoComplete="address-level2"
                  required
                  error={fieldErrors.location}
                  onChange={() => clearFieldError('location')}
                />
                <Input
                  label="Your name"
                  name="fullName"
                  autoComplete="name"
                  required
                  error={fieldErrors.fullName}
                  onChange={() => clearFieldError('fullName')}
                />
                <div className="md:col-span-2">
                  <Input
                    label="Your email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    error={fieldErrors.email}
                    onChange={() => clearFieldError('email')}
                  />
                </div>
              </>
            )}

            {!isSignup && (
              <Input
                label="Email"
                name="email"
                type="email"
                autoComplete="email"
                required
              />
            )}

            <div className="relative">
              <Input
                label="Password"
                name="password"
                type={passwordVisible ? 'text' : 'password'}
                autoComplete={isSignup ? 'new-password' : 'current-password'}
                minLength={isSignup ? 8 : undefined}
                required
                className="pr-14"
                error={fieldErrors.password}
                onChange={() => {
                  clearFieldError('password')
                  clearFieldError('confirmPassword')
                }}
              />
              <button
                type="button"
                className="absolute right-1 top-8 inline-flex h-11 min-h-11 min-w-11 items-center justify-center rounded-lg text-darkgray hover:bg-ivory focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal"
                aria-label={
                  passwordVisible ? 'Hide passwords' : 'Show passwords'
                }
                aria-pressed={passwordVisible}
                onClick={() => setPasswordVisible((visible) => !visible)}
              >
                {passwordVisible ? (
                  <EyeOff aria-hidden="true" className="h-5 w-5" />
                ) : (
                  <Eye aria-hidden="true" className="h-5 w-5" />
                )}
              </button>
            </div>

            {isSignup && (
              <Input
                label="Confirm password"
                name="confirmPassword"
                type={passwordVisible ? 'text' : 'password'}
                autoComplete="new-password"
                minLength={8}
                required
                error={fieldErrors.confirmPassword}
                onChange={() => clearFieldError('confirmPassword')}
              />
            )}

            <Button
              className={`mt-1 w-full ${isSignup ? 'md:col-span-2' : ''}`}
              type="submit"
              disabled={isSubmitting || loading}
            >
              {isSubmitting
                ? isSignup
                  ? 'Registering school…'
                  : 'Logging in…'
                : isSignup
                  ? 'Register school'
                  : 'Log in'}
            </Button>
          </form>

          {(formError || authError) && (
            <p
              className="mt-4 rounded-lg border border-softgray bg-white p-3 text-base leading-6 text-charcoal"
              role="alert"
            >
              {formError || authError}
            </p>
          )}

          {message && (
            <p
              className="mt-4 rounded-lg bg-ivory p-3 text-base leading-6 text-charcoal"
              role="status"
            >
              {message}
            </p>
          )}

          <p className="mt-4 text-center text-base text-darkgray">
            {isSignup ? 'Already registered?' : 'New school?'}{' '}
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
