import type { SupabaseClient, User } from '@supabase/supabase-js'
import type { Database, Profile } from '../types/database'

export type SchoolSignupDetails = {
  schoolName: string
  schoolEmail: string
  schoolType: string
  location: string
  timings: string
  fullName: string
  email: string
  password: string
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function metadataString(
  metadata: Record<string, unknown>,
  key: string,
): string | null {
  const value = metadata[key]
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

export async function getOrCreateProfile(
  client: SupabaseClient<Database>,
  user: User,
): Promise<Profile> {
  const { data: existingProfile, error: profileError } = await client
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle()

  if (profileError) throw profileError
  if (existingProfile) return existingProfile

  const metadata = isRecord(user.user_metadata) ? user.user_metadata : null
  if (!metadata || metadata.role !== 'admin') {
    throw new Error(
      'Your school profile is not set up yet. Ask your school administrator to create your account.',
    )
  }

  const schoolName = metadataString(metadata, 'school_name')
  const schoolEmail = metadataString(metadata, 'school_email')
  const schoolType = metadataString(metadata, 'school_type')
  const location = metadataString(metadata, 'location')
  const fullName = metadataString(metadata, 'full_name')
  const timings = metadataString(metadata, 'timings') ?? ''

  if (!schoolName || !schoolEmail || !schoolType || !location || !fullName) {
    throw new Error(
      'Your account is missing school details. Contact EMOTIQ support to finish setting it up.',
    )
  }

  const { data: school, error: schoolError } = await client
    .from('schools')
    .insert({
      school_name: schoolName,
      email: schoolEmail,
      school_type: schoolType,
      location,
      timings: timings || null,
      created_by: user.id,
    })
    .select('id')
    .single()

  if (schoolError) throw schoolError

  const { data: profile, error: createProfileError } = await client
    .from('profiles')
    .insert({
      id: user.id,
      role: 'admin',
      school_id: school.id,
      full_name: fullName,
    })
    .select('*')
    .single()

  if (createProfileError) {
    const { error: cleanupError } = await client
      .from('schools')
      .delete()
      .eq('id', school.id)

    if (cleanupError) {
      throw new Error(
        `Your account was created, but school setup failed: ${createProfileError.message}. The school record could not be removed: ${cleanupError.message}.`,
      )
    }

    throw new Error(
      `Your account was created, but school setup failed: ${createProfileError.message}. Sign in again to retry.`,
    )
  }

  return profile
}

export function getFriendlyAuthError(error: unknown): string {
  const message = error instanceof Error ? error.message : ''
  const normalized = message.toLowerCase()

  if (normalized.includes('invalid login credentials')) {
    return 'That email and password do not match. Check them and try again.'
  }
  if (normalized.includes('already registered') || normalized.includes('already exists')) {
    return 'An account already uses this email. Try logging in instead.'
  }
  if (normalized.includes('password should be at least')) {
    return 'Choose a password with at least six characters.'
  }
  if (normalized.includes('email not confirmed')) {
    return 'Confirm your email using the link we sent, then log in.'
  }
  if (normalized.includes('row-level security')) {
    return 'Your school account could not be set up. Check that the EMOTIQ database migration has been run, then try again.'
  }
  if (normalized.includes('failed to fetch')) {
    return 'We could not reach the school account service. Check your connection and try again.'
  }
  if (message) return message

  return 'We could not complete that request. Please try again.'
}
