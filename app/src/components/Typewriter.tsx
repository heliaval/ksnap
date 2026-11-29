import { Fragment, useEffect, useRef, useState } from 'react'
import BrandMark, { type Mark } from '@/components/BrandMark'

// {firebase} and {gemini} in the text are inline logos: no typing time, they show with the next character.
const parse = (src: string) => {
  const marks: { at: number; name: Mark }[] = []
  let text = ''
  for (const part of src.split(/\{(firebase|gemini)\}/)) {
    if (part === 'firebase' || part === 'gemini') marks.push({ at: text.length, name: part })
    else text += part
  }
  return { text, marks }
}

// A logo and the word after it never split across lines.
const show = ({ text, marks }: ReturnType<typeof parse>, upto = text.length) => {
  let from = 0
  const out = marks.filter((m) => m.at < upto).map((m, i) => {
    const chunk = text.slice(from, m.at)
    const end = Math.min(upto, text.includes(' ', m.at) ? text.indexOf(' ', m.at) : text.length)
    from = end
    return <Fragment key={i}>{chunk}<span className="whitespace-nowrap"><BrandMark name={m.name} />{text.slice(m.at, end)}</span></Fragment>
  })
  return <>{out}{text.slice(from, upto)}</>
}

// Full text with its logos, for the invisible sizing copies.
export const Marked = ({ text }: { text: string }) => show(parse(text))

// Types `text` once, then stops. The caller decides about reduced motion via `instant`.
export default function Typewriter({
  text: source,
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
  const parsed = parse(source)
  const { text } = parsed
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
        <span className="invisible col-start-1 row-start-1">{show(parsed)}</span>
        <span className="col-start-1 row-start-1">
          <span data-testid="typewriter-typed">{show(parsed, n)}</span>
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
