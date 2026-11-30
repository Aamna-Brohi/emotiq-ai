import { FunctionsHttpError } from '@supabase/supabase-js'
import { getSupabaseClient } from './supabase'
import type { Database } from '../types/database'
import { fetchTopicById, type CurriculumTopic } from './curriculum'

export type LessonSectionName =
  | 'Introduction'
  | 'Main classroom activity'
  | 'Discussion'
  | 'Reflection'

export type LessonSection = {
  name: LessonSectionName
  minutes: number
  instructions: string
  discussion_questions?: string[]
}

export type GeneratedLesson = {
  lesson_title: string
  learning_objectives: string[]
  materials: string[]
  sections: LessonSection[]
  teacher_guidance: string
  total_minutes: number
  source?: 'ai' | 'template'
} & Record<string, unknown>

export type LessonStatus = 'draft' | 'approved' | 'completed'
export type EditableLessonStatus = Exclude<LessonStatus, 'completed'>
export type TeacherLesson = Database['public']['Tables']['lesson_plans']['Row']
export type TeacherLessonSummary = TeacherLesson & {
  topic: string
  competency: string
  completed_at: string | null
}

export type TeacherLessonDetails = {
  lesson: TeacherLesson
  topic: CurriculumTopic
}

export type GenerateLessonInput = {
  topic_id: string
  class_id: string
  duration: number
}

export type SaveTeacherLessonInput = {
  id?: string
  schoolId: string
  teacherId: string
  classId: string
  topicId: string
  duration: number
  status: EditableLessonStatus
  content: GeneratedLesson
}

const sectionNames: LessonSectionName[] = [
  'Introduction',
  'Main classroom activity',
  'Discussion',
  'Reflection',
]
const lessonGenerationTimeoutMs = 120_000
const lessonGenerationTimeoutMessage =
  'Lesson generation timed out after 120 seconds. Please retry.'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function stringList(value: unknown, allowEmpty = false): string[] | null {
  if (!Array.isArray(value)) return null
  const values = value.map((item: unknown) =>
    typeof item === 'string' ? item.trim() : '',
  )
  if (values.some((item) => !item) || (!allowEmpty && values.length === 0)) {
    return null
  }
  return values
}

export function parseGeneratedLesson(
  value: unknown,
  expectedDuration?: number,
): GeneratedLesson | null {
  if (!isRecord(value)) return null
  const lessonTitle =
    typeof value.lesson_title === 'string' ? value.lesson_title.trim() : ''
  const learningObjectives = stringList(value.learning_objectives)
  const materials = stringList(value.materials, true)
  const teacherGuidance =
    typeof value.teacher_guidance === 'string' ? value.teacher_guidance.trim() : ''
  if (
    !lessonTitle ||
    !learningObjectives ||
    !materials ||
    !teacherGuidance ||
    !Number.isInteger(value.total_minutes) ||
    Number(value.total_minutes) <= 0 ||
    !Array.isArray(value.sections) ||
    value.sections.length !== sectionNames.length
  ) {
    return null
  }

  const sectionMap = new Map<LessonSectionName, LessonSection>()
  for (const rawSection of value.sections) {
    if (!isRecord(rawSection)) return null
    const rawName = typeof rawSection.name === 'string'
      ? rawSection.name.trim().toLowerCase()
      : ''
    const name = sectionNames.find((sectionName) =>
      sectionName.toLowerCase() === rawName,
    )
    if (
      !name ||
      sectionMap.has(name) ||
      !Number.isInteger(rawSection.minutes) ||
      Number(rawSection.minutes) <= 0 ||
      typeof rawSection.instructions !== 'string' ||
      !rawSection.instructions.trim()
    ) {
      return null
    }

    const hasQuestions = Object.prototype.hasOwnProperty.call(
      rawSection,
      'discussion_questions',
    )
    if (name === 'Discussion') {
      const questions = stringList(rawSection.discussion_questions)
      if (!hasQuestions || !questions) return null
      sectionMap.set(name, {
        name,
        minutes: Number(rawSection.minutes),
        instructions: rawSection.instructions.trim(),
        discussion_questions: questions,
      })
    } else {
      if (hasQuestions) return null
      sectionMap.set(name, {
        name,
        minutes: Number(rawSection.minutes),
        instructions: rawSection.instructions.trim(),
      })
    }
  }

  const sections: LessonSection[] = []
  for (const name of sectionNames) {
    const section = sectionMap.get(name)
    if (!section) return null
    sections.push(section)
  }

  const totalMinutes = sections.reduce((total, section) => total + section.minutes, 0)
  if (
    totalMinutes !== Number(value.total_minutes) ||
    (expectedDuration !== undefined && totalMinutes !== expectedDuration)
  ) {
    return null
  }

  const source = value.source === 'ai' || value.source === 'template'
    ? value.source
    : undefined

  return {
    lesson_title: lessonTitle,
    learning_objectives: learningObjectives,
    materials,
    sections,
    teacher_guidance: teacherGuidance,
    total_minutes: totalMinutes,
    ...(source ? { source } : {}),
  }
}

