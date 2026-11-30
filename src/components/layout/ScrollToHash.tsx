import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export function ScrollToHash() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) {
      window.scrollTo({ top: 0, behavior: 'auto' })
      return
    }

    window.requestAnimationFrame(() => {
      const target = document.getElementById(hash.slice(1))
      if (!target) return

      const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
        ? 'auto'
        : 'smooth'
      target.scrollIntoView({ behavior, block: 'start' })
    })
  }, [pathname, hash])

  return null
}
