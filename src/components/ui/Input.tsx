import { useId, type InputHTMLAttributes } from 'react'

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string
  error?: string
}

export function Input({
  label,
  error,
  id,
  className = '',
  ...props
}: InputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const errorId = `${inputId}-error`

  return (
    <div className="grid gap-2">
      <label className="text-base font-medium text-charcoal" htmlFor={inputId}>
        {label}
      </label>
      <input
        id={inputId}
        className={`min-h-11 w-full rounded-xl border bg-white px-4 py-3 text-base text-charcoal outline-none transition placeholder:text-darkgray/60 focus:border-charcoal focus:ring-2 focus:ring-charcoal/10 ${
          error ? 'border-charcoal' : 'border-softgray'
        } ${className}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        {...props}
      />
      {error && (
        <p id={errorId} className="text-base text-darkgray">
          {error}
        </p>
      )}
    </div>
  )
}
