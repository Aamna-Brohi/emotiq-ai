import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Button } from '../components/ui/Button'
import { Card } from '../components/ui/Card'
import { ErrorState, LoadingState, PageHeader } from '../components/ui/DashboardStates'
import { Input } from '../components/ui/Input'
import { useAuth } from '../contexts/useAuth'
import { getFriendlyAuthError } from '../services/auth'
import {
  getSchoolProfile,
  updateSchoolProfile,
  type SchoolProfileInput,
} from '../services/admin'

const emptyProfile: SchoolProfileInput = {
  school_name: '',
  email: '',
  school_type: '',
  location: '',
  timings: '',
}

export function AdminSchoolProfilePage() {
  const { profile } = useAuth()
  const schoolId = profile?.school_id
  const [school, setSchool] = useState<SchoolProfileInput>(emptyProfile)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [retry, setRetry] = useState(0)

  const loadProfile = useCallback(async () => {
    if (!schoolId) return
    try {
      const data = await getSchoolProfile(schoolId)
      if (!data) {
        setError('We could not find a school profile for this account.')
        return
      }
      setSchool({
        school_name: data.school_name,
        email: data.email,
        school_type: data.school_type,
        location: data.location,
        timings: data.timings ?? '',
      })
    } catch (loadError: unknown) {
      setError(getFriendlyAuthError(loadError))
    } finally {
      setLoading(false)
    }
  }, [schoolId])

  useEffect(() => {
    void loadProfile()
  }, [loadProfile, retry])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!schoolId) return
    setSaving(true)
    setError('')
    setSaved(false)
    try {
      await updateSchoolProfile(schoolId, school)
      setSaved(true)
    } catch (saveError: unknown) {
      setError(getFriendlyAuthError(saveError))
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="School profile"
        description="Keep your school details current for administrators and teachers."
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
      {loading ? (
        <LoadingState label="Loading school profile" />
      ) : error && !school.school_name ? null : (
        <Card className="max-w-3xl p-5 md:p-6">
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={handleSubmit}>
            <Input
              label="School name"
              value={school.school_name}
              onChange={(event) => setSchool({ ...school, school_name: event.target.value })}
              required
            />
            <Input
              label="School email"
              type="email"
              value={school.email}
              onChange={(event) => setSchool({ ...school, email: event.target.value })}
              required
            />
            <Input
              label="School type"
              value={school.school_type}
              onChange={(event) => setSchool({ ...school, school_type: event.target.value })}
              required
            />
            <Input
              label="Location"
              value={school.location}
              onChange={(event) => setSchool({ ...school, location: event.target.value })}
              required
            />
            <Input
              className="sm:col-span-2"
              label="School timings (optional)"
              value={school.timings}
              onChange={(event) => setSchool({ ...school, timings: event.target.value })}
            />
            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
              <Button type="submit" disabled={saving}>
                {saving ? 'Saving changes…' : 'Save changes'}
              </Button>
              {saved && <p className="text-sm text-darkgray" role="status">School profile saved.</p>}
            </div>
          </form>
        </Card>
      )}
    </>
  )
}
