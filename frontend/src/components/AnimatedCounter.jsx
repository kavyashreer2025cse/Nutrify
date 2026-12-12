import { useEffect, useRef, useState } from 'react'

export default function AnimatedCounter({ value = 0, suffix = '', prefix = '', duration = 900, decimals = 0 }) {
  const numericTarget = Number(value) || 0
  const [displayValue, setDisplayValue] = useState(0)
  const elRef = useRef(null)
  const hasAnimated = useRef(false)

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (prefersReduced) {
      setDisplayValue(numericTarget)
      return
    }

    const node = elRef.current
    if (!node) return

    let rafId = null
    const startAnimation = () => {
      const startTime = performance.now()
      const startVal = hasAnimated.current ? displayValue : 0
      hasAnimated.current = true

      const step = (now) => {
        const elapsed = Math.max(0, now - startTime)
        const progress = Math.min(1, elapsed / duration)
        const eased = 1 - Math.pow(1 - progress, 3)
        const current = Math.max(0, startVal + (numericTarget - startVal) * eased)
        setDisplayValue(current)
        if (progress < 1) {
          rafId = requestAnimationFrame(step)
        } else {
          setDisplayValue(numericTarget)
        }
      }

      rafId = requestAnimationFrame(step)
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          startAnimation()
          observer.disconnect()
        }
      },
      { threshold: 0.2 }
    )

    observer.observe(node)
    return () => {
      observer.disconnect()
      if (rafId) cancelAnimationFrame(rafId)
    }
  }, [numericTarget, duration])

  const formatted =
    decimals > 0 ? Number(displayValue).toFixed(decimals) : Math.round(displayValue).toLocaleString()

  return (
    <span ref={elRef}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  )
}
