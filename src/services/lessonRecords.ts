import { getSupabaseClient } from './supabase'
import { gradeToBand, type GradeBand } from './curriculum'
import type { Database } from '../types/database'

type LessonPlan = Database['public']['Tables']['lesson_plans']['Row']

export type AdminLessonRow = {
  id: string
  lessonTitle: string
  teacherId: string
  teacherName: string
  classId: string
  classLabel: string
  topicId: string
  topic: string
  competency: string
  gradeBand: GradeBand
  status: LessonPlan['status']
  createdAt: string
  completedAt: string | null
  duration: number
  content: LessonPlan['lesson_content']
}

export type AdminClassCoverage = {
  classId: string
  classLabel: string
  grade: string
  gradeBand: GradeBand
  completedTopics: number
  totalTopics: number
  percentage: number
  pendingTopics: string[]
}

export type AdminLessonRecordsData = {
  lessons: AdminLessonRow[]
  classCoverage: AdminClassCoverage[]
  teachers: Array<{ id: string; name: string }>
}

export async function getSchoolLessonRecords(
  schoolId: string,
): Promise<AdminLessonRecordsData> {
  const client = getSupabaseClient()
  const [
    { data: lessons, error: lessonsError },
    { data: teachers, error: teachersError },
    { data: classes, error: classesError },
    { data: topics, error: topicsError },
    { data: records, error: recordsError },
  ] = await Promise.all([
    client
      .from('lesson_plans')
      .select('*')
      .eq('school_id', schoolId)
      .order('created_at', { ascending: false }),
    client.from('teachers').select('id,name').eq('school_id', schoolId),
    client.from('classes').select('id,grade,section').eq('school_id', schoolId),
    client
      .from('curriculum_topics')
      .select('id,topic,competency,grade_band,sequence_number')
      .order('sequence_number', { ascending: true }),
    client
      .from('lesson_records')
      .select('lesson_plan_id,completed_at')
      .eq('school_id', schoolId)
      .order('completed_at', { ascending: false }),
  ])
  const queryError = [
    lessonsError,
    teachersError,
    classesError,
    topicsError,
    recordsError,
  ].find((result) => result !== null)
  if (queryError) throw queryError
  if (!lessons || !teachers || !classes || !topics || !records) {
    throw new Error('School lesson records could not be loaded.')
  }

  const teachersById = new Map(teachers.map((teacher) => [teacher.id, teacher.name]))
  const classesById = new Map(
    classes.map((schoolClass) => [
      schoolClass.id,
      {
        grade: schoolClass.grade,
        label: `Grade ${schoolClass.grade}${schoolClass.section ? ` · ${schoolClass.section}` : ''}`,
      },
    ]),
  )
  const topicsById = new Map(topics.map((topic) => [topic.id, topic]))
  const completedAtByLessonId = new Map<string, string>()
  for (const record of records) {
    if (!completedAtByLessonId.has(record.lesson_plan_id)) {
      completedAtByLessonId.set(record.lesson_plan_id, record.completed_at)
    }
  }

  const lessonRows = lessons.map((lesson) => {
    const teacher = teachersById.get(lesson.teacher_id)
    const schoolClass = classesById.get(lesson.class_id)
    const topic = topicsById.get(lesson.topic_id)
    if (!teacher || !schoolClass || !topic) {
      throw new Error('Some lesson records are missing their teacher, class, or curriculum topic.')
    }
    return {
      id: lesson.id,
      lessonTitle: lesson.lesson_title,
      teacherId: lesson.teacher_id,
      teacherName: teacher,
      classId: lesson.class_id,
      classLabel: schoolClass.label,
      topicId: lesson.topic_id,
      topic: topic.topic,
      competency: topic.competency,
      gradeBand: topic.grade_band,
      status: lesson.status,
      createdAt: lesson.created_at,
      completedAt: completedAtByLessonId.get(lesson.id) ?? null,
      duration: lesson.duration,
      content: lesson.lesson_content,
    } satisfies AdminLessonRow
  })

  const topicCountByBand = new Map<GradeBand, number>()
  for (const topic of topics) {
    topicCountByBand.set(
      topic.grade_band,
      (topicCountByBand.get(topic.grade_band) ?? 0) + 1,
    )
  }

  const completedTopicsByClass = new Map<string, Set<string>>()
  for (const lesson of lessonRows) {
    if (lesson.status !== 'completed') continue
    const completedTopics = completedTopicsByClass.get(lesson.classId) ?? new Set<string>()
    completedTopics.add(lesson.topicId)
    completedTopicsByClass.set(lesson.classId, completedTopics)
  }

  const classCoverage = classes.map((schoolClass) => {
    const gradeBand = gradeToBand(schoolClass.grade)
    const completedTopicIds = completedTopicsByClass.get(schoolClass.id) ?? new Set<string>()
    const bandTopics = topics.filter((topic) => topic.grade_band === gradeBand)
    const completedTopics = bandTopics.filter((topic) =>
      completedTopicIds.has(topic.id),
    ).length
    const totalTopics = topicCountByBand.get(gradeBand) ?? 0
    return {
      classId: schoolClass.id,
      classLabel: `Grade ${schoolClass.grade}${schoolClass.section ? ` · ${schoolClass.section}` : ''}`,
      grade: schoolClass.grade,
      gradeBand,
      completedTopics,
      totalTopics,
      percentage: totalTopics === 0
        ? 0
        : Math.round((completedTopics / totalTopics) * 100),
      pendingTopics: bandTopics
        .filter((topic) => !completedTopicIds.has(topic.id))
        .map((topic) => topic.topic),
    }
  })

  return { lessons: lessonRows, classCoverage, teachers }
}
