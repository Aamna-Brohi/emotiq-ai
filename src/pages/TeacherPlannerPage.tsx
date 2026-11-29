import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { Badge } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { PageHeader } from '../components/ui/DashboardStates'
import type { CurriculumTopic, GradeBand } from '../services/curriculum'

type PlannerSelection = {
  topic: CurriculumTopic
  classId: string
  lessonDuration: number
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

export function TeacherPlannerPage() {
  const location = useLocation()
  const selection = plannerSelection(location.state)
  const [duration, setDuration] = useState(selection?.lessonDuration ?? 30)

  if (!selection) {
    return (
      <Navigate
        to="/teacher"
        replace
        state={{ notice: 'Choose a curriculum topic from your dashboard to start planning a lesson.' }}
      />
    )
  }

  return (
    <>
      <PageHeader
        title="Lesson planner"
        description="Review the learning focus and choose a lesson length before generation becomes available."
      />
      <Card className="max-w-3xl p-5 md:p-6">
        <Badge>{selection.topic.competency}</Badge>
        <h2 className="mt-3 text-card-title-lg text-charcoal">{selection.topic.topic}</h2>
        <p className="mt-1 text-sm text-darkgray">
          Grade band {selection.topic.grade_band}
        </p>
        <div className="mt-5">
          <h3 className="text-base font-semibold text-charcoal">Learning objectives</h3>
          <ul className="mt-2 grid gap-2">
            {selection.topic.learning_objectives.map((objective) => (
              <li className="flex gap-2 text-base leading-[1.6] text-darkgray" key={objective}>
                <span aria-hidden="true" className="mt-[0.65em] h-1.5 w-1.5 shrink-0 rounded-full bg-darkgray" />
                {objective}
              </li>
            ))}
          </ul>
        </div>
        <label className="mt-6 grid max-w-sm gap-2 text-base font-medium text-charcoal">
          Lesson duration
          <select
            className="h-11 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal"
            value={duration}
            onChange={(event) => setDuration(Number(event.target.value))}
          >
            {durations.map((minutes) => (
              <option key={minutes} value={minutes}>{minutes} minutes</option>
            ))}
          </select>
        </label>
        <Button className="mt-5 w-full sm:w-auto" disabled type="button">
          Generate lesson (coming next step)
        </Button>
      </Card>
    </>
  )
}
