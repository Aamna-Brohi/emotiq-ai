import type { HTMLAttributes } from 'react'

type CardProps = HTMLAttributes<HTMLDivElement>

export function Card({ className = '', ...props }: CardProps) {
  return (
    <div
      className={`rounded-xl border border-softgray bg-white shadow-[0_8px_24px_rgba(45,45,45,0.04)] ${className}`}
      {...props}
    />
  )
}
