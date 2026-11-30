import { useCallback, useEffect, useMemo, useState, type KeyboardEvent } from 'react'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/DashboardStates'
import { useAuth } from '../contexts/useAuth'
import { getFriendlyAuthError } from '../services/auth'
import { parseGeneratedLesson, type LessonStatus } from '../services/lessons'
import {
  getSchoolLessonRecords,
  type AdminLessonRecordsData,
  type AdminLessonRow,
} from '../services/lessonRecords'

const statusOptions: Array<{ value: LessonStatus | ''; label: string }> = [
  { value: '', label: 'All statuses' },
  { value: 'completed', label: 'Completed' },
  { value: 'approved', label: 'Approved and waiting' },
  { value: 'draft', label: 'Draft' },
]

function formattedDate(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

function statusLabel(status: LessonStatus): string {
  return status === 'approved' ? 'Approved and waiting' : status[0].toUpperCase() + status.slice(1)
}

function handleOpenKey(
  event: KeyboardEvent<HTMLElement>,
  open: () => void,
) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    open()
  }
}

export function AdminLessonRecordsPage() {
  const { profile } = useAuth()
  const schoolId = profile?.school_id
  const [data, setData] = useState<AdminLessonRecordsData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [classFilter, setClassFilter] = useState('')
  const [teacherFilter, setTeacherFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<LessonStatus | ''>('')
  const [selectedLesson, setSelectedLesson] = useState<AdminLessonRow | null>(null)

  const loadRecords = useCallback(async () => {
    if (!schoolId) {
      setError('Your administrator account is not connected to a school.')
      setLoading(false)
      return
    }
    try {
      setData(await getSchoolLessonRecords(schoolId))
    } catch (loadError: unknown) {
      setError(getFriendlyAuthError(loadError))
    } finally {
      setLoading(false)
    }
  }, [schoolId])

  useEffect(() => {
    void loadRecords()
  }, [loadRecords, retry])

  useEffect(() => {
    if (!selectedLesson) return
    function closeOnEscape(event: globalThis.KeyboardEvent) {
      if (event.key === 'Escape') setSelectedLesson(null)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [selectedLesson])

  const filteredLessons = useMemo(() => {
    return (data?.lessons ?? []).filter((lesson) => (
      (!classFilter || lesson.classId === classFilter) &&
      (!teacherFilter || lesson.teacherId === teacherFilter) &&
      (!statusFilter || lesson.status === statusFilter)
    ))
  }, [classFilter, data?.lessons, statusFilter, teacherFilter])

  if (loading) {
    return (
      <>
        <PageHeader title="Lesson records" description="Review lesson activity and curriculum coverage across your school." />
        <LoadingState label="Loading school lesson records" />
      </>
    )
  }

  if (error || !data) {
    return (
      <>
        <PageHeader title="Lesson records" />
        <ErrorState
          message={error || 'School lesson records could not be loaded.'}
          onRetry={() => {
            setLoading(true)
            setError('')
            setRetry((value) => value + 1)
          }}
        />
      </>
    )
  }

  const completedCount = data.lessons.filter((lesson) => lesson.status === 'completed').length
  const approvedCount = data.lessons.filter((lesson) => lesson.status === 'approved').length
  const draftCount = data.lessons.filter((lesson) => lesson.status === 'draft').length
  const summary = [
    { label: 'Completed', count: completedCount },
    { label: 'Approved and waiting', count: approvedCount },
    { label: 'Drafts', count: draftCount },
  ]

  return (
    <>
      <PageHeader
        title="Lesson records"
        description="Review lesson delivery, approval status, and curriculum coverage across your school."
      />

      <div className="grid gap-3 lg:grid-cols-3">
        {summary.map(({ label, count }) => (
          <Card className="p-5" key={label}>
            <p className="text-sm font-medium text-darkgray">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-charcoal">{count}</p>
          </Card>
        ))}
      </div>

      <section className="mt-7" aria-labelledby="coverage-title">
        <h2 id="coverage-title" className="mb-3 text-card-title-lg text-charcoal">
          Class-wise curriculum coverage
        </h2>
        {data.classCoverage.length === 0 ? (
          <EmptyState
            title="No classes to report"
            description="Add classes to see completed-topic coverage for each grade band."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {data.classCoverage.map((coverage) => (
              <Card className="p-5" key={coverage.classId}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-card-title text-charcoal">{coverage.classLabel}</h3>
                  <p className="text-sm text-darkgray">{coverage.gradeBand}</p>
                </div>
                <div
                  className="mt-4 h-2 overflow-hidden rounded-full bg-softgray"
                  role="progressbar"
                  aria-label={`${coverage.classLabel} curriculum coverage`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={coverage.percentage}
                >
                  <div
                    className="h-full rounded-full bg-charcoal"
                    style={{ width: `${coverage.percentage}%` }}
                  />
                </div>
                <p className="mt-2 text-sm text-darkgray">
                  {coverage.completedTopics} of {coverage.totalTopics} topics completed · {coverage.percentage}%
                </p>
                <div className="mt-4">
                  <h4 className="text-sm font-semibold text-charcoal">Pending topics</h4>
                  {coverage.pendingTopics.length === 0 ? (
                    <p className="mt-1 text-sm leading-6 text-darkgray">
                      All topics in this grade band are complete.
                    </p>
                  ) : (
                    <>
                      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm leading-6 text-darkgray">
                        {coverage.pendingTopics.slice(0, 3).map((topic) => (
                          <li key={topic}>{topic}</li>
                        ))}
                      </ul>
                      {coverage.pendingTopics.length > 3 && (
                        <p className="mt-1 text-sm text-darkgray">
                          And {coverage.pendingTopics.length - 3} more.
                        </p>
                      )}
                    </>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="mt-7" aria-labelledby="lesson-list-title">
        <h2 id="lesson-list-title" className="mb-3 text-card-title-lg text-charcoal">
          School lessons
        </h2>
        <div className="mb-4 grid gap-3 lg:grid-cols-3">
          <label className="grid gap-2 text-sm font-medium text-charcoal">
            Class
            <select
              className="h-11 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal"
              value={classFilter}
              onChange={(event) => setClassFilter(event.target.value)}
            >
              <option value="">All classes</option>
              {data.classCoverage.map((schoolClass) => (
                <option key={schoolClass.classId} value={schoolClass.classId}>
                  {schoolClass.classLabel}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-medium text-charcoal">
            Teacher
            <select
              className="h-11 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal"
              value={teacherFilter}
              onChange={(event) => setTeacherFilter(event.target.value)}
            >
              <option value="">All teachers</option>
              {data.teachers.map((teacher) => (
                <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-2 text-sm font-medium text-charcoal">
            Status
            <select
              className="h-11 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal"
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as LessonStatus | '')}
            >
              {statusOptions.map((option) => (
                <option key={option.value || 'all'} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
        </div>

        {data.lessons.length === 0 ? (
          <EmptyState
            title="No lessons recorded yet"
            description="Drafts, approved lessons, and completed lesson records will appear here."
          />
        ) : filteredLessons.length === 0 ? (
          <EmptyState
            title="No lessons match these filters"
            description="Change or clear the class, teacher, or status filters to see other school lessons."
            action={(
              <Button
                variant="secondary"
                onClick={() => {
                  setClassFilter('')
                  setTeacherFilter('')
                  setStatusFilter('')
                }}
              >
                Clear filters
              </Button>
            )}
          />
        ) : (
          <>
            <div className="grid gap-3 xl:hidden">
              {filteredLessons.map((lesson) => (
                <Card
                  key={lesson.id}
                  className="cursor-pointer p-5 focus-visible:outline-2 focus-visible:outline-charcoal"
                  role="button"
                  tabIndex={0}
                  aria-label={`View lesson ${lesson.lessonTitle}`}
                  onClick={() => setSelectedLesson(lesson)}
                  onKeyDown={(event) => handleOpenKey(event, () => setSelectedLesson(lesson))}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="break-words text-card-title text-charcoal">{lesson.lessonTitle}</h3>
                    <Badge className="shrink-0 text-sm">{statusLabel(lesson.status)}</Badge>
                  </div>
                  <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
                    <div><dt className="text-darkgray">Teacher</dt><dd className="text-charcoal">{lesson.teacherName}</dd></div>
                    <div><dt className="text-darkgray">Class</dt><dd className="text-charcoal">{lesson.classLabel}</dd></div>
                    <div><dt className="text-darkgray">Topic</dt><dd className="break-words text-charcoal">{lesson.topic}</dd></div>
                    <div><dt className="text-darkgray">Competency</dt><dd className="break-words text-charcoal">{lesson.competency}</dd></div>
                    <div><dt className="text-darkgray">Date</dt><dd className="text-charcoal">{formattedDate(lesson.completedAt ?? lesson.createdAt)}</dd></div>
                    <div><dt className="text-darkgray">Duration</dt><dd className="text-charcoal">{lesson.duration} minutes</dd></div>
                  </dl>
                </Card>
              ))}
            </div>

            <div className="hidden overflow-x-auto rounded-xl border border-softgray bg-white xl:block">
              <table className="w-full border-collapse text-left">
                <thead className="bg-softgray/60 text-sm text-darkgray">
                  <tr>
                    <th className="px-4 py-3 font-medium">Lesson</th>
                    <th className="px-4 py-3 font-medium">Teacher</th>
                    <th className="px-4 py-3 font-medium">Class</th>
                    <th className="px-4 py-3 font-medium">Topic</th>
                    <th className="px-4 py-3 font-medium">Competency</th>
                    <th className="px-4 py-3 font-medium">Date</th>
                    <th className="px-4 py-3 font-medium">Duration</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLessons.map((lesson) => (
                    <tr
                      key={lesson.id}
                      className="cursor-pointer border-t border-softgray hover:bg-ivory focus-visible:outline-2 focus-visible:outline-charcoal"
                      role="button"
                      tabIndex={0}
                      aria-label={`View lesson ${lesson.lessonTitle}`}
                      onClick={() => setSelectedLesson(lesson)}
                      onKeyDown={(event) => handleOpenKey(event, () => setSelectedLesson(lesson))}
                    >
                      <td className="px-4 py-4 font-medium text-charcoal">{lesson.lessonTitle}</td>
                      <td className="px-4 py-4 text-sm text-darkgray">{lesson.teacherName}</td>
                      <td className="px-4 py-4 text-sm text-darkgray">{lesson.classLabel}</td>
                      <td className="px-4 py-4 text-sm text-darkgray">{lesson.topic}</td>
                      <td className="px-4 py-4 text-sm text-darkgray">{lesson.competency}</td>
                      <td className="px-4 py-4 text-sm text-darkgray">{formattedDate(lesson.completedAt ?? lesson.createdAt)}</td>
                      <td className="px-4 py-4 text-sm text-darkgray">{lesson.duration} min</td>
                      <td className="px-4 py-4"><Badge className="text-sm">{statusLabel(lesson.status)}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {selectedLesson && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-charcoal/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedLesson(null)
          }}
        >
          <Card
            className="my-auto max-h-[90vh] w-full max-w-3xl overflow-y-auto p-5 md:p-6"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-lesson-view-title"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 id="admin-lesson-view-title" className="text-card-title-lg text-charcoal">
                  {selectedLesson.lessonTitle}
                </h2>
                <p className="mt-1 text-sm leading-6 text-darkgray">
                  {selectedLesson.classLabel} · {selectedLesson.teacherName} · {selectedLesson.duration} minutes
                </p>
              </div>
              <Button variant="secondary" onClick={() => setSelectedLesson(null)}>
                Close
              </Button>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Badge>{selectedLesson.competency}</Badge>
              <Badge>{statusLabel(selectedLesson.status)}</Badge>
            </div>
            <p className="mt-3 text-sm text-darkgray">
              Topic: {selectedLesson.topic} · {formattedDate(selectedLesson.completedAt ?? selectedLesson.createdAt)}
            </p>
            {(() => {
              const content = parseGeneratedLesson(selectedLesson.content)
              if (!content) {
                return (
                  <p className="mt-5 text-base leading-[1.6] text-darkgray">
                    The saved lesson content is incomplete, but its school record is available above.
                  </p>
                )
              }
              return (
                <div className="mt-5 grid gap-5">
                  <section>
                    <h3 className="text-card-title text-charcoal">Learning objectives</h3>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-base leading-[1.6] text-darkgray">
                      {content.learning_objectives.map((objective) => <li key={objective}>{objective}</li>)}
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-card-title text-charcoal">Materials</h3>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-base leading-[1.6] text-darkgray">
                      {content.materials.length
                        ? content.materials.map((material) => <li key={material}>{material}</li>)
                        : <li>No materials listed.</li>}
                    </ul>
                  </section>
                  <section>
                    <h3 className="text-card-title text-charcoal">Lesson schedule</h3>
                    <ol className="mt-2 grid gap-3">
                      {content.sections.map((section) => (
                        <li className="rounded-xl border border-softgray p-4" key={section.name}>
                          <h4 className="font-semibold text-charcoal">
                            {section.name} · {section.minutes} minutes
                          </h4>
                          <p className="mt-2 whitespace-pre-wrap text-base leading-[1.6] text-darkgray">
                            {section.instructions}
                          </p>
                          {section.discussion_questions && (
                            <ul className="mt-2 list-disc space-y-1 pl-5 text-base leading-[1.6] text-darkgray">
                              {section.discussion_questions.map((question) => <li key={question}>{question}</li>)}
                            </ul>
                          )}
                        </li>
                      ))}
                    </ol>
                  </section>
                  <section>
                    <h3 className="text-card-title text-charcoal">Teacher guidance</h3>
                    <p className="mt-2 whitespace-pre-wrap text-base leading-[1.6] text-darkgray">
                      {content.teacher_guidance}
                    </p>
                  </section>
                </div>
              )
            })()}
          </Card>
        </div>
      )}
    </>
  )
}