export async function generateLesson(
  input: GenerateLessonInput,
): Promise<GeneratedLesson> {
  const controller = new AbortController()
  const timeoutId = setTimeout(
    () => controller.abort(),
    lessonGenerationTimeoutMs,
  )

  try {
    const { data, error } = await getSupabaseClient()
      .functions.invoke<{ lesson: unknown; source: unknown }>(
        'generate-lesson',
        { body: input, signal: controller.signal },
      )
    if (controller.signal.aborted) {
      throw new Error(lessonGenerationTimeoutMessage)
    }

    if (error instanceof FunctionsHttpError) {
      const responseBody: unknown = await error.context.clone().json().catch(() => null)
      if (
        isRecord(responseBody) &&
        typeof responseBody.error === 'string' &&
        responseBody.error.trim()
      ) {
        throw new Error(responseBody.error)
      }
      throw new Error('The lesson generation service returned an unreadable error.')
    }
    if (error) {
      throw new Error('The lesson generation service could not be reached. Check your connection and try again.')
    }

    if (!data || (data.source !== 'ai' && data.source !== 'template')) {
      throw new Error('The lesson generation service returned an unknown lesson source.')
    }

    const lesson = parseGeneratedLesson(data.lesson, input.duration)
    if (!lesson) {
      throw new Error('The lesson generation service returned an incomplete or incorrectly timed lesson.')
    }
    return { ...lesson, source: data.source }
  } catch (error) {
    if (controller.signal.aborted) {
      throw new Error(lessonGenerationTimeoutMessage)
    }
    throw error
  } finally {
    clearTimeout(timeoutId)
  }
}

export async function saveTeacherLesson(
  input: SaveTeacherLessonInput,
): Promise<TeacherLesson> {
  const client = getSupabaseClient()
  const values = {
    school_id: input.schoolId,
    teacher_id: input.teacherId,
    class_id: input.classId,
    topic_id: input.topicId,
    lesson_title: input.content.lesson_title,
    lesson_content: input.content,
    duration: input.duration,
    status: input.status,
  }

  if (input.id) {
    const { data, error } = await client
      .from('lesson_plans')
      .update(values)
      .eq('id', input.id)
      .eq('teacher_id', input.teacherId)
      .eq('school_id', input.schoolId)
      .select('*')
      .maybeSingle()
    if (error) throw error
    if (!data) throw new Error('This lesson is no longer available to edit.')
    return data
  }

  const { data, error } = await client
    .from('lesson_plans')
    .insert(values)
    .select('*')
    .single()
  if (error) throw error
  return data
}

export async function listTeacherLessons(
  teacherId: string,
  schoolId: string,
  limit?: number,
): Promise<TeacherLessonSummary[]> {
  const client = getSupabaseClient()
  let lessonsQuery = client
    .from('lesson_plans')
    .select('*')
    .eq('teacher_id', teacherId)
    .eq('school_id', schoolId)
    .order('created_at', { ascending: false })
  if (limit !== undefined) lessonsQuery = lessonsQuery.limit(limit)

  const { data: lessons, error: lessonsError } = await lessonsQuery
  if (lessonsError) throw lessonsError
  if (lessons.length === 0) return []

  const topicIds = [...new Set(lessons.map((lesson) => lesson.topic_id))]
  const lessonIds = lessons.map((lesson) => lesson.id)
  const [
    { data: topics, error: topicsError },
    { data: records, error: recordsError },
  ] = await Promise.all([
    client
      .from('curriculum_topics')
      .select('id,topic,competency')
      .in('id', topicIds),
    client
      .from('lesson_records')
      .select('lesson_plan_id,completed_at')
      .eq('teacher_id', teacherId)
      .eq('school_id', schoolId)
      .in('lesson_plan_id', lessonIds)
      .order('completed_at', { ascending: false }),
  ])
  if (topicsError) throw topicsError
  if (recordsError) throw recordsError

  const topicsById = new Map(topics.map((topic) => [topic.id, topic]))
  const completedAtByLessonId = new Map<string, string>()
  for (const record of records) {
    if (!completedAtByLessonId.has(record.lesson_plan_id)) {
      completedAtByLessonId.set(record.lesson_plan_id, record.completed_at)
    }
  }

  return lessons.map((lesson) => {
    const topic = topicsById.get(lesson.topic_id)
    if (!topic) throw new Error('A curriculum topic for one of these lessons could not be found.')
    return {
      ...lesson,
      topic: topic.topic,
      competency: topic.competency,
      completed_at: completedAtByLessonId.get(lesson.id) ?? null,
    }
  })
}

export async function completeTeacherLesson(lessonId: string): Promise<void> {
  const { error } = await getSupabaseClient().rpc('complete_teacher_lesson', {
    p_lesson_plan_id: lessonId,
  })
  if (error) throw error
}

export async function getTeacherLessonById(
  lessonId: string,
  teacherId: string,
): Promise<TeacherLessonDetails> {
  const { data: lesson, error } = await getSupabaseClient()
    .from('lesson_plans')
    .select('*')
    .eq('id', lessonId)
    .eq('teacher_id', teacherId)
    .maybeSingle()
  if (error) throw error
  if (!lesson) throw new Error('This lesson could not be found in your lesson list.')

  const topic = await fetchTopicById(lesson.topic_id)
  if (!topic) throw new Error('The curriculum topic for this lesson is no longer available.')
  return { lesson, topic }
}
