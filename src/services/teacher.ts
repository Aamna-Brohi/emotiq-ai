import { getSupabaseClient } from './supabase'
import type { Database } from '../types/database'

export type TeacherWorkspace = {
  teacher: Database['public']['Tables']['teachers']['Row']
  classes: Database['public']['Tables']['classes']['Row'][]
}

export async function getTeacherWorkspace(
  profileId: string,
  schoolId: string,
): Promise<TeacherWorkspace> {
  const client = getSupabaseClient()
  const { data: teacher, error: teacherError } = await client
    .from('teachers')
    .select('*')
    .eq('profile_id', profileId)
    .eq('school_id', schoolId)
    .maybeSingle()
  if (teacherError) throw teacherError
  if (!teacher) {
    throw new Error('Your teacher profile is not available. Ask your administrator to check your account.')
  }

  const { data: classes, error: classesError } = await client
    .from('classes')
    .select('*')
    .eq('teacher_id', teacher.id)
    .eq('school_id', schoolId)
    .order('grade', { ascending: true })
    .order('section', { ascending: true })
  if (classesError) throw classesError

  return { teacher, classes }
}
