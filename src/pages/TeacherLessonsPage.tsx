import { useCallback, useEffect, useState } from 'react'
import { TeacherLessonList } from '../components/teacher/TeacherLessonList'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/DashboardStates'
import { useAuth } from '../contexts/useAuth'
import { getFriendlyAuthError } from '../services/auth'
import { listTeacherLessons, type TeacherLesson } from '../services/lessons'
import { getTeacherWorkspace } from '../services/teacher'

export function TeacherLessonsPage() {
  const { profile } = useAuth()
  const profileId = profile?.id
  const schoolId = profile?.school_id
  const [lessons, setLessons] = useState<TeacherLesson[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  const loadLessons = useCallback(async () => {
    if (!profileId || !schoolId) return
    try {
      const workspace = await getTeacherWorkspace(profileId, schoolId)
      setLessons(await listTeacherLessons(workspace.teacher.id))
    } catch (loadError: unknown) {
      setError(getFriendlyAuthError(loadError))
    } finally {
      setLoading(false)
    }
  }, [profileId, schoolId])

  useEffect(() => {
    void loadLessons()
  }, [loadLessons, retry])

  return (
    <>
      <PageHeader
        title="My lessons"
        description="Review, edit, and approve lesson plans for your assigned classes."
      />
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
        <TeacherLessonList lessons={lessons} />
      )}
    </>
  )
}
