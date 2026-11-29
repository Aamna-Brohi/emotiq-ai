import { BrainCircuit } from 'lucide-react'
import { Link } from 'react-router-dom'

type BrandProps = {
  light?: boolean
}

export function Brand({ light = false }: BrandProps) {
  return (
    <Link
      to="/"
      className={`inline-flex min-h-11 items-center gap-2.5 rounded-lg text-lg font-bold tracking-[0.12em] ${
        light ? 'text-white' : 'text-charcoal'
      }`}
      aria-label="EMOTIQ home"
    >
      <BrainCircuit aria-hidden="true" className="h-6 w-6" strokeWidth={1.8} />
      <span>EMOTIQ</span>
    </Link>
  )
}
