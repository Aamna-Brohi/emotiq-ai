import { useCallback, useEffect, useState } from 'react'
import { Check, Circle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '../components/ui/Card'
import { Container } from '../components/ui/Container'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui/DashboardStates'
import { useAuth } from '../contexts/useAuth'
import { getFriendlyAuthError } from '../services/auth'
import { getAdminOverview, type AdminOverview } from '../services/admin'

export function AdminPage() {
  const { profile } = useAuth()
  const schoolId = profile?.school_id
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [retry, setRetry] = useState(0)

  const loadOverview = useCallback(async () => {
    if (!schoolId) return
    try {
      setOverview(await getAdminOverview(schoolId))
    } catch (loadError: unknown) {
      setError(getFriendlyAuthError(loadError))
    } finally {
      setLoading(false)
    }
  }, [schoolId])

  useEffect(() => {
    void loadOverview()
  }, [loadOverview, retry])

  if (loading) {
    return (
      <Container className="px-0">
        <PageHeader title="Overview" description="A snapshot of curriculum activity at your school." />
        <LoadingState label="Loading school overview" />
      </Container>
    )
  }

  if (error) {
    return (
      <Container className="px-0">
        <PageHeader title="Overview" />
        <ErrorState
          message={error}
          onRetry={() => {
            setLoading(true)
            setError('')
            setRetry((value) => value + 1)
          }}
        />
      </Container>
    )
  }

  if (!overview) {
    return (
      <Container className="px-0">
        <PageHeader title="Overview" />
        <EmptyState
          title="School overview unavailable"
          description="We could not find a school connected to this administrator account."
        />
      </Container>
    )
  }

  const stats = [
    { label: 'Classes', count: overview.classCount },
    { label: 'Teachers', count: overview.teacherCount },
    { label: 'Approved lessons', count: overview.approvedLessonCount },
    { label: 'Completed lessons', count: overview.completedLessonCount },
  ]

  const checklist = [
    {
      label: 'Complete your school profile',
      complete: overview.schoolProfileComplete,
      to: '/admin/school-profile',
    },
    {
      label: 'Add your first class',
      complete: overview.classCount > 0,
      to: '/admin/classes',
    },
    {
      label: 'Add your first teacher',
      complete: overview.teacherCount > 0,
      to: '/admin/teachers',
    },
  ]

  return (
    <Container className="px-0">
      <PageHeader
        title="Overview"
        description="A snapshot of curriculum activity at your school."
      />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, count }) => (
          <Card className="p-5 md:p-6" key={label}>
            <p className="text-sm font-medium text-darkgray">{label}</p>
            <p className="mt-2 text-2xl font-semibold text-charcoal">{count}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-6 p-5 md:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-card-title-lg text-charcoal">Curriculum coverage</h2>
            <p className="mt-1 text-sm leading-6 text-darkgray">
              {overview.coverageSummary.completedTopics} of {overview.coverageSummary.totalTopics} topics completed across your classes
            </p>
          </div>
          <p className="text-sm font-medium text-charcoal">
            {overview.coverageSummary.percentage}%
          </p>
        </div>
        <div
          className="mt-4 h-3 overflow-hidden rounded-full bg-softgray"
          role="progressbar"
          aria-label="School curriculum coverage"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={overview.coverageSummary.percentage}
        >
          <div
            className="h-full rounded-full bg-charcoal transition-[width]"
            style={{ width: `${overview.coverageSummary.percentage}%` }}
          />
        </div>
        {overview.coverageSummary.totalTopics === 0 && (
          <p className="mt-2 text-sm leading-6 text-darkgray">
            Add a class to begin tracking curriculum coverage.
          </p>
        )}
      </Card>
      <Card className="mt-6 p-5 md:p-6">
        <h2 className="text-card-title-lg text-charcoal">Getting started</h2>
        <p className="mt-1 text-sm leading-6 text-darkgray">
          Set up the basics before planning lessons for your school.
        </p>
        <ul className="mt-4 grid gap-2">
          {checklist.map(({ label, complete, to }) => (
            <li key={label}>
              <Link
                to={to}
                className="flex min-h-11 items-center gap-3 rounded-lg px-2 text-base text-charcoal hover:bg-ivory focus-visible:outline-2 focus-visible:outline-charcoal"
              >
                {complete ? (
                  <Check aria-hidden="true" className="h-5 w-5 shrink-0" />
                ) : (
                  <Circle aria-hidden="true" className="h-5 w-5 shrink-0 text-darkgray" />
                )}
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </Card>
    </Container>
  )
}
