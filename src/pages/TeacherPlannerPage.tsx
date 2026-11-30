import { useCallback, useEffect, useMemo, useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ErrorState, LoadingState, PageHeader } from '../components/ui/DashboardStates'
import { Input } from '../components/ui/Input'
import { useAuth } from '../contexts/useAuth'
import {
  fetchTopicById,
  gradeToBand,
  type CurriculumTopic,
  type GradeBand,
} from '../services/curriculum'
import { getFriendlyAuthError } from '../services/auth'
import {
  completeTeacherLesson,
  generateLesson,
  getTeacherLessonById,
  parseGeneratedLesson,
  saveTeacherLesson,
  type GeneratedLesson,
  type LessonStatus,
} from '../services/lessons'
import { getTeacherWorkspace } from '../services/teacher'

type PlannerSelection = {
  topic: CurriculumTopic
  classId: string
  lessonDuration: number
}

type PlannerDocument = {
  teacherId: string
  schoolId: string
  classId: string
  classGrade: string
  topic: CurriculumTopic
  lessonId: string | null
  status: LessonStatus | null
  duration: number
  lesson: GeneratedLesson | null
}

const gradeBands: GradeBand[] = ['KG-2', '3-5', '6-8', '9-10']
const durations = [15, 20, 30, 40, 45]

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isGradeBand(value: unknown): value is GradeBand {
  return typeof value === 'string' && gradeBands.some((band) => band === value)
}

function isCurriculumTopic(value: unknown): value is CurriculumTopic {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    isGradeBand(value.grade_band) &&
    typeof value.competency === 'string' &&
    typeof value.topic === 'string' &&
    Array.isArray(value.learning_objectives) &&
    value.learning_objectives.every((objective: unknown) => typeof objective === 'string') &&
    typeof value.sequence_number === 'number'
  )
}

function plannerSelection(value: unknown): PlannerSelection | null {
  if (!isRecord(value) || !isCurriculumTopic(value.topic)) return null
  if (
    typeof value.classId !== 'string' ||
    typeof value.lessonDuration !== 'number' ||
    !durations.includes(value.lessonDuration)
  ) {
    return null
  }
  return {
    topic: value.topic,
    classId: value.classId,
    lessonDuration: value.lessonDuration,
  }
}

function editableLessonError(lesson: GeneratedLesson): string {
  if (!lesson.lesson_title.trim()) return 'Add a title before saving this lesson.'
  if (lesson.learning_objectives.length === 0) {
    return 'Keep at least one learning objective in the lesson.'
  }
  if (!parseGeneratedLesson(lesson)) {
    return 'Complete each section, use positive whole-minute values, and include a discussion question.'
  }
  return ''
}

function updateLesson(
  current: GeneratedLesson,
  update: (lesson: GeneratedLesson) => GeneratedLesson,
): GeneratedLesson {
  const updated = update(current)
  return {
    ...updated,
    total_minutes: updated.sections.reduce(
      (total, section) => total + section.minutes,
      0,
    ),
  }
}

