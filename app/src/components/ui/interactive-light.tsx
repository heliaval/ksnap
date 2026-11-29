// ponytail: parked, decorative only; DESIGN.md has no shadow rule for effects, review before using on a screen
import { useEffect, useRef, useState } from 'react'

type Props = {
  shineColor?: string
  lampHeight?: string
  lampWidth?: string
  enableTilt?: boolean
  transitionDuration?: number
}

const off = () =>
  typeof window === 'undefined' ||
  !!window.matchMedia?.('(pointer: coarse)').matches ||
  !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Quiet cursor-following light. Renders nothing on touch or reduced motion. */
export default function InteractiveLight({
  shineColor = '#e9ffe1', // --accent in index.css
  lampHeight = '8vh',
  lampWidth = '8vh',
  enableTilt = false,
  transitionDuration = 500,
}: Props) {
  const [disabled] = useState(off)
  const wrap = useRef<HTMLDivElement>(null)
  const lamp = useRef<HTMLDivElement>(null)
  const ready = useRef(false)
  const last = useRef({ x: 0, y: 0 })

  useEffect(() => {
    if (disabled) return
    const place = (x: number, y: number, dx = 0, dy = 0) => {
      const w = wrap.current
      const l = lamp.current
      if (!w || !l) return
      const r = w.getBoundingClientRect()
      const tilt = enableTilt ? 24 : 0
      l.style.transform = `translate(${x - r.left - l.offsetWidth / 2 + dx * tilt}px, ${y - r.top - l.offsetHeight / 2 + dy * tilt}px)`
      // glow leans away from the direction of travel
      const g = `color-mix(in srgb, ${shineColor} 80%, white)`
      l.style.boxShadow = `${-dx * 8}px ${-dy * 8}px 24px 8px ${g}, ${-dx * 16}px ${-dy * 16}px 64px 24px ${shineColor}`
    }
    const move = (e: MouseEvent) => {
      if (!ready.current) return
      const dx = Math.sign(e.clientX - last.current.x)
      const dy = Math.sign(e.clientY - last.current.y) // top/bottom compares Y, not X
      last.current = { x: e.clientX, y: e.clientY }
      place(e.clientX, e.clientY, dx, dy)
    }
    const w = window.innerWidth
    const h = window.innerHeight
    place(w / 2, h / 2)
    const t = [
      setTimeout(() => place(w * 1.8, h * 1.5), 100),
      setTimeout(() => place(w * 0.5, h * 0.3), 1000),
      setTimeout(() => { ready.current = true }, 2000),
    ]
    document.addEventListener('mousemove', move)
    return () => {
      t.forEach(clearTimeout)
      document.removeEventListener('mousemove', move)
    }
  }, [disabled, enableTilt, shineColor])

  if (disabled) return null
  return (
    <div ref={wrap} aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-60">
      <div
        ref={lamp}
        className="absolute left-0 top-0 bg-white"
        style={{
          width: lampWidth,
          height: lampHeight,
          borderRadius: '50%',
          transition: `transform ${transitionDuration}ms ease-out`,
        }}
      />
    </div>
  )
}
