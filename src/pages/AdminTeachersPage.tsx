import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/DashboardStates'
import { Input } from '../components/ui/Input'
import { useAuth } from '../contexts/useAuth'
import { getFriendlyAuthError } from '../services/auth'
import {
  listSchoolTeachers,
  listUnassignedClasses,
  assignSchoolTeacherToClass,
  type SchoolTeacher,
  type SchoolClass,
} from '../services/admin'
import { createSchoolTeacher } from '../services/teachers'

const specialities = [
  'Mathematics',
  'Science',
  'English',
  'Urdu',
  'Arts',
  'Physical Education',
  'Other',
]

export function AdminTeachersPage() {
  const { profile } = useAuth()
  const schoolId = profile?.school_id
  const [teachers, setTeachers] = useState<SchoolTeacher[]>([])
  const [unassignedClasses, setUnassignedClasses] = useState<SchoolClass[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [assignmentSaving, setAssignmentSaving] = useState(false)
  const [error, setError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [classOptionsError, setClassOptionsError] = useState('')
  const [classOptionsLoading, setClassOptionsLoading] = useState(false)
  const [retry, setRetry] = useState(0)
  const [formOpen, setFormOpen] = useState(false)
  const [editingTeacherId, setEditingTeacherId] = useState<string | null>(null)
  const [selectedClassId, setSelectedClassId] = useState('')

  const loadData = useCallback(async () => {
    if (!schoolId) return
    try {
      const [nextTeachers, nextClasses] = await Promise.all([
        listSchoolTeachers(schoolId),
        listUnassignedClasses(schoolId),
      ])
      setTeachers(nextTeachers)
      setUnassignedClasses(nextClasses)
      setClassOptionsError('')
    } catch (loadError: unknown) {
      setError(getFriendlyAuthError(loadError))
    } finally {
      setLoading(false)
    }
  }, [schoolId])

  useEffect(() => {
    void loadData()
  }, [loadData, retry])

  async function openAddForm() {
    setSuccessMessage('')
    setFormOpen(true)
    if (!schoolId) return
    setClassOptionsLoading(true)
    setClassOptionsError('')
    try {
      setUnassignedClasses(await listUnassignedClasses(schoolId))
    } catch (loadError: unknown) {
      setClassOptionsError(getFriendlyAuthError(loadError))
    } finally {
      setClassOptionsLoading(false)
    }
  }

  async function openAssignmentEditor(teacher: SchoolTeacher) {
    setSuccessMessage('')
    setEditingTeacherId(teacher.id)
    setSelectedClassId(teacher.assigned_class_id ?? '')
    if (!schoolId) return
    setClassOptionsLoading(true)
    setClassOptionsError('')
    try {
      setUnassignedClasses(await listUnassignedClasses(schoolId))
    } catch (loadError: unknown) {
      setClassOptionsError(getFriendlyAuthError(loadError))
    } finally {
      setClassOptionsLoading(false)
    }
  }

  async function saveAssignment(teacherId: string) {
    if (!schoolId) return
    setAssignmentSaving(true)
    setError('')
    setSuccessMessage('')
    try {
      await assignSchoolTeacherToClass(schoolId, selectedClassId || null, teacherId)
      setSuccessMessage('Class assignment saved.')
      setEditingTeacherId(null)
      setLoading(true)
      await loadData()
    } catch (saveError: unknown) {
      setError(getFriendlyAuthError(saveError))
      setLoading(true)
      await loadData()
    } finally {
      setAssignmentSaving(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    if (!schoolId) return
    const values = new FormData(formElement)
    setSaving(true)
    setError('')
    setSuccessMessage('')
    try {
      await createSchoolTeacher({
        name: String(values.get('name') ?? '').trim(),
        email: String(values.get('email') ?? '').trim(),
        temporaryPassword: String(values.get('temporaryPassword') ?? ''),
        speciality: String(values.get('speciality') ?? ''),
        classId: String(values.get('classId') ?? '') || null,
      })
      setSuccessMessage('Teacher account created.')
      formElement.reset()
      setFormOpen(false)
      setLoading(true)
      await loadData()
    } catch (createError: unknown) {
      setError(getFriendlyAuthError(createError))
      setLoading(true)
      await loadData()
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Teachers"
        description="Manage teacher accounts and connect each teacher to a class."
        action={
          <Button onClick={() => {
            if (formOpen) {
              setFormOpen(false)
            } else {
              void openAddForm()
            }
          }}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            {formOpen ? 'Close form' : 'Add teacher'}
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
          <h2 className="text-card-title-lg text-charcoal">Add a teacher</h2>
          <p className="mt-1 text-sm leading-6 text-darkgray">
            Share the temporary password with the teacher securely. They can use it to sign in.
          </p>
          <form className="mt-4 grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
            <Input label="Teacher name" name="name" autoComplete="name" required />
            <Input
              label="Email address"
              name="email"
              type="email"
              autoComplete="email"
              required
            />
            <Input
              label="Temporary password"
              name="temporaryPassword"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
            <label className="grid gap-2 text-base font-medium text-charcoal">
              Speciality
              <select
                name="speciality"
                className="h-11 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal"
                defaultValue=""
                required
              >
                <option value="" disabled>Select a speciality</option>
                {specialities.map((speciality) => (
                  <option key={speciality}>{speciality}</option>
                ))}
              </select>
            </label>
            <label className="grid gap-2 text-base font-medium text-charcoal">
              Assign to a class
              <select
                name="classId"
                className="h-11 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal"
                defaultValue=""
                disabled={classOptionsLoading}
              >
                <option value="">{classOptionsLoading ? 'Loading classes…' : 'Do not assign yet'}</option>
                {unassignedClasses.map((schoolClass) => (
                  <option key={schoolClass.id} value={schoolClass.id}>
                    Grade {schoolClass.grade}{schoolClass.section ? ` - Section ${schoolClass.section}` : ''}
                  </option>
                ))}
              </select>
              {classOptionsError ? (
                <span className="text-sm font-normal text-darkgray" role="alert">
                  {classOptionsError}{' '}
                  <button
                    className="min-h-11 font-medium text-charcoal underline underline-offset-2"
                    type="button"
                    onClick={() => void openAddForm()}
                  >
                    Try again
                  </button>
                </span>
              ) : !classOptionsLoading && unassignedClasses.length === 0 ? (
                <span className="text-sm font-normal leading-6 text-darkgray">
                  No unassigned classes.{' '}
                  <Link className="font-medium text-charcoal underline underline-offset-2" to="/admin/classes">
                    Create a class first
                  </Link>
                  .
                </span>
              ) : null}
            </label>
            <div className="flex flex-wrap gap-3 sm:col-span-2">
              <Button type="submit" disabled={saving}>
                {saving ? 'Creating teacher…' : 'Create teacher'}
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={() => setFormOpen(false)}
              >
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {loading ? (
        <LoadingState label="Loading teachers" />
      ) : error && teachers.length === 0 ? null : teachers.length === 0 ? (
        <EmptyState
          title="No teachers added"
          description="Create a teacher account so they can sign in and work with their assigned class."
          action={<Button onClick={() => void openAddForm()}>Add your first teacher</Button>}
        />
      ) : (
        <>
          <div className="grid gap-3 xl:hidden">
            {teachers.map((teacher) => (
              <Card className="p-5" key={teacher.id}>
                <h2 className="text-card-title-lg text-charcoal">{teacher.name}</h2>
                <p className="mt-1 break-words text-sm text-darkgray">{teacher.email}</p>
                <dl className="mt-3 grid gap-2 text-sm">
                  <div className="flex justify-between gap-3">
                    <dt className="text-darkgray">Speciality</dt>
                    <dd className="text-right text-charcoal">{teacher.speciality ?? 'Not specified'}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-darkgray">Assigned class</dt>
                    <dd className="text-right text-charcoal">{teacher.assigned_class ?? 'Not assigned'}</dd>
                  </div>
                </dl>
                {editingTeacherId === teacher.id ? (
                  <AssignmentEditor
                    teacher={teacher}
                    classes={unassignedClasses}
                    selectedClassId={selectedClassId}
                    loading={classOptionsLoading}
                    saving={assignmentSaving}
                    error={classOptionsError}
                    onChange={setSelectedClassId}
                    onSave={() => void saveAssignment(teacher.id)}
                    onCancel={() => setEditingTeacherId(null)}
                    onRetry={() => void openAssignmentEditor(teacher)}
                  />
                ) : (
                  <Button
                    className="mt-4 w-full"
                    variant="secondary"
                    onClick={() => void openAssignmentEditor(teacher)}
                  >
                    {teacher.assigned_class ? 'Change class' : 'Assign class'}
                  </Button>
                )}
              </Card>
            ))}
          </div>
          <div className="hidden overflow-x-auto rounded-xl border border-softgray bg-white xl:block">
            <table className="w-full border-collapse text-left">
              <thead className="bg-softgray/60 text-sm text-darkgray">
                <tr>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Speciality</th>
                  <th className="px-5 py-3 font-medium">Assigned class</th>
                  <th className="px-5 py-3 font-medium"><span className="sr-only">Assignment actions</span></th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((teacher) => (
                  <tr className="border-t border-softgray" key={teacher.id}>
                    <td className="px-5 py-4 font-medium text-charcoal">{teacher.name}</td>
                    <td className="px-5 py-4 text-base text-darkgray">{teacher.email}</td>
                    <td className="px-5 py-4 text-base text-darkgray">{teacher.speciality ?? 'Not specified'}</td>
                    <td className="px-5 py-4 text-base text-darkgray">{teacher.assigned_class ?? 'Not assigned'}</td>
                    <td className="px-5 py-3 text-right">
                      {editingTeacherId === teacher.id ? (
                        <AssignmentEditor
                          teacher={teacher}
                          classes={unassignedClasses}
                          selectedClassId={selectedClassId}
                          loading={classOptionsLoading}
                          saving={assignmentSaving}
                          error={classOptionsError}
                          onChange={setSelectedClassId}
                          onSave={() => void saveAssignment(teacher.id)}
                          onCancel={() => setEditingTeacherId(null)}
                          onRetry={() => void openAssignmentEditor(teacher)}
                        />
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => void openAssignmentEditor(teacher)}
                        >
                          {teacher.assigned_class ? 'Change class' : 'Assign class'}
                        </Button>
                      )}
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

function AssignmentEditor({
  teacher,
  classes,
  selectedClassId,
  loading,
  saving,
  error,
  onChange,
  onSave,
  onCancel,
  onRetry,
}: {
  teacher: SchoolTeacher
  classes: SchoolClass[]
  selectedClassId: string
  loading: boolean
  saving: boolean
  error: string
  onChange: (classId: string) => void
  onSave: () => void
  onCancel: () => void
  onRetry: () => void
}) {
  const hasUnassignedClasses = classes.length > 0
  return (
    <div className="mt-4 grid min-w-0 gap-3 text-left">
      <label className="grid gap-2 text-sm font-medium text-charcoal">
        Assign to a class
        <select
          className="h-11 min-w-0 rounded-xl border border-softgray bg-white px-3 text-base focus-visible:outline-2 focus-visible:outline-charcoal"
          value={selectedClassId}
          disabled={loading || saving || Boolean(error)}
          onChange={(event) => onChange(event.target.value)}
        >
          <option value="">{loading ? 'Loading classes…' : 'Do not assign yet'}</option>
          {teacher.assigned_class_id && (
            <option value={teacher.assigned_class_id}>{teacher.assigned_class}</option>
          )}
          {classes
            .filter((schoolClass) => schoolClass.id !== teacher.assigned_class_id)
            .map((schoolClass) => (
              <option key={schoolClass.id} value={schoolClass.id}>
                Grade {schoolClass.grade}{schoolClass.section ? ` - Section ${schoolClass.section}` : ''}
              </option>
            ))}
        </select>
      </label>
      {error ? (
        <p className="text-sm leading-6 text-darkgray" role="alert">
          {error}{' '}
          <button
            className="min-h-11 font-medium text-charcoal underline underline-offset-2"
            type="button"
            onClick={onRetry}
          >
            Try again
          </button>
        </p>
      ) : !loading && !hasUnassignedClasses ? (
        <p className="text-sm leading-6 text-darkgray">
          No unassigned classes.{' '}
          <Link className="font-medium text-charcoal underline underline-offset-2" to="/admin/classes">
            Create a class first
          </Link>
          .
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={saving || loading || Boolean(error)} onClick={onSave}>
          {saving ? 'Saving…' : 'Save assignment'}
        </Button>
        <Button size="sm" variant="secondary" disabled={saving} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </div>
  )
}