export function TeacherPlannerPage() {
  const { profile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const profileId = profile?.id
  const schoolId = profile?.school_id
  const selection = useMemo(
    () => plannerSelection(location.state),
    [location.state],
  )
  const lessonId = new URLSearchParams(location.search).get('lessonId')
  const [planner, setPlanner] = useState<PlannerDocument | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [loadRetry, setLoadRetry] = useState(0)
  const [generating, setGenerating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [completing, setCompleting] = useState(false)
  const [generationError, setGenerationError] = useState('')
  const [saveError, setSaveError] = useState('')
  const [saveMessage, setSaveMessage] = useState('')

  const loadPlanner = useCallback(async () => {
    if ((!lessonId && !selection) || !profileId || !schoolId) return
    try {
      const workspace = await getTeacherWorkspace(profileId, schoolId)
      if (lessonId) {
        const details = await getTeacherLessonById(lessonId, workspace.teacher.id)
        const schoolClass = workspace.classes.find(
          (assignedClass) => assignedClass.id === details.lesson.class_id,
        )
        if (!schoolClass) {
          throw new Error('This class is no longer assigned to your teacher account.')
        }
        const content = parseGeneratedLesson(details.lesson.lesson_content)
        if (!content) {
          throw new Error('This saved lesson is incomplete and cannot be opened for editing.')
        }
        setPlanner({
          teacherId: workspace.teacher.id,
          schoolId,
          classId: schoolClass.id,
          classGrade: schoolClass.grade,
          topic: details.topic,
          lessonId: details.lesson.id,
          status: details.lesson.status,
          duration: details.lesson.duration,
          lesson: {
            ...content,
            lesson_title: details.lesson.lesson_title,
          },
        })
        return
      }

      if (!selection) return
      const schoolClass = workspace.classes.find(
        (assignedClass) => assignedClass.id === selection.classId,
      )
      if (!schoolClass) {
        throw new Error('That class is no longer assigned to your teacher account.')
      }
      const topic = await fetchTopicById(selection.topic.id)
      if (!topic) throw new Error('That curriculum topic is no longer available.')
      if (topic.grade_band !== gradeToBand(schoolClass.grade)) {
        throw new Error('Choose a topic that matches the assigned class grade band.')
      }
      if (!durations.includes(schoolClass.lesson_duration)) {
        throw new Error('Ask your administrator to set a supported lesson duration for this class.')
      }

      setPlanner({
        teacherId: workspace.teacher.id,
        schoolId,
        classId: schoolClass.id,
        classGrade: schoolClass.grade,
        topic,
        lessonId: null,
        status: null,
        duration: schoolClass.lesson_duration,
        lesson: null,
      })
    } catch (error: unknown) {
      setLoadError(getFriendlyAuthError(error))
    } finally {
      setLoading(false)
    }
  }, [lessonId, profileId, schoolId, selection])

  useEffect(() => {
    if (!lessonId && !selection) return
    void loadPlanner()
  }, [lessonId, loadPlanner, loadRetry, selection])

  const isReadOnly = planner?.status === 'completed'
  const scheduledMinutes = planner?.lesson?.sections.reduce(
    (total, section) => total + section.minutes,
    0,
  ) ?? 0
  const lessonError = planner?.lesson ? editableLessonError(planner.lesson) : ''
  const durationError =
    planner?.lesson && scheduledMinutes !== planner.duration
      ? `Section times total ${scheduledMinutes} minutes. Adjust them to equal the selected ${planner.duration} minutes before approving.`
      : ''
  const canSave = Boolean(planner?.lesson && !lessonError && !isReadOnly)
  const canApprove = Boolean(canSave && !durationError)

  function updateContent(update: (lesson: GeneratedLesson) => GeneratedLesson) {
    setPlanner((current) => {
      if (!current?.lesson) return current
      return {
        ...current,
        lesson: updateLesson(current.lesson, update),
      }
    })
    setSaveMessage('')
    setSaveError('')
  }

  const generateCurrentLesson = useCallback(async () => {
    if (!planner || isReadOnly) return
    setGenerating(true)
    setGenerationError('')
    setSaveMessage('')
    try {
      const lesson = await generateLesson({
        topic_id: planner.topic.id,
        class_id: planner.classId,
        duration: planner.duration,
      })
      setPlanner((current) => current ? { ...current, lesson } : current)
    } catch (error: unknown) {
      setGenerationError(getFriendlyAuthError(error))
    } finally {
      setGenerating(false)
    }
  }, [isReadOnly, planner])

  function handleGenerate() {
    if (!planner || isReadOnly) return
    if (
      planner.lesson &&
      !window.confirm('Replace the current lesson content? Unsaved edits will be lost.')
    ) {
      return
    }
    void generateCurrentLesson()
  }

  async function handleSave(status: 'draft' | 'approved') {
    if (!planner?.lesson || !canSave || (status === 'approved' && !canApprove)) return
    setSaving(true)
    setSaveError('')
    setSaveMessage('')
    try {
      const saved = await saveTeacherLesson({
        id: planner.lessonId ?? undefined,
        schoolId: planner.schoolId,
        teacherId: planner.teacherId,
        classId: planner.classId,
        topicId: planner.topic.id,
        duration: planner.duration,
        status,
        content: planner.lesson,
      })
      setPlanner((current) => current
        ? {
          ...current,
          lessonId: saved.id,
          status: saved.status,
          lesson: current.lesson
            ? { ...current.lesson, lesson_title: saved.lesson_title }
            : null,
        }
        : current)
      setSaveMessage(status === 'approved' ? 'Lesson approved.' : 'Draft saved.')
      if (!planner.lessonId) {
        navigate(`/teacher/planner?lessonId=${encodeURIComponent(saved.id)}`, {
          replace: true,
        })
      }
    } catch (error: unknown) {
      setSaveError(getFriendlyAuthError(error))
    } finally {
      setSaving(false)
    }
  }

  async function handleMarkCompleted() {
    if (
      !planner?.lessonId ||
      planner.status !== 'approved' ||
      !window.confirm(`Mark "${planner.lesson?.lesson_title ?? 'this lesson'}" as completed? This records that the lesson was delivered.`)
    ) {
      return
    }

    setCompleting(true)
    setSaveError('')
    setSaveMessage('')
    try {
      await completeTeacherLesson(planner.lessonId)
      setPlanner((current) => current ? { ...current, status: 'completed' } : current)
      setSaveMessage('Lesson marked as completed.')
    } catch (completionError: unknown) {
      setSaveError(getFriendlyAuthError(completionError))
    } finally {
      setCompleting(false)
    }
  }

  if (!lessonId && !selection) {
    return (
      <Navigate
        to="/teacher"
        replace
        state={{ notice: 'Choose a curriculum topic from your dashboard to start planning a lesson.' }}
      />
    )
  }

  if (loading) {
    return (
      <>
        <PageHeader title="Lesson planner" description="Review and prepare a lesson for your assigned class." />
        <LoadingState label="Loading lesson planner" />
      </>
    )
  }

  if (loadError || !planner) {
    return (
      <>
        <PageHeader title="Lesson planner" />
        <ErrorState
          message={loadError || 'The lesson planner could not be loaded.'}
          onRetry={() => {
            setLoading(true)
            setLoadError('')
            setLoadRetry((value) => value + 1)
          }}
        />
      </>
    )
  }

  return (
    <>
      <PageHeader
        title={planner.lesson?.lesson_title ?? 'Lesson planner'}
        description={`Grade ${planner.classGrade} lesson · ${planner.topic.competency}`}
      />

      <Card className="p-5 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Badge>{planner.topic.competency}</Badge>
          {planner.status && (
            <Badge className="text-sm">{planner.status[0].toUpperCase() + planner.status.slice(1)}</Badge>
          )}
        </div>
        <h2 className="mt-3 text-card-title-lg text-charcoal">{planner.topic.topic}</h2>
        <p className="mt-1 text-sm text-darkgray">
          Grade {planner.classGrade} · {planner.topic.grade_band} grade band
        </p>
        {!planner.lesson && (
          <div className="mt-4">
            <h3 className="text-base font-semibold text-charcoal">Learning objectives</h3>
            <ul className="mt-2 grid gap-2">
              {planner.topic.learning_objectives.map((objective) => (
                <li className="flex gap-2 text-base leading-[1.6] text-darkgray" key={objective}>
                  <span aria-hidden="true" className="mt-[0.65em] h-1.5 w-1.5 shrink-0 rounded-full bg-darkgray" />
                  {objective}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="mt-5 grid gap-4 sm:grid-cols-[minmax(0,240px)_1fr] sm:items-end">
          <label className="grid gap-2 text-base font-medium text-charcoal">
            Lesson duration
            <select
              className="h-11 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal disabled:bg-ivory"
              value={planner.duration}
              disabled={isReadOnly || generating}
              onChange={(event) => {
                const duration = Number(event.target.value)
                setPlanner((current) => current ? { ...current, duration } : current)
                setSaveMessage('')
              }}
            >
              {durations.map((minutes) => (
                <option key={minutes} value={minutes}>{minutes} minutes</option>
              ))}
            </select>
          </label>
          {!isReadOnly && (
            <div className="flex flex-wrap gap-3">
              <Button
                type="button"
                disabled={generating}
                onClick={handleGenerate}
              >
                {planner.lesson ? 'Regenerate' : 'Generate lesson'}
              </Button>
              {planner.lesson && (
                <p className="self-center text-sm text-darkgray">
                  Regeneration replaces the current lesson content.
                </p>
              )}
            </div>
          )}
        </div>
      </Card>

      {planner.lesson?.source === 'template' && (
        <div
          className="mt-5 rounded-xl border border-softgray bg-white p-4 text-base leading-[1.6] text-charcoal"
          role="status"
        >
          The AI service is busy, so this is a starter template built from the curriculum. Please review and edit it before approving.
        </div>
      )}

      {generationError && (
        <div className="mt-5">
          <ErrorState
            message={generationError}
            onRetry={() => void generateCurrentLesson()}
          />
        </div>
      )}

      {generating ? (
        <Card className="mt-5 animate-pulse p-5 md:p-6" aria-busy="true">
          <p className="text-base font-medium text-charcoal">Preparing your lesson</p>
          <div className="mt-5 h-5 w-3/4 rounded-lg bg-softgray" />
          <div className="mt-3 h-5 w-full rounded-lg bg-softgray" />
          <div className="mt-3 h-28 rounded-lg bg-softgray" />
        </Card>
      ) : planner.lesson ? (
        <>
          <Card className="mt-5 p-5 md:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-card-title-lg text-charcoal">Lesson schedule</h2>
              <p className="text-base font-semibold text-charcoal">
                Total: {scheduledMinutes} / {planner.duration} minutes
              </p>
            </div>
            {durationError && (
              <p className="mt-3 text-sm text-charcoal" role="alert">{durationError}</p>
            )}
            {lessonError && (
              <p className="mt-3 text-sm text-charcoal" role="alert">{lessonError}</p>
            )}
            <div className="mt-5 grid gap-4">
              <Input
                label="Lesson title"
                value={planner.lesson.lesson_title}
                disabled={isReadOnly}
                maxLength={160}
                onChange={(event) => updateContent((lesson) => ({
                  ...lesson,
                  lesson_title: event.target.value,
                }))}
              />
              <label className="grid gap-2 text-base font-medium text-charcoal">
                Learning objectives (one per line)
                <textarea
                  className="min-h-28 w-full resize-y rounded-xl border border-softgray bg-white px-3 py-2 text-base leading-[1.6] text-charcoal focus-visible:outline-2 focus-visible:outline-charcoal disabled:bg-ivory"
                  value={planner.lesson.learning_objectives.join('\n')}
                  disabled={isReadOnly}
                  onChange={(event) => {
                    const objectives = event.target.value
                      .split(/\r?\n/)
                      .map((objective) => objective.trim())
                      .filter(Boolean)
                    updateContent((lesson) => ({
                      ...lesson,
                      learning_objectives: objectives,
                    }))
                  }}
                />
              </label>
              <label className="grid gap-2 text-base font-medium text-charcoal">
                Materials (one per line)
                <textarea
                  className="min-h-24 w-full resize-y rounded-xl border border-softgray bg-white px-3 py-2 text-base leading-[1.6] text-charcoal focus-visible:outline-2 focus-visible:outline-charcoal disabled:bg-ivory"
                  value={planner.lesson.materials.join('\n')}
                  disabled={isReadOnly}
                  onChange={(event) => {
                    const materials = event.target.value
                      .split(/\r?\n/)
                      .map((material) => material.trim())
                      .filter(Boolean)
                    updateContent((lesson) => ({ ...lesson, materials }))
                  }}
                />
              </label>
            </div>

            <ol className="mt-6 grid gap-4">
              {planner.lesson.sections.map((section, index) => (
                <li key={section.name}>
                  <Card className="p-4 sm:p-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <h3 className="text-card-title text-charcoal">{section.name}</h3>
                      <label className="flex min-h-11 items-center gap-2 text-sm font-medium text-charcoal">
                        Minutes
                        <input
                          className="h-11 w-24 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal disabled:bg-ivory"
                          type="number"
                          min="1"
                          step="1"
                          value={section.minutes || ''}
                          disabled={isReadOnly}
                          onChange={(event) => {
                            const minutes = event.target.value
                              ? Number(event.target.value)
                              : 0
                            updateContent((lesson) => ({
                              ...lesson,
                              sections: lesson.sections.map((currentSection, sectionIndex) =>
                                sectionIndex === index
                                  ? { ...currentSection, minutes }
                                  : currentSection,
                              ),
                            }))
                          }}
                        />
                      </label>
                    </div>
                    <label className="mt-3 grid gap-2 text-base font-medium text-charcoal">
                      Instructions
                      <textarea
                        className="min-h-28 w-full resize-y rounded-xl border border-softgray bg-white px-3 py-2 text-base leading-[1.6] text-charcoal focus-visible:outline-2 focus-visible:outline-charcoal disabled:bg-ivory"
                        value={section.instructions}
                        disabled={isReadOnly}
                        onChange={(event) => updateContent((lesson) => ({
                          ...lesson,
                          sections: lesson.sections.map((currentSection, sectionIndex) =>
                            sectionIndex === index
                              ? { ...currentSection, instructions: event.target.value }
                              : currentSection,
                          ),
                        }))}
                      />
                    </label>
                    {section.name === 'Discussion' && (
                      <label className="mt-3 grid gap-2 text-base font-medium text-charcoal">
                        Discussion questions (one per line)
                        <textarea
                          className="min-h-24 w-full resize-y rounded-xl border border-softgray bg-white px-3 py-2 text-base leading-[1.6] text-charcoal focus-visible:outline-2 focus-visible:outline-charcoal disabled:bg-ivory"
                          value={section.discussion_questions?.join('\n') ?? ''}
                          disabled={isReadOnly}
                          onChange={(event) => {
                            const questions = event.target.value
                              .split(/\r?\n/)
                              .map((question) => question.trim())
                              .filter(Boolean)
                            updateContent((lesson) => ({
                              ...lesson,
                              sections: lesson.sections.map((currentSection, sectionIndex) =>
                                sectionIndex === index
                                  ? { ...currentSection, discussion_questions: questions }
                                  : currentSection,
                              ),
                            }))
                          }}
                        />
                      </label>
                    )}
                  </Card>
                </li>
              ))}
            </ol>
            <label className="mt-5 grid gap-2 text-base font-medium text-charcoal">
              Teacher guidance
              <textarea
                className="min-h-24 w-full resize-y rounded-xl border border-softgray bg-white px-3 py-2 text-base leading-[1.6] text-charcoal focus-visible:outline-2 focus-visible:outline-charcoal disabled:bg-ivory"
                value={planner.lesson.teacher_guidance}
                disabled={isReadOnly}
                onChange={(event) => updateContent((lesson) => ({
                  ...lesson,
                  teacher_guidance: event.target.value,
                }))}
              />
            </label>
          </Card>

          {!isReadOnly ? (
            <div className="sticky bottom-0 z-20 -mx-4 mt-5 border-t border-softgray bg-white p-3 sm:static sm:mx-0 sm:border-0 sm:bg-transparent sm:p-0">
              <div className="mx-auto flex max-w-3xl flex-col gap-3 sm:flex-row sm:justify-end">
                {planner.status === 'approved' && planner.lessonId && (
                  <Button
                    variant="secondary"
                    disabled={saving || generating || completing}
                    onClick={() => void handleMarkCompleted()}
                  >
                    {completing ? 'Completing…' : 'Mark as completed'}
                  </Button>
                )}
                <Button
                  variant="secondary"
                  disabled={saving || generating || completing || !canSave}
                  onClick={() => void handleSave('draft')}
                >
                  {saving ? 'Saving…' : 'Save draft'}
                </Button>
                <Button
                  disabled={saving || generating || completing || !canApprove}
                  onClick={() => void handleSave('approved')}
                >
                  {saving ? 'Saving…' : 'Approve'}
                </Button>
              </div>
              {saveMessage && (
                <p className="mx-auto mt-2 max-w-3xl text-sm text-darkgray" role="status">
                  {saveMessage}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-softgray bg-white p-4 text-base text-darkgray">
              {saveMessage || 'Completed lessons are read-only.'}
            </p>
          )}
        </>
      ) : (
        <Card className="mt-5 p-5 md:p-6">
          <p className="text-base leading-[1.6] text-darkgray">
            Generate a lesson from this topic, then review its timing and classroom activities before saving or approving it.
          </p>
        </Card>
      )}

      {saveError && (
        <div className="mt-5">
          <ErrorState message={saveError} />
        </div>
      )}
    </>
  )
}
