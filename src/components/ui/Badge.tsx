import type { HTMLAttributes } from 'react'

type BadgeProps = HTMLAttributes<HTMLSpanElement>

export function Badge({ className = '', ...props }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border border-softgray bg-ivory px-3 py-1 text-base font-semibold text-darkgray ${className}`}
      {...props}
    />
  )
}
