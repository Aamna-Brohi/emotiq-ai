import { getSupabaseClient } from './supabase'
import type { Database } from '../types/database'

export type SchoolClassInput = {
  grade: string
  section: string
  student_count: number
  lesson_duration: number
  teacher_id: string | null
}

export type SchoolClass = Database['public']['Tables']['classes']['Row'] & {
  teacher_name: string | null
}

export type SchoolTeacher = Database['public']['Tables']['teachers']['Row'] & {
  assigned_class: string | null
  assigned_class_id: string | null
}

export type SchoolProfileInput = {
  school_name: string
  email: string
  school_type: string
  location: string
  timings: string
}

export type AdminOverview = {
  classCount: number
  teacherCount: number
  approvedLessonCount: number
  completedLessonCount: number
  schoolProfileComplete: boolean
}

export async function getAdminOverview(schoolId: string): Promise<AdminOverview> {
  const client = getSupabaseClient()
  const [classes, teachers, approvedLessons, completedLessons, school] =
    await Promise.all([
      client.from('classes').select('id', { count: 'exact', head: true }).eq('school_id', schoolId),
      client.from('teachers').select('id', { count: 'exact', head: true }).eq('school_id', schoolId),
      client
        .from('lesson_plans')
        .select('id', { count: 'exact', head: true })
        .eq('school_id', schoolId)
        .eq('status', 'approved'),
      client
        .from('lesson_records')
        .select('id', { count: 'exact', head: true })
        .eq('school_id', schoolId)
        .eq('completion_status', 'completed'),
      client
        .from('schools')
        .select('school_name,email,school_type,location')
        .eq('id', schoolId)
        .maybeSingle(),
    ])

  const errors = [
    classes.error,
    teachers.error,
    approvedLessons.error,
    completedLessons.error,
    school.error,
  ]
  const error = errors.find((result) => result !== null)
  if (error) throw error

  return {
    classCount: classes.count ?? 0,
    teacherCount: teachers.count ?? 0,
    approvedLessonCount: approvedLessons.count ?? 0,
    completedLessonCount: completedLessons.count ?? 0,
    schoolProfileComplete: Boolean(
      school.data?.school_name &&
        school.data.email &&
        school.data.school_type &&
        school.data.location,
    ),
  }
}

export async function listSchoolClasses(schoolId: string): Promise<SchoolClass[]> {
  const client = getSupabaseClient()
  const [classesResult, teachersResult] = await Promise.all([
    client
      .from('classes')
      .select('*')
      .eq('school_id', schoolId)
      .order('grade', { ascending: true })
      .order('section', { ascending: true }),
    client.from('teachers').select('id,name').eq('school_id', schoolId),
  ])
  if (classesResult.error) throw classesResult.error
  if (teachersResult.error) throw teachersResult.error

  const teachers = new Map(
    teachersResult.data.map((teacher) => [teacher.id, teacher.name]),
  )

  return classesResult.data.map((schoolClass) => ({
    ...schoolClass,
    teacher_name: schoolClass.teacher_id
      ? (teachers.get(schoolClass.teacher_id) ?? 'Teacher')
      : null,
  }))
}

export async function listSchoolTeachers(schoolId: string): Promise<SchoolTeacher[]> {
  const client = getSupabaseClient()
  const [teachersResult, classesResult] = await Promise.all([
    client.from('teachers').select('*').eq('school_id', schoolId).order('name'),
    client
      .from('classes')
      .select('id,grade,section,teacher_id')
      .eq('school_id', schoolId),
  ])
  if (teachersResult.error) throw teachersResult.error
  if (classesResult.error) throw classesResult.error

  const assignedClasses = new Map<string, { id: string; label: string }>()
  for (const schoolClass of classesResult.data) {
    if (schoolClass.teacher_id) {
      assignedClasses.set(
        schoolClass.teacher_id,
        {
          id: schoolClass.id,
          label: `Grade ${schoolClass.grade}${schoolClass.section ? ` · ${schoolClass.section}` : ''}`,
        },
      )
    }
  }

  return teachersResult.data.map((teacher) => {
    const assignedClass = assignedClasses.get(teacher.id)
    return {
      ...teacher,
      assigned_class: assignedClass?.label ?? null,
      assigned_class_id: assignedClass?.id ?? null,
    }
  })
}

export async function listUnassignedClasses(
  schoolId: string,
): Promise<SchoolClass[]> {
  return (await listSchoolClasses(schoolId)).filter(
    (schoolClass) => schoolClass.teacher_id === null,
  )
}

export async function saveSchoolClass(
  schoolId: string,
  input: SchoolClassInput,
  classId?: string,
): Promise<void> {
  const client = getSupabaseClient()
  const values = {
    grade: input.grade,
    section: input.section || null,
    student_count: input.student_count,
    lesson_duration: input.lesson_duration,
  }

  let targetClassId = classId
  if (targetClassId) {
    const { data, error } = await client
      .from('classes')
      .update(values)
      .eq('id', targetClassId)
      .eq('school_id', schoolId)
      .select('id')
      .maybeSingle()
    if (error) throw error
    if (!data) throw new Error('That class could not be found in your school.')
  } else {
    const { data, error } = await client
      .from('classes')
      .insert({
        ...values,
        school_id: schoolId,
        teacher_id: null,
      })
      .select('id')
      .single()
    if (error) throw error
    targetClassId = data.id
  }

  if (!targetClassId) {
    throw new Error('The class could not be saved. Please try again.')
  }

  const { error: assignmentError } = await client.rpc('assign_class_teacher', {
    p_school_id: schoolId,
    p_class_id: targetClassId,
    p_teacher_id: input.teacher_id,
  })
  if (assignmentError) {
    if (!classId && targetClassId) {
      const { error: cleanupError } = await client
        .from('classes')
        .delete()
        .eq('id', targetClassId)
        .eq('school_id', schoolId)
      if (cleanupError) {
        throw new Error(
          `The class was created, but its teacher could not be assigned. The class could not be removed: ${cleanupError.message}`,
        )
      }
    }
    throw assignmentError
  }
}

export async function assignSchoolTeacherToClass(
  schoolId: string,
  classId: string | null,
  teacherId: string,
): Promise<void> {
  const { error } = await getSupabaseClient().rpc('assign_class_teacher', {
    p_school_id: schoolId,
    p_class_id: classId,
    p_teacher_id: teacherId,
  })
  if (error) throw error
}

export async function deleteSchoolClass(
  schoolId: string,
  classId: string,
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from('classes')
    .delete()
    .eq('id', classId)
    .eq('school_id', schoolId)
  if (error) throw error
}

export async function getSchoolProfile(schoolId: string) {
  const { data, error } = await getSupabaseClient()
    .from('schools')
    .select('id,school_name,email,school_type,location,timings')
    .eq('id', schoolId)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function updateSchoolProfile(
  schoolId: string,
  input: SchoolProfileInput,
): Promise<void> {
  const { error } = await getSupabaseClient()
    .from('schools')
    .update({
      school_name: input.school_name,
      email: input.email,
      school_type: input.school_type,
      location: input.location,
      timings: input.timings || null,
    })
    .eq('id', schoolId)
  if (error) throw error
}
