import { AlertCircle, Inbox } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from './Button'
import { Card } from './Card'

export function PageHeader({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-page-title text-charcoal">{title}</h1>
        {description && (
          <p className="mt-1 max-w-[60ch] text-base leading-[1.6] text-darkgray">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  )
}

export function LoadingState({ label = 'Loading school information' }: { label?: string }) {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label={label}>
      <Card className="h-28 animate-pulse bg-softgray/60" />
      <Card className="h-48 animate-pulse bg-softgray/60" />
    </div>
  )
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string
  onRetry?: () => void
}) {
  return (
    <Card className="flex flex-col items-start gap-3 p-5 md:p-6" role="alert">
      <AlertCircle aria-hidden="true" className="h-5 w-5 text-charcoal" />
      <p className="text-base leading-[1.6] text-charcoal">{message}</p>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Try again
        </Button>
      )}
    </Card>
  )
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <Card className="flex flex-col items-start gap-3 p-5 md:p-6">
      <Inbox aria-hidden="true" className="h-5 w-5 text-darkgray" />
      <h2 className="text-card-title-lg text-charcoal">{title}</h2>
      <p className="max-w-[60ch] text-base leading-[1.6] text-darkgray">
        {description}
      </p>
      {action}
    </Card>
  )
}
