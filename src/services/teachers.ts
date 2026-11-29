import { FunctionsHttpError } from '@supabase/supabase-js'
import { getSupabaseClient } from './supabase'

export type CreateTeacherInput = {
  name: string
  email: string
  temporaryPassword: string
  speciality: string
  classId: string | null
}

type CreateTeacherResponse = {
  teacherId: string
  profileId: string
}

export async function createSchoolTeacher(
  input: CreateTeacherInput,
): Promise<CreateTeacherResponse> {
  const { data, error } = await getSupabaseClient().functions.invoke<CreateTeacherResponse>(
    'create-teacher',
    {
      body: input,
    },
  )

  if (error instanceof FunctionsHttpError) {
    const responseBody: unknown = await error.context.clone().json()
    if (
      typeof responseBody === 'object' &&
      responseBody !== null &&
      'error' in responseBody &&
      typeof responseBody.error === 'string'
    ) {
      throw new Error(responseBody.error)
    }
  }
  if (error) throw error
  if (!data?.teacherId || !data.profileId) {
    throw new Error('The teacher account could not be created. Please try again.')
  }
  return data
}
