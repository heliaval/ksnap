import { useEffect, useRef, useState } from 'react'

// Types `text` once, then stops. The caller decides about reduced motion via `instant`.
export default function Typewriter({
  text,
  speed = 25,
  onDone,
  instant = false,
  id,
}: {
  text: string
  speed?: number
  onDone?: () => void
  instant?: boolean
  id?: string
}) {
  // Tagged with its text so a new text starts from zero without a reset effect.
  const [state, setState] = useState({ text, n: 0 })
  const onDoneRef = useRef(onDone)
  useEffect(() => {
    onDoneRef.current = onDone
  })

  useEffect(() => {
    if (instant || !text) {
      onDoneRef.current?.()
      return
    }
    let id: ReturnType<typeof setTimeout>
    const tick = (n: number) => {
      id = setTimeout(() => {
        setState({ text, n })
        if (n === text.length) onDoneRef.current?.()
        else tick(n + 1)
      }, speed)
    }
    tick(1)
    return () => clearTimeout(id)
  }, [text, speed, instant])

  const n = instant ? text.length : state.text === text ? state.n : 0
  return (
    <>
      <span id={id} className="sr-only">{text}</span>
      <span aria-hidden className="inline-grid">
        <span className="invisible col-start-1 row-start-1">{text}</span>
        <span className="col-start-1 row-start-1">
          <span data-testid="typewriter-typed">{text.slice(0, n)}</span>
          {n < text.length && (
            <span data-testid="typewriter-cursor" className="motion-safe:animate-pulse">
              |
            </span>
          )}
        </span>
      </span>
    </>
  )
}
