import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/DashboardStates'
import { Input } from '../components/ui/Input'
import { useAuth } from '../contexts/useAuth'
import { getFriendlyAuthError } from '../services/auth'
import {
  listSchoolTeachers,
  listUnassignedClasses,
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
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)
  const [formOpen, setFormOpen] = useState(false)

  const loadData = useCallback(async () => {
    if (!schoolId) return
    try {
      const [nextTeachers, nextClasses] = await Promise.all([
        listSchoolTeachers(schoolId),
        listUnassignedClasses(schoolId),
      ])
      setTeachers(nextTeachers)
      setUnassignedClasses(nextClasses)
    } catch (loadError: unknown) {
      setError(getFriendlyAuthError(loadError))
    } finally {
      setLoading(false)
    }
  }, [schoolId])

  useEffect(() => {
    void loadData()
  }, [loadData, retry])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formElement = event.currentTarget
    if (!schoolId) return
    const values = new FormData(formElement)
    setSaving(true)
    setError('')
    try {
      await createSchoolTeacher({
        name: String(values.get('name') ?? '').trim(),
        email: String(values.get('email') ?? '').trim(),
        temporaryPassword: String(values.get('temporaryPassword') ?? ''),
        speciality: String(values.get('speciality') ?? ''),
        classId: String(values.get('classId') ?? '') || null,
      })
      formElement.reset()
      setFormOpen(false)
      setLoading(true)
      await loadData()
    } catch (createError: unknown) {
      setError(getFriendlyAuthError(createError))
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
          <Button onClick={() => setFormOpen((isOpen) => !isOpen)}>
            <Plus aria-hidden="true" className="h-4 w-4" />
            Add teacher
          </Button>
        }
      />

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
              >
                <option value="">Do not assign yet</option>
                {unassignedClasses.map((schoolClass) => (
                  <option key={schoolClass.id} value={schoolClass.id}>
                    Grade {schoolClass.grade}{schoolClass.section ? ` · ${schoolClass.section}` : ''}
                  </option>
                ))}
              </select>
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
          action={<Button onClick={() => setFormOpen(true)}>Add your first teacher</Button>}
        />
      ) : (
        <>
          <div className="grid gap-3 md:hidden">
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
              </Card>
            ))}
          </div>
          <div className="hidden overflow-hidden rounded-xl border border-softgray bg-white md:block">
            <table className="w-full border-collapse text-left">
              <thead className="bg-softgray/60 text-sm text-darkgray">
                <tr>
                  <th className="px-5 py-3 font-medium">Name</th>
                  <th className="px-5 py-3 font-medium">Email</th>
                  <th className="px-5 py-3 font-medium">Speciality</th>
                  <th className="px-5 py-3 font-medium">Assigned class</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((teacher) => (
                  <tr className="border-t border-softgray" key={teacher.id}>
                    <td className="px-5 py-4 font-medium text-charcoal">{teacher.name}</td>
                    <td className="px-5 py-4 text-base text-darkgray">{teacher.email}</td>
                    <td className="px-5 py-4 text-base text-darkgray">{teacher.speciality ?? 'Not specified'}</td>
                    <td className="px-5 py-4 text-base text-darkgray">{teacher.assigned_class ?? 'Not assigned'}</td>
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
