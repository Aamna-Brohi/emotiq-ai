import { LogOut } from 'lucide-react'
import { Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/useAuth'
import { getFriendlyAuthError } from '../../services/auth'
import { Brand } from '../ui/Brand'
import { buttonStyles } from '../ui/buttonStyles'
import { Container } from '../ui/Container'
import { useState } from 'react'

export function TeacherShell() {
  const { profile, signOut } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')

  async function handleSignOut() {
    setError('')
    try {
      await signOut()
      navigate('/login', { replace: true })
    } catch (signOutError: unknown) {
      setError(getFriendlyAuthError(signOutError))
    }
  }

  return (
    <div className="min-h-screen bg-ivory">
      <header className="border-b border-softgray bg-white">
        <Container className="flex h-16 items-center justify-between">
          <Brand />
          <div className="flex items-center gap-3">
            <span className="hidden text-sm text-darkgray sm:inline">
              {profile?.full_name}
            </span>
            <button
              type="button"
              className={buttonStyles({ variant: 'secondary', className: 'gap-2' })}
              onClick={() => void handleSignOut()}
            >
              <LogOut aria-hidden="true" className="h-4 w-4" />
              Log out
            </button>
          </div>
        </Container>
      </header>
      {error && (
        <Container>
          <p className="pt-4 text-sm text-charcoal" role="alert">{error}</p>
        </Container>
      )}
      <main className="py-12 md:py-16">
        <Container>
          <Outlet />
        </Container>
      </main>
    </div>
  )
}
