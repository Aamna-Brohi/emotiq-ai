import { useCallback, useEffect, useState } from 'react'
import { TeacherLessonList } from '../components/teacher/TeacherLessonList'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/DashboardStates'
import { useAuth } from '../contexts/useAuth'
import { getFriendlyAuthError } from '../services/auth'
import {
  completeTeacherLesson,
  listTeacherLessons,
  type TeacherLessonSummary,
} from '../services/lessons'
import { getTeacherWorkspace } from '../services/teacher'

export function TeacherLessonsPage() {
  const { profile } = useAuth()
  const profileId = profile?.id
  const schoolId = profile?.school_id
  const [lessons, setLessons] = useState<TeacherLessonSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [retry, setRetry] = useState(0)
  const [completingLessonId, setCompletingLessonId] = useState<string | null>(null)

  const loadLessons = useCallback(async () => {
    if (!profileId || !schoolId) return
    try {
      const workspace = await getTeacherWorkspace(profileId, schoolId)
      setLessons(await listTeacherLessons(workspace.teacher.id, schoolId))
    } catch (loadError: unknown) {
      setError(getFriendlyAuthError(loadError))
    } finally {
      setLoading(false)
    }
  }, [profileId, schoolId])

  useEffect(() => {
    void loadLessons()
  }, [loadLessons, retry])

  async function handleMarkCompleted(lesson: TeacherLessonSummary) {
    if (
      lesson.status !== 'approved' ||
      !window.confirm(`Mark "${lesson.lesson_title}" as completed? This records that the lesson was delivered.`)
    ) {
      return
    }

    setCompletingLessonId(lesson.id)
    setError('')
    setSuccessMessage('')
    try {
      await completeTeacherLesson(lesson.id)
      setSuccessMessage('Lesson marked as completed.')
      setLoading(true)
      await loadLessons()
    } catch (completionError: unknown) {
      setError(getFriendlyAuthError(completionError))
      setLoading(false)
    } finally {
      setCompletingLessonId(null)
    }
  }

  return (
    <>
      <PageHeader
        title="My lessons"
        description="Review, edit, and approve lesson plans for your assigned classes."
      />
      {successMessage && (
        <p className="mb-5 rounded-xl border border-softgray bg-white p-4 text-sm text-charcoal" role="status">
          {successMessage}
        </p>
      )}
      {loading ? (
        <LoadingState label="Loading your lessons" />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true)
            setError('')
            setRetry((value) => value + 1)
          }}
        />
      ) : lessons.length === 0 ? (
        <EmptyState
          title="No lessons yet"
          description="Lessons you generate and save will appear here. Draft and approved lessons can be reopened for review."
        />
      ) : (
        <TeacherLessonList
          lessons={lessons}
          completingLessonId={completingLessonId}
          onMarkCompleted={(lesson) => void handleMarkCompleted(lesson)}
        />
      )}
    </>
  )
}
