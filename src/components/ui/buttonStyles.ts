type ButtonVariant = 'primary' | 'secondary' | 'ghost'
type ButtonSize = 'sm' | 'md' | 'lg'

export type ButtonStyleOptions = {
  variant?: ButtonVariant
  size?: ButtonSize
  className?: string
}

const variants: Record<ButtonVariant, string> = {
  primary: 'bg-charcoal text-white hover:bg-charcoal/90',
  secondary: 'border border-softgray bg-white text-charcoal hover:bg-ivory',
  ghost: 'bg-transparent text-charcoal hover:bg-softgray/60',
}

const sizes: Record<ButtonSize, string> = {
  sm: 'px-4 py-2 text-base',
  md: 'px-5 py-3 text-base',
  lg: 'px-6 py-3.5 text-base',
}

export function buttonStyles({
  variant = 'primary',
  size = 'md',
  className = '',
}: ButtonStyleOptions = {}) {
  return [
    'inline-flex h-11 min-h-11 items-center justify-center gap-2 rounded-xl font-body text-base font-semibold transition-colors',
    'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-charcoal',
    'disabled:pointer-events-none disabled:opacity-50',
    variants[variant],
    sizes[size],
    className,
  ]
    .filter(Boolean)
    .join(' ')
}
