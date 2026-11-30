import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/DashboardStates'
import { Input } from '../components/ui/Input'
import { TeacherLessonList } from '../components/teacher/TeacherLessonList'
import { useAuth } from '../contexts/useAuth'
import {
  fetchTopicsForBand,
  getCoverage,
  getSuggestion,
  gradeToAgeLabel,
  gradeToBand,
  type CurriculumCoverage,
  type CurriculumTopic,
} from '../services/curriculum'
import { getFriendlyAuthError } from '../services/auth'
import { getTeacherWorkspace, type TeacherWorkspace } from '../services/teacher'
import { listTeacherLessons, type TeacherLessonSummary } from '../services/lessons'

type ClassCurriculum = {
  classId: string
  topics: CurriculumTopic[]
  suggestion: CurriculumTopic | null
  coverage: CurriculumCoverage
}

function dashboardNotice(value: unknown): string | null {
  if (typeof value !== 'object' || value === null || !('notice' in value)) return null
  return typeof value.notice === 'string' ? value.notice : null
}

export function TeacherPage() {
  const { profile } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const profileId = profile?.id
  const schoolId = profile?.school_id
  const [workspace, setWorkspace] = useState<TeacherWorkspace | null>(null)
  const [loading, setLoading] = useState(true)
  const [workspaceError, setWorkspaceError] = useState('')
  const [workspaceRetry, setWorkspaceRetry] = useState(0)
  const [recentLessons, setRecentLessons] = useState<TeacherLessonSummary[]>([])
  const [recentLoading, setRecentLoading] = useState(true)
  const [recentError, setRecentError] = useState('')
  const [recentRetry, setRecentRetry] = useState(0)
  const [selectedClassId, setSelectedClassId] = useState('')
  const [curriculum, setCurriculum] = useState<ClassCurriculum | null>(null)
  const [curriculumError, setCurriculumError] = useState<{ classId: string; message: string } | null>(null)
  const [curriculumRetry, setCurriculumRetry] = useState(0)
  const [skipTopicIds, setSkipTopicIds] = useState<string[]>([])
  const [suggestionBusy, setSuggestionBusy] = useState(false)
  const [suggestionActionError, setSuggestionActionError] = useState('')
  const [chooserOpen, setChooserOpen] = useState(false)
  const [editingTitle, setEditingTitle] = useState(false)
  const [editedTitle, setEditedTitle] = useState('')

  const loadWorkspace = useCallback(async () => {
    if (!profileId || !schoolId) return
    try {
      setWorkspace(await getTeacherWorkspace(profileId, schoolId))
    } catch (loadError: unknown) {
      setWorkspaceError(getFriendlyAuthError(loadError))
    } finally {
      setLoading(false)
    }
  }, [profileId, schoolId])

  useEffect(() => {
    void loadWorkspace()
  }, [loadWorkspace, workspaceRetry])

  const teacherId = workspace?.teacher.id
  useEffect(() => {
    if (!teacherId) return
    const assignedTeacherId = teacherId
    if (!schoolId) return
    const assignedSchoolId = schoolId
    let active = true
    async function loadRecentLessons() {
      try {
        const lessons = await listTeacherLessons(assignedTeacherId, assignedSchoolId, 5)
        if (active) setRecentLessons(lessons)
      } catch (loadError: unknown) {
        if (active) setRecentError(getFriendlyAuthError(loadError))
      } finally {
        if (active) setRecentLoading(false)
      }
    }

    void loadRecentLessons()
    return () => {
      active = false
    }
  }, [recentRetry, schoolId, teacherId])

  const activeClass = useMemo(() => {
    if (!workspace?.classes.length) return null
    return workspace.classes.find((schoolClass) => schoolClass.id === selectedClassId)
      ?? workspace.classes[0]
  }, [selectedClassId, workspace])

  useEffect(() => {
    if (!activeClass) return
    const assignedClass = activeClass
    let active = true

    async function loadClassCurriculum() {
      try {
        const band = gradeToBand(assignedClass.grade)
        const [topics, suggestion, coverage] = await Promise.all([
          fetchTopicsForBand(band),
          getSuggestion({ classId: assignedClass.id, band }),
          getCoverage(assignedClass.id, band),
        ])
        if (!active) return
        setCurriculum({ classId: assignedClass.id, topics, suggestion, coverage })
        setCurriculumError(null)
      } catch (loadError: unknown) {
        if (!active) return
        setCurriculumError({
          classId: assignedClass.id,
          message: getFriendlyAuthError(loadError),
        })
      }
    }

    void loadClassCurriculum()
    return () => {
      active = false
    }
  }, [activeClass, curriculumRetry])

  const activeCurriculum =
    curriculum?.classId === activeClass?.id ? curriculum : null
  const activeCurriculumError =
    curriculumError && activeClass && curriculumError.classId === activeClass.id
      ? curriculumError.message
      : ''
  const curriculumLoading = Boolean(
    activeClass && !activeCurriculum && !activeCurriculumError,
  )
  const notice = dashboardNotice(location.state)

  const topicGroups = useMemo(() => {
    const groups = new Map<string, CurriculumTopic[]>()
    for (const topic of activeCurriculum?.topics ?? []) {
      const group = groups.get(topic.competency) ?? []
      group.push(topic)
      groups.set(topic.competency, group)
    }
    return [...groups.entries()]
  }, [activeCurriculum?.topics])

  async function handleAnotherSuggestion() {
    if (!activeClass || !activeCurriculum?.suggestion) return
    setSuggestionBusy(true)
    setSuggestionActionError('')
    const nextSkippedIds = [...skipTopicIds, activeCurriculum.suggestion.id]
    try {
      const nextSuggestion = await getSuggestion({
        classId: activeClass.id,
        band: gradeToBand(activeClass.grade),
        skipTopicIds: nextSkippedIds,
      })
      setSkipTopicIds(nextSkippedIds)
      setEditedTitle('')
      setEditingTitle(false)
      setCurriculum((current) =>
        current?.classId === activeClass.id
          ? { ...current, suggestion: nextSuggestion }
          : current,
      )
    } catch (suggestionError: unknown) {
      setSuggestionActionError(getFriendlyAuthError(suggestionError))
    } finally {
      setSuggestionBusy(false)
    }
  }

  function chooseTopic(topic: CurriculumTopic) {
    if (!activeClass) return
    setSkipTopicIds((current) => {
      const next = current.filter((topicId) => topicId !== topic.id)
      const previousSuggestionId = activeCurriculum?.suggestion?.id
      return previousSuggestionId && previousSuggestionId !== topic.id
        ? [...next, previousSuggestionId]
        : next
    })
    setCurriculum((current) =>
      current?.classId === activeClass.id
        ? { ...current, suggestion: topic }
        : current,
    )
    setEditedTitle('')
    setEditingTitle(false)
    setChooserOpen(false)
  }

  function handlePlanLesson() {
    if (!activeClass || !activeCurriculum?.suggestion) return
    const topic = activeCurriculum.suggestion
    navigate('/teacher/planner', {
      state: {
        topic: editedTitle.trim()
          ? { ...topic, topic: editedTitle.trim() }
          : topic,
        classId: activeClass.id,
        lessonDuration: activeClass.lesson_duration,
      },
    })
  }

  function saveTopicTitle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editedTitle.trim()) return
    setEditedTitle(editedTitle.trim())
    setEditingTitle(false)
  }

  if (loading) {
    return (
      <>
        <PageHeader title="Teacher dashboard" description="Your class and curriculum suggestions." />
        <LoadingState label="Loading teacher workspace" />
      </>
    )
  }

  if (workspaceError || !workspace) {
    return (
      <>
        <PageHeader title="Teacher dashboard" />
        <ErrorState
          message={workspaceError || 'Your teacher workspace could not be loaded.'}
          onRetry={() => {
            setLoading(true)
            setWorkspaceError('')
            setWorkspaceRetry((value) => value + 1)
          }}
        />
      </>
    )
  }

  const assignedClasses = workspace.classes

  return (
    <>
      <PageHeader
        title={`Good to see you, ${profile?.full_name ?? workspace.teacher.name}`}
        description="A practical starting point for emotional intelligence learning with your class."
      />
      {notice && (
        <p className="mb-5 rounded-xl border border-softgray bg-white p-4 text-base text-charcoal" role="status">
          {notice}
        </p>
      )}

      {assignedClasses.length === 0 ? (
        <EmptyState
          title="Your administrator has not assigned a class yet"
          description="Once your administrator assigns a class, you’ll see its age group, lesson duration, and suggested curriculum topics here."
        />
      ) : activeClass ? (
        <>
          <Card className="p-5 md:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-sm font-medium text-darkgray">Your assigned class</p>
                <h2 className="mt-1 text-card-title-lg text-charcoal">
                  Grade {activeClass.grade}
                  {activeClass.section ? ` · ${activeClass.section}` : ''}
                </h2>
                <p className="mt-1 text-base text-darkgray">
                  {gradeToAgeLabel(activeClass.grade)}
                </p>
              </div>
              {assignedClasses.length > 1 && (
                <label className="grid w-full gap-2 text-sm font-medium text-charcoal sm:max-w-xs">
                  Switch class
                  <select
                    className="h-11 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal"
                    value={activeClass.id}
                    onChange={(event) => {
                      setSelectedClassId(event.target.value)
                      setSkipTopicIds([])
                      setSuggestionActionError('')
                      setEditedTitle('')
                      setEditingTitle(false)
                    }}
                  >
                    {assignedClasses.map((schoolClass) => (
                      <option key={schoolClass.id} value={schoolClass.id}>
                        Grade {schoolClass.grade}{schoolClass.section ? ` · ${schoolClass.section}` : ''}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <dl className="mt-5 grid gap-4 border-t border-softgray pt-4 sm:grid-cols-3">
              <div>
                <dt className="text-sm text-darkgray">Speciality</dt>
                <dd className="mt-1 text-base font-medium text-charcoal">
                  {workspace.teacher.speciality ?? 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-darkgray">Students</dt>
                <dd className="mt-1 text-base font-medium text-charcoal">
                  {activeClass.student_count}
                </dd>
              </div>
              <div>
                <dt className="text-sm text-darkgray">Lesson duration</dt>
                <dd className="mt-1 text-base font-medium text-charcoal">
                  {activeClass.lesson_duration} minutes
                </dd>
              </div>
            </dl>
          </Card>

          {curriculumLoading ? (
            <div className="mt-6">
              <LoadingState label="Loading curriculum suggestions" />
            </div>
          ) : activeCurriculumError ? (
            <div className="mt-6">
              <ErrorState
                message={activeCurriculumError}
                onRetry={() => {
                  setCurriculumError(null)
                  setCurriculum(null)
                  setCurriculumRetry((value) => value + 1)
                }}
              />
            </div>
          ) : activeCurriculum ? (
            <>
              <section className="mt-6">
                <h2 className="mb-3 text-card-title-lg text-charcoal">Suggested topic</h2>
                {activeCurriculum.suggestion ? (
                  <Card className="p-5 md:p-6">
                    <Badge>{activeCurriculum.suggestion.competency}</Badge>
                    {editingTitle ? (
                      <form className="mt-4 grid gap-3 sm:grid-cols-[1fr_auto_auto]" onSubmit={saveTopicTitle}>
                        <Input
                          label="Topic title"
                          value={editedTitle || activeCurriculum.suggestion.topic}
                          onChange={(event) => setEditedTitle(event.target.value)}
                          maxLength={120}
                          required
                        />
                        <Button className="self-end" type="submit">Save title</Button>
                        <Button
                          className="self-end"
                          type="button"
                          variant="secondary"
                          onClick={() => {
                            setEditedTitle('')
                            setEditingTitle(false)
                          }}
                        >
                          Cancel
                        </Button>
                      </form>
                    ) : (
                      <h3 className="mt-3 text-card-title-lg text-charcoal">
                        {editedTitle || activeCurriculum.suggestion.topic}
                      </h3>
                    )}
                    <div className="mt-4">
                      <h4 className="text-sm font-semibold text-charcoal">Learning objectives</h4>
                      <ul className="mt-2 grid gap-2">
                        {activeCurriculum.suggestion.learning_objectives.map((objective) => (
                          <li className="flex gap-2 text-base leading-[1.6] text-darkgray" key={objective}>
                            <span aria-hidden="true" className="mt-[0.65em] h-1.5 w-1.5 shrink-0 rounded-full bg-darkgray" />
                            {objective}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="mt-5 flex flex-wrap gap-3">
                      <Button onClick={handlePlanLesson}>Plan this lesson</Button>
                      <Button
                        variant="secondary"
                        disabled={suggestionBusy}
                        onClick={() => void handleAnotherSuggestion()}
                      >
                        {suggestionBusy ? 'Finding another…' : 'Another suggestion'}
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => setChooserOpen((open) => !open)}
                      >
                        {chooserOpen ? 'Close topic list' : 'Choose a different topic'}
                      </Button>
                      {!editingTitle && (
                        <Button
                          variant="ghost"
                          onClick={() => {
                            setEditedTitle(activeCurriculum.suggestion?.topic ?? '')
                            setEditingTitle(true)
                          }}
                        >
                          Edit topic title
                        </Button>
                      )}
                    </div>
                    {suggestionActionError && (
                      <p className="mt-4 text-sm text-charcoal" role="alert">
                        {suggestionActionError}
                      </p>
                    )}
                  </Card>
                ) : (
                  <EmptyState
                    title={
                      activeCurriculum.coverage.totalTopics === 0
                        ? 'No curriculum topics are available'
                        : 'All topics are covered'
                    }
                    description={
                      activeCurriculum.coverage.totalTopics === 0
                        ? 'There are no topics for this grade band yet. Ask your administrator to check the school curriculum setup.'
                        : 'Your class has an approved or completed lesson for every topic in this grade band.'
                    }
                  />
                )}
              </section>

              {chooserOpen && (
                <Card className="mt-4 p-5 md:p-6">
                  <h3 className="text-card-title-lg text-charcoal">Choose a curriculum topic</h3>
                  <div className="mt-4 grid gap-5">
                    {topicGroups.map(([competency, topics]) => (
                      <section key={competency}>
                        <h4 className="text-base font-semibold text-charcoal">{competency}</h4>
                        <ul className="mt-2 grid gap-2">
                          {topics.map((topic) => (
                            <li key={topic.id}>
                              <button
                                type="button"
                                className="min-h-11 w-full rounded-lg border border-softgray px-3 py-2 text-left text-base text-charcoal hover:bg-ivory focus-visible:outline-2 focus-visible:outline-charcoal"
                                aria-pressed={topic.id === activeCurriculum.suggestion?.id}
                                onClick={() => chooseTopic(topic)}
                              >
                                {topic.topic}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </section>
                    ))}
                  </div>
                </Card>
              )}

              <section className="mt-6">
                <Card className="p-5 md:p-6">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-card-title-lg text-charcoal">Curriculum coverage</h2>
                    <p className="text-sm text-darkgray">
                      {activeCurriculum.coverage.completedTopics} of {activeCurriculum.coverage.totalTopics} topics completed
                    </p>
                  </div>
                  <div
                    className="mt-4 h-3 overflow-hidden rounded-full bg-softgray"
                    role="progressbar"
                    aria-label="Completed curriculum topics"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={activeCurriculum.coverage.percentage}
                  >
                    <div
                      className="h-full rounded-full bg-charcoal transition-[width]"
                      style={{ width: `${activeCurriculum.coverage.percentage}%` }}
                    />
                  </div>
                  <p className="mt-2 text-sm text-darkgray">
                    {activeCurriculum.coverage.percentage}% complete for this grade band
                  </p>
                </Card>
              </section>
            </>
          ) : null}

        </>
      ) : null}

      <section className="mt-6">
        <h2 className="mb-3 text-card-title-lg text-charcoal">Recent lessons</h2>
        {recentLoading ? (
          <LoadingState label="Loading recent lessons" />
        ) : recentError ? (
          <ErrorState
            message={recentError}
            onRetry={() => {
              setRecentLoading(true)
              setRecentError('')
              setRecentRetry((value) => value + 1)
            }}
          />
        ) : recentLessons.length === 0 ? (
          <EmptyState
            title="No lessons to show yet"
            description="Lessons you save or approve will appear here for quick review."
          />
        ) : (
          <TeacherLessonList lessons={recentLessons} />
        )}
      </section>
    </>
  )
}
