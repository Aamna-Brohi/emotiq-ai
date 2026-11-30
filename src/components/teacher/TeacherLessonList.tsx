import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../ui/Button'
import { Badge } from '../ui/Badge'
import { Card } from '../ui/Card'
import type { TeacherLessonSummary } from '../../services/lessons'

function statusLabel(status: TeacherLessonSummary['status']): string {
  return status[0].toUpperCase() + status.slice(1)
}

function lessonDate(lesson: TeacherLessonSummary): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(lesson.completed_at ?? lesson.created_at))
}

export function TeacherLessonList({
  lessons,
  onMarkCompleted,
  completingLessonId,
}: {
  lessons: TeacherLessonSummary[]
  onMarkCompleted?: (lesson: TeacherLessonSummary) => void
  completingLessonId?: string | null
}) {
  return (
    <>
      <ul className="grid gap-3 xl:hidden">
        {lessons.map((lesson) => (
          <li key={lesson.id}>
            <Card className="grid gap-3 p-5">
              <div className="flex items-start justify-between gap-3">
                <Link
                  to={`/teacher/planner?lessonId=${encodeURIComponent(lesson.id)}`}
                  className="min-w-0 rounded-lg focus-visible:outline-2 focus-visible:outline-charcoal"
                >
                  <h3 className="break-words text-card-title text-charcoal">{lesson.lesson_title}</h3>
                </Link>
                <Badge className="shrink-0 text-sm">{statusLabel(lesson.status)}</Badge>
              </div>
              <dl className="grid gap-2 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-darkgray">Topic</dt>
                  <dd className="break-words text-charcoal">{lesson.topic}</dd>
                </div>
                <div>
                  <dt className="text-darkgray">Competency</dt>
                  <dd className="break-words text-charcoal">{lesson.competency}</dd>
                </div>
                <div>
                  <dt className="text-darkgray">Date</dt>
                  <dd className="text-charcoal">{lessonDate(lesson)}</dd>
                </div>
                <div>
                  <dt className="text-darkgray">Duration</dt>
                  <dd className="text-charcoal">{lesson.duration} minutes</dd>
                </div>
              </dl>
              <div className="flex flex-wrap gap-2">
                <Link
                  to={`/teacher/planner?lessonId=${encodeURIComponent(lesson.id)}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-medium text-charcoal underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-charcoal"
                >
                  Open lesson
                  <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                {lesson.status === 'approved' && onMarkCompleted && (
                  <Button
                    size="sm"
                    disabled={Boolean(completingLessonId)}
                    onClick={() => onMarkCompleted(lesson)}
                  >
                    {completingLessonId === lesson.id ? 'Completing…' : 'Mark as completed'}
                  </Button>
                )}
              </div>
            </Card>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto rounded-xl border border-softgray bg-white xl:block">
        <table className="w-full border-collapse text-left">
          <thead className="bg-softgray/60 text-sm text-darkgray">
            <tr>
              <th className="px-5 py-3 font-medium">Lesson</th>
              <th className="px-5 py-3 font-medium">Topic</th>
              <th className="px-5 py-3 font-medium">Competency</th>
              <th className="px-5 py-3 font-medium">Date</th>
              <th className="px-5 py-3 font-medium">Duration</th>
              <th className="px-5 py-3 font-medium">Status</th>
              {onMarkCompleted && <th className="px-5 py-3 font-medium"><span className="sr-only">Actions</span></th>}
            </tr>
          </thead>
          <tbody>
            {lessons.map((lesson) => (
              <tr className="border-t border-softgray" key={lesson.id}>
                <td className="px-5 py-4">
                  <Link
                    to={`/teacher/planner?lessonId=${encodeURIComponent(lesson.id)}`}
                    className="font-medium text-charcoal underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-charcoal"
                  >
                    {lesson.lesson_title}
                  </Link>
                </td>
                <td className="px-5 py-4 text-base text-darkgray">{lesson.topic}</td>
                <td className="px-5 py-4 text-base text-darkgray">{lesson.competency}</td>
                <td className="px-5 py-4 text-base text-darkgray">{lessonDate(lesson)}</td>
                <td className="px-5 py-4 text-base text-darkgray">{lesson.duration} min</td>
                <td className="px-5 py-4"><Badge className="text-sm">{statusLabel(lesson.status)}</Badge></td>
                {onMarkCompleted && (
                  <td className="px-5 py-3 text-right">
                    {lesson.status === 'approved' && (
                      <Button
                        size="sm"
                        disabled={Boolean(completingLessonId)}
                        onClick={() => onMarkCompleted(lesson)}
                      >
                        {completingLessonId === lesson.id ? 'Completing…' : 'Mark as completed'}
                      </Button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
