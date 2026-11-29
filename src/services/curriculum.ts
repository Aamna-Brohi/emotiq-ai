import { getSupabaseClient } from './supabase'
import type { Database } from '../types/database'

export type GradeBand = 'KG-2' | '3-5' | '6-8' | '9-10'
export type CurriculumTopic = Database['public']['Tables']['curriculum_topics']['Row']

export type TopicSuggestionOptions = {
  classId: string
  band: GradeBand
  skipTopicIds?: string[]
}

export type CurriculumCoverage = {
  completedTopics: number
  totalTopics: number
  percentage: number
}

function normalizedGrade(grade: string): 'KG' | number {
  const value = grade.trim().toUpperCase().replace(/^GRADE\s*/, '')
  if (value === 'KG') return 'KG'

  const numericGrade = Number(value)
  if (Number.isInteger(numericGrade) && numericGrade >= 1 && numericGrade <= 10) {
    return numericGrade
  }
  throw new RangeError(`Unsupported grade "${grade}". Use KG or a grade from 1 to 10.`)
}

export function gradeToBand(grade: string): GradeBand {
  const normalized = normalizedGrade(grade)
  if (normalized === 'KG' || normalized <= 2) return 'KG-2'
  if (normalized <= 5) return '3-5'
  if (normalized <= 8) return '6-8'
  return '9-10'
}

export function gradeToAgeLabel(grade: string): string {
  const normalized = normalizedGrade(grade)
  if (normalized === 'KG') return '4-5 years'
  return `${normalized + 5}-${normalized + 6} years`
}

export async function fetchTopicsForBand(
  band: GradeBand,
): Promise<CurriculumTopic[]> {
  const { data, error } = await getSupabaseClient()
    .from('curriculum_topics')
    .select('*')
    .eq('grade_band', band)
    .order('sequence_number', { ascending: true })

  if (error) throw error
  return data
}

export async function fetchTopicById(
  topicId: string,
): Promise<CurriculumTopic | null> {
  const { data, error } = await getSupabaseClient()
    .from('curriculum_topics')
    .select('*')
    .eq('id', topicId)
    .maybeSingle()

  if (error) throw error
  return data
}

export async function getSuggestion({
  classId,
  band,
  skipTopicIds = [],
}: TopicSuggestionOptions): Promise<CurriculumTopic | null> {
  const client = getSupabaseClient()
  const [topics, { data: lessonPlans, error: lessonPlansError }] = await Promise.all([
    fetchTopicsForBand(band),
    client
      .from('lesson_plans')
      .select('topic_id,status,created_at')
      .eq('class_id', classId)
      .order('created_at', { ascending: false }),
  ])
  if (lessonPlansError) throw lessonPlansError

  const coveredTopicIds = new Set(
    lessonPlans
      .filter((lesson) => lesson.status === 'approved' || lesson.status === 'completed')
      .map((lesson) => lesson.topic_id),
  )
  const remainingTopics = topics.filter((topic) => !coveredTopicIds.has(topic.id))
  if (remainingTopics.length === 0) return null

  const skippedIds = new Set(skipTopicIds)
  const unskippedTopics = remainingTopics.filter((topic) => !skippedIds.has(topic.id))
  const lastSkippedId = skipTopicIds[skipTopicIds.length - 1]
  const fallbackTopics = remainingTopics.filter((topic) => topic.id !== lastSkippedId)
  const eligibleTopics = unskippedTopics.length > 0
    ? unskippedTopics
    : fallbackTopics.length > 0
      ? fallbackTopics
      : remainingTopics

  let mostRecentCompetency: string | null = null
  const latestLessonTopicId = lessonPlans[0]?.topic_id
  if (latestLessonTopicId) {
    mostRecentCompetency =
      topics.find((topic) => topic.id === latestLessonTopicId)?.competency ?? null
    if (!mostRecentCompetency) {
      const { data: latestTopic, error: latestTopicError } = await client
        .from('curriculum_topics')
        .select('competency')
        .eq('id', latestLessonTopicId)
        .maybeSingle()
      if (latestTopicError) throw latestTopicError
      mostRecentCompetency = latestTopic?.competency ?? null
    }
  }

  const rotatedTopics = mostRecentCompetency
    ? eligibleTopics.filter((topic) => topic.competency !== mostRecentCompetency)
    : eligibleTopics
  return (rotatedTopics.length > 0 ? rotatedTopics : eligibleTopics)[0] ?? null
}

export async function getCoverage(
  classId: string,
  band: GradeBand,
): Promise<CurriculumCoverage> {
  const topics = await fetchTopicsForBand(band)
  if (topics.length === 0) {
    return { completedTopics: 0, totalTopics: 0, percentage: 0 }
  }

  const { data: completedPlans, error } = await getSupabaseClient()
    .from('lesson_plans')
    .select('topic_id')
    .eq('class_id', classId)
    .eq('status', 'completed')
  if (error) throw error

  const bandTopicIds = new Set(topics.map((topic) => topic.id))
  const completedTopicIds = new Set(
    completedPlans
      .map((lesson) => lesson.topic_id)
      .filter((topicId) => bandTopicIds.has(topicId)),
  )
  const completedTopics = completedTopicIds.size
  return {
    completedTopics,
    totalTopics: topics.length,
    percentage: Math.round((completedTopics / topics.length) * 100),
  }
}
