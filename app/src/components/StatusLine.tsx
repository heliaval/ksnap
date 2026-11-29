import { useEffect, useState } from 'react'
import { statusSentence, statusTexts, type ModelStatus } from '@/ai/status'

const still = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

/** One quiet line that cycles through the status texts; screen readers get one static sentence. */
export default function StatusLine({ status }: { status: ModelStatus }) {
  const texts = statusTexts(status)
  const [i, setI] = useState(0)
  const n = texts.length
  useEffect(() => {
    if (n < 2 || still()) return
    const t = setInterval(() => setI((x) => (x + 1) % n), 3500)
    return () => clearInterval(t)
  }, [n])
  const connected = status.where === 'device' && status.online
  return (
    <span className="flex min-h-5 min-w-0 items-center gap-2 text-xs leading-5 text-muted-foreground">
      <span data-dot aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${connected ? 'bg-primary' : 'bg-muted-foreground'}`} />
      <span className="sr-only">{statusSentence(status)}</span>
      <span data-rotor aria-hidden="true" className="grid min-w-0">
        {texts.map((t, k) => (
          <span key={t} data-active={k === i % n} className={`col-start-1 row-start-1 truncate transition-opacity motion-reduce:transition-none ${k === i % n ? 'opacity-100 delay-200 duration-300' : 'opacity-0 duration-200'}`}>{t}</span>
        ))}
      </span>
    </span>
  )
}
