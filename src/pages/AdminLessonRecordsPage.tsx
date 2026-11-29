import { EmptyState, PageHeader } from '../components/ui/DashboardStates'

export function AdminLessonRecordsPage() {
  return (
    <>
      <PageHeader
        title="Lesson records"
        description="Review completed emotional intelligence lessons across your school."
      />
      <EmptyState
        title="No lesson records yet"
        description="Completed lessons will appear here after teachers deliver and mark their lesson plans complete."
      />
    </>
  )
}
