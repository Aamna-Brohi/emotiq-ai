import { EmptyState, PageHeader } from '../components/ui/DashboardStates'

export function TeacherLessonsPage() {
  return (
    <>
      <PageHeader
        title="My lessons"
        description="A place to return to lesson plans for your assigned class."
      />
      <EmptyState
        title="No lessons yet"
        description="Lesson plans will appear here after you begin planning and generate your first classroom activity."
      />
    </>
  )
}
