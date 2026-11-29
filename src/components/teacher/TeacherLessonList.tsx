import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'
import type { TeacherLesson } from '../../services/lessons'

function statusLabel(status: TeacherLesson['status']): string {
  return status[0].toUpperCase() + status.slice(1)
}

function lessonDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

export function TeacherLessonList({ lessons }: { lessons: TeacherLesson[] }) {
  return (
    <ul className="grid gap-3">
      {lessons.map((lesson) => (
        <li key={lesson.id}>
          <Link
            to={`/teacher/planner?lessonId=${encodeURIComponent(lesson.id)}`}
            className="block rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal"
          >
            <Card className="flex min-h-20 items-center justify-between gap-4 p-4 transition-colors hover:bg-ivory sm:p-5">
              <div className="min-w-0">
                <h3 className="break-words text-card-title text-charcoal">
                  {lesson.lesson_title}
                </h3>
                <p className="mt-1 text-sm text-darkgray">
                  {lessonDate(lesson.created_at)} · {lesson.duration} minutes
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Badge className="text-sm">{statusLabel(lesson.status)}</Badge>
                <ArrowUpRight aria-hidden="true" className="hidden h-4 w-4 text-darkgray sm:block" />
              </div>
            </Card>
          </Link>
        </li>
      ))}
    </ul>
  )
}
