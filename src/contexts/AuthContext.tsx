import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Session, SupabaseClient } from '@supabase/supabase-js'
import { getOrCreateProfile, type SchoolSignupDetails } from '../services/auth'
import { getSupabaseClient } from '../services/supabase'
import type { Database, Profile } from '../types/database'
import { AuthContext } from './auth-context'

type AuthProviderProps = {
  children: ReactNode
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [initialClientState] = useState(() => {
    try {
      return { client: getSupabaseClient(), error: null }
    } catch (clientError) {
      return {
        client: null,
        error:
          clientError instanceof Error
            ? clientError.message
            : 'Supabase is not configured.',
      }
    }
  })
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(initialClientState.client !== null)
  const [error, setError] = useState<string | null>(initialClientState.error)
  const clientRef = useRef<SupabaseClient<Database> | null>(
    initialClientState.client,
  )
  const profileRequests = useRef(new Map<string, Promise<Profile>>())

  const resolveProfile = useCallback(
    (userId: string, user: Parameters<typeof getOrCreateProfile>[1]) => {
      const activeRequest = profileRequests.current.get(userId)
      if (activeRequest) return activeRequest

      const client = clientRef.current ?? getSupabaseClient()
      clientRef.current = client
      const request = getOrCreateProfile(client, user).finally(() => {
        profileRequests.current.delete(userId)
      })
      profileRequests.current.set(userId, request)
      return request
    },
    [],
  )

  useEffect(() => {
    let active = true
    let authEventVersion = 0
    if (!clientRef.current) return

    const authState = clientRef.current.auth.onAuthStateChange(
      (_event, nextSession) => {
        const eventVersion = ++authEventVersion
        setSession(nextSession)
        setError(null)

        if (!nextSession) {
          setProfile(null)
          setLoading(false)
          return
        }

        setLoading(true)
        window.setTimeout(() => {
          void resolveProfile(nextSession.user.id, nextSession.user)
            .then((nextProfile) => {
              if (!active || eventVersion !== authEventVersion) return
              setProfile(nextProfile)
              setLoading(false)
            })
            .catch((profileError: unknown) => {
              if (!active || eventVersion !== authEventVersion) return
              setProfile(null)
              setError(
                profileError instanceof Error
                  ? profileError.message
                  : 'We could not load your school profile.',
              )
              setLoading(false)
            })
        }, 0)
      },
    )

    return () => {
      active = false
      authState.data.subscription.unsubscribe()
    }
  }, [resolveProfile])

  const signUp = useCallback(
    async (details: SchoolSignupDetails) => {
      const client = clientRef.current ?? getSupabaseClient()
      clientRef.current = client
      const { data, error: signUpError } = await client.auth.signUp({
        email: details.email,
        password: details.password,
        options: {
          data: {
            role: 'admin',
            school_name: details.schoolName,
            school_email: details.schoolEmail,
            school_type: details.schoolType,
            location: details.location,
            timings: details.timings,
            full_name: details.fullName,
          },
        },
      })

      if (signUpError) throw signUpError

      if (!data.session) {
        setSession(null)
        setProfile(null)
        setLoading(false)
        return false
      }

      if (!data.user) {
        throw new Error('Supabase created a session without returning the account.')
      }

      setSession(data.session)
      setLoading(true)
      const nextProfile = await resolveProfile(data.user.id, data.user)
      setProfile(nextProfile)
      setError(null)
      setLoading(false)
      return true
    },
    [resolveProfile],
  )

  const signIn = useCallback(
    async (email: string, password: string) => {
      const client = clientRef.current ?? getSupabaseClient()
      clientRef.current = client
      const { data, error: signInError } = await client.auth.signInWithPassword({
        email,
        password,
      })

      if (signInError) throw signInError

      setSession(data.session)
      setLoading(true)
      const nextProfile = await resolveProfile(data.user.id, data.user)
      setProfile(nextProfile)
      setError(null)
      setLoading(false)
    },
    [resolveProfile],
  )

  const signOut = useCallback(async () => {
    const client = clientRef.current ?? getSupabaseClient()
    const { error: signOutError } = await client.auth.signOut()
    if (signOutError) throw signOutError
    setSession(null)
    setProfile(null)
    setError(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        role: profile?.role ?? null,
        loading,
        error,
        signUp,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
