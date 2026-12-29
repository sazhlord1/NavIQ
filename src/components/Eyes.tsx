'use client'
import { useEffect } from 'react'

/** مردمک مسکات‌ها آرام دنبال نشانگر می‌رود؛ یک شنونده برای کل صفحه. */
export function Eyes() {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let f = 0
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(f)
      f = requestAnimationFrame(() => {
        const s = document.documentElement.style
        s.setProperty('--lx', ((e.clientX / innerWidth - .5) * 2).toFixed(2)); s.setProperty('--ly', ((e.clientY / innerHeight - .5) * 2).toFixed(2))
      })
    }
    addEventListener('pointermove', move, { passive: true })
    return () => { removeEventListener('pointermove', move); cancelAnimationFrame(f) }
  }, [])
  return null
}
