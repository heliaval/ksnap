import { useEffect, useRef, useState } from 'react'
import { ArrowUpIcon, PlusIcon, XIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import StatusLine from '@/components/StatusLine'
import { LIFTED } from '@/components/Walkthrough'
import { cn } from '@/lib/utils'
import type { ModelStatus } from '@/ai/status'

type Target = 'bar' | 'add' | 'status'
type Walk = Target | 'sample'

const LEAD = 'Ask your documents, like'
const EXAMPLES = [
  'receipts from last week over $30',
  'my chemistry notes',
  'anything about derivatives',
  'tickets for this weekend',
  'homework due Friday',
  'the gift card from my cousin',
]
const media = (q: string) => window.matchMedia?.(q)?.matches ?? false

// Types an example, holds it, deletes it, moves to the next. Idle (no timers) when `on` is false.
function useExamples(on: boolean) {
  const [s, setS] = useState({ i: 0, n: 0, del: false })
  useEffect(() => {
    if (!on) return
    const len = EXAMPLES[s.i].length
    const ms = s.del ? 25 : s.n === len ? 1800 : 50
    const t = setTimeout(() => setS((p) => (!p.del
      ? (p.n < len ? { ...p, n: p.n + 1 } : { ...p, del: true })
      : (p.n > 0 ? { ...p, n: p.n - 1 } : { i: (p.i + 1) % EXAMPLES.length, n: 0, del: false }))), ms)
    return () => clearTimeout(t)
  }, [on, s])
  return EXAMPLES[s.i].slice(0, s.n)
}

export default function PromptBar({ value, busy = false, status, onAddFiles, onSearch, onClear, onRetry, walkTarget }: {
  value: string
  busy?: boolean
  status?: ModelStatus | null
  onAddFiles?: (files: File[]) => void
  onSearch: (q: string) => void
  onClear: () => void
  /** Shown as a Retry button while the on-device model is in trouble. */
  onRetry?: () => void
  /** The part the walkthrough is explaining. */
  walkTarget?: Walk
}) {
  const [text, setText] = useState(value)
  const [mode] = useState(() => (media('(max-width: 767px)') ? 'short' : media('(prefers-reduced-motion: reduce)') ? 'still' : 'type'))
  const typed = useExamples(mode === 'type' && text === '')
  const placeholder = mode === 'short' ? 'Ask your documents' : mode === 'still' ? `${LEAD} "${EXAMPLES[0]}"` : undefined
  const form = useRef<HTMLFormElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const trimmed = text.trim()
  const canSend = trimmed !== '' && !busy
  const walk = (t: Target) => ({ 'data-walk': t, 'data-active': walkTarget ? String(walkTarget === t) : undefined })
  const liftBar = walkTarget === 'bar' || walkTarget === 'add' || walkTarget === 'status'
  // The phone dock sits above the overlay, so dim parts locally on the sample and status steps.
  const dim = (walkTarget === 'sample' || walkTarget === 'status') && 'opacity-60 blur-[3px]'
  return (
    <form
      ref={form}
      role="search"
      {...walk('bar')}
      className={cn('rounded-[16px] bg-muted/40 px-4 pt-4 pb-3 transition-shadow focus-within:ring-3 focus-within:ring-ring/50', liftBar && LIFTED)}
      onSubmit={(e) => { e.preventDefault(); if (canSend) onSearch(trimmed) }}
    >
      <div className="relative">
      {mode === 'type' && text === '' && (
        <span data-hint aria-hidden="true" className={cn('pointer-events-none absolute inset-0 truncate text-base leading-normal text-muted-foreground', dim)}>{typed ? `${LEAD} "${typed}"` : LEAD}</span>
      )}
      <textarea
        aria-label="Find a document"
        placeholder={placeholder}
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); form.current?.requestSubmit() }
        }}
        className={cn('field-sizing-content block max-h-[4lh] w-full resize-none overflow-y-auto bg-transparent p-0 text-base leading-normal outline-none placeholder:text-muted-foreground', dim)}
      />
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <input
            ref={picker}
            type="file"
            data-add-picker
            multiple
            accept="image/jpeg,image/png"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) onAddFiles?.(f) }}
          />
          <Button type="button" variant="outline" aria-label="Add a document" {...walk('add')} onClick={() => picker.current?.click()} className={cn('h-9 shrink-0 rounded-md px-3 max-md:min-h-11 md:size-9 md:px-0 md:pointer-coarse:size-11', dim, walkTarget === 'add' && 'ring-2 ring-primary')}>
            <PlusIcon weight="bold" />
            <span className="md:hidden">Add</span>
          </Button>
          {status && (
            <div {...walk('status')} className={cn('-mx-1.5 flex min-w-0 items-center gap-1 rounded-md px-1.5 py-1', walkTarget === 'status' ? 'relative bg-background ring-1 ring-border' : dim)}>
              <StatusLine status={status} />
              {status.trouble && onRetry && (
                <Button type="button" variant="ghost" size="sm" aria-label="Retry the on-device model" onClick={onRetry} className="-my-1 shrink-0 text-xs text-muted-foreground pointer-coarse:min-h-11">Retry</Button>
              )}
            </div>
          )}
        </div>
        <div className={cn('flex items-center gap-1', dim)}>
          {value && (
            <Button type="button" variant="ghost" onClick={() => { setText(''); onClear() }}>
              <XIcon data-icon="inline-start" />
              Clear
            </Button>
          )}
          <Button type="submit" size="icon" aria-label="Search" aria-busy={busy} disabled={!canSend} className="size-9 pointer-coarse:size-11">
            <ArrowUpIcon weight="bold" className={busy ? 'animate-pulse' : undefined} />
          </Button>
        </div>
      </div>
    </form>
  )
}
