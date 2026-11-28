import type { ButtonHTMLAttributes } from 'react'
import { buttonStyles, type ButtonStyleOptions } from './buttonStyles'

type ButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'size'> &
  ButtonStyleOptions

export function Button({
  children,
  className,
  size,
  variant,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonStyles({ variant, size, className })}
      {...props}
    >
      {children}
    </button>
  )
}
