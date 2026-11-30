import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/DashboardStates'
import { Input } from '../components/ui/Input'
import { useAuth } from '../contexts/useAuth'
import { getFriendlyAuthError } from '../services/auth'
import {
  deleteSchoolClass,
  listSchoolClasses,
  listSchoolTeachers,
  saveSchoolClass,
  type SchoolClass,
  type SchoolTeacher,
} from '../services/admin'

const grades = ['KG', ...Array.from({ length: 10 }, (_, index) => String(index + 1))]
const durations = [15, 20, 30, 40, 45]

type ClassFormState = {
  grade: string
  section: string
  studentCount: string
  lessonDuration: string
  teacherId: string
}

const blankForm: ClassFormState = {
  grade: 'KG',
  section: '',
  studentCount: '0',
  lessonDuration: '30',
  teacherId: '',
}

export function AdminClassesPage() {
  const { profile } = useAuth()
  const schoolId = profile?.school_id
  const [classes, setClasses] = useState<SchoolClass[]>([])
  const [teachers, setTeachers] = useState<SchoolTeacher[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [retry, setRetry] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [form, setForm] = useState<ClassFormState>(blankForm)

  const loadData = useCallback(async () => {
    if (!schoolId) return
    try {
      const [nextClasses, nextTeachers] = await Promise.all([
        listSchoolClasses(schoolId),
        listSchoolTeachers(schoolId),
      ])
      setClasses(nextClasses)
      setTeachers(nextTeachers)
    } catch (loadError: unknown) {
      setError(getFriendlyAuthError(loadError))
    } finally {
      setLoading(false)
    }
  }, [schoolId])

  useEffect(() => {
    void loadData()
  }, [loadData, retry])

  function startNewClass() {
    setSuccessMessage('')
    setEditingId(null)
    setForm(blankForm)
    setFormOpen(true)
  }

  function startEditing(schoolClass: SchoolClass) {
    setSuccessMessage('')
    setEditingId(schoolClass.id)
    setForm({
      grade: schoolClass.grade,
      section: schoolClass.section ?? '',
      studentCount: String(schoolClass.student_count),
      lessonDuration: String(schoolClass.lesson_duration),
      teacherId: schoolClass.teacher_id ?? '',
    })
    setFormOpen(true)
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!schoolId) return
    setSaving(true)
    setError('')
    setSuccessMessage('')
    try {
      await saveSchoolClass(
        schoolId,
        {
          grade: form.grade,
          section: form.section.trim(),
          student_count: Number(form.studentCount),
          lesson_duration: Number(form.lessonDuration),
          teacher_id: form.teacherId || null,
        },
        editingId ?? undefined,
      )
      setSuccessMessage(editingId ? 'Class changes saved.' : 'Class added.')
      setFormOpen(false)
      setEditingId(null)
      setLoading(true)
      await loadData()
    } catch (saveError: unknown) {
      setError(getFriendlyAuthError(saveError))
      setLoading(true)
      await loadData()
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(schoolClass: SchoolClass) {
    if (!schoolId) return
    const label = `${schoolClass.grade}${schoolClass.section ? ` ${schoolClass.section}` : ''}`
    if (!window.confirm(`Delete class ${label}? This action cannot be undone.`)) return

    setError('')
    setSuccessMessage('')
    try {
      await deleteSchoolClass(schoolId, schoolClass.id)
      setSuccessMessage('Class deleted.')
      setLoading(true)
      await loadData()
    } catch (deleteError: unknown) {
      setError(getFriendlyAuthError(deleteError))
    }
  }

  return (
    <>
      <PageHeader
        title="Classes"
        description="Set grade levels, class sizes, lesson duration, and teacher assignments."
        action={
          <Button onClick={startNewClass}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add class
          </Button>
        }
      />

      {successMessage && (
        <p className="mb-5 rounded-xl border border-softgray bg-white p-4 text-sm text-charcoal" role="status">
          {successMessage}
        </p>
      )}

      {error && (
        <div className="mb-5">
          <ErrorState
            message={error}
            onRetry={() => {
              setLoading(true)
              setError('')
              setRetry((value) => value + 1)
            }}
          />
        </div>
      )}

      {formOpen && (
        <Card className="mb-6 p-5 md:p-6">
          <h2 className="text-card-title-lg text-charcoal">
            {editingId ? 'Edit class' : 'Add a class'}
          </h2>
          <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={handleSave}>
            <label className="grid gap-2 text-base font-medium text-charcoal">
              Grade
              <select
                className="h-11 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal"
                value={form.grade}
                onChange={(event) => setForm({ ...form, grade: event.target.value })}
              >
                {grades.map((grade) => <option key={grade}>{grade}</option>)}
              </select>
            </label>
            <Input
              label="Section"
              value={form.section}
              onChange={(event) => setForm({ ...form, section: event.target.value })}
              placeholder="For example, A"
            />
            <Input
              label="Student count"
              type="number"
              min="0"
              value={form.studentCount}
              onChange={(event) => setForm({ ...form, studentCount: event.target.value })}
              required
            />
            <label className="grid gap-2 text-base font-medium text-charcoal">
              Lesson duration
              <select
                className="h-11 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal"
                value={form.lessonDuration}
                onChange={(event) => setForm({ ...form, lessonDuration: event.target.value })}
              >
                {durations.map((duration) => (
                  <option key={duration} value={duration}>{duration} minutes</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-base font-medium text-charcoal sm:col-span-2">
              Teacher
              <select
                className="h-11 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal"
                value={form.teacherId}
                onChange={(event) => setForm({ ...form, teacherId: event.target.value })}
              >
                <option value="">Not assigned</option>
                {teachers.map((teacher) => (
                  <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving…' : editingId ? 'Save changes' : 'Add class'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <LoadingState label="Loading classes" />
      ) : error && classes.length === 0 ? null : classes.length === 0 ? (
        <EmptyState
          title="No classes yet"
          description="Add a class to organize grade-level EI lessons and assign a teacher."
          action={<Button onClick={startNewClass}>Add your first class</Button>}
        />
      ) : (
        <>
          <div className="grid gap-3 xl:hidden">
            {classes.map((schoolClass) => (
              <Card className="p-5" key={schoolClass.id}>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="text-card-title-lg text-charcoal">
                      Grade {schoolClass.grade}{schoolClass.section ? ` · ${schoolClass.section}` : ''}
                    </h2>
                    <p className="mt-1 text-sm text-darkgray">
                      {schoolClass.student_count} students · {schoolClass.lesson_duration} minutes
                    </p>
                    <p className="mt-2 text-sm text-darkgray">
                      Teacher: {schoolClass.teacher_name ?? 'Not assigned'}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <IconButton label="Edit class" onClick={() => startEditing(schoolClass)}>
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </IconButton>
                    <IconButton label="Delete class" onClick={() => void handleDelete(schoolClass)}>
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </IconButton>
                  </div>
                </div>
              </Card>
            ))}
          </div>
          <div className="hidden overflow-x-auto rounded-xl border border-softgray bg-white xl:block">
            <table className="w-full border-collapse text-left">
              <thead className="bg-softgray/60 text-sm text-darkgray">
                <tr>
                  <th className="px-5 py-3 font-medium">Class</th>
                  <th className="px-5 py-3 font-medium">Students</th>
                  <th className="px-5 py-3 font-medium">Lesson length</th>
                  <th className="px-5 py-3 font-medium">Assigned teacher</th>
                  <th className="px-5 py-3 font-medium"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {classes.map((schoolClass) => (
                  <tr className="border-t border-softgray" key={schoolClass.id}>
                    <td className="px-5 py-4 font-medium text-charcoal">
                      Grade {schoolClass.grade}{schoolClass.section ? ` · ${schoolClass.section}` : ''}
                    </td>
                    <td className="px-5 py-4 text-base text-darkgray">{schoolClass.student_count}</td>
                    <td className="px-5 py-4 text-base text-darkgray">{schoolClass.lesson_duration} min</td>
                    <td className="px-5 py-4 text-base text-darkgray">{schoolClass.teacher_name ?? 'Not assigned'}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-1">
                        <IconButton label="Edit class" onClick={() => startEditing(schoolClass)}>
                          <Pencil aria-hidden="true" className="h-4 w-4" />
                        </IconButton>
                        <IconButton label="Delete class" onClick={() => void handleDelete(schoolClass)}>
                          <Trash2 aria-hidden="true" className="h-4 w-4" />
                        </IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  )
}

function IconButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: ReactNode
}) {
  return (
    <button
      type="button"
      className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-darkgray hover:bg-ivory hover:text-charcoal focus-visible:outline-2 focus-visible:outline-charcoal"
      aria-label={label}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
