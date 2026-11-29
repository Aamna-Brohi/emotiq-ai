import { createContext } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { SchoolSignupDetails } from '../services/auth'
import type { Profile, UserRole } from '../types/database'

export type AuthContextValue = {
  session: Session | null
  profile: Profile | null
  role: UserRole | null
  loading: boolean
  error: string | null
  signUp: (details: SchoolSignupDetails) => Promise<boolean>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextValue | null>(null)
