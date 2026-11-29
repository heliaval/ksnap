import { useRef, useState } from 'react'
import { ArrowUpIcon, PlusIcon, XIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import StatusLine from '@/components/StatusLine'
import { LIFTED } from '@/components/Walkthrough'
import { cn } from '@/lib/utils'
import type { ModelStatus } from '@/ai/status'

type Target = 'bar' | 'add' | 'status'
type Walk = Target | 'sample'

const PLACEHOLDER = 'Ask your documents, like "receipts from last week over $30"'

export default function PromptBar({ value, busy = false, status, onAddFiles, onSearch, onClear, walkTarget }: {
  value: string
  busy?: boolean
  status?: ModelStatus | null
  onAddFiles?: (files: File[]) => void
  onSearch: (q: string) => void
  onClear: () => void
  /** The part the walkthrough is explaining; the rest of the bar is dimmed. */
  walkTarget?: Walk
}) {
  const [text, setText] = useState(value)
  const [placeholder] = useState(() => (window.matchMedia?.('(max-width: 767px)')?.matches ? 'Ask your documents' : PLACEHOLDER))
  const form = useRef<HTMLFormElement>(null)
  const picker = useRef<HTMLInputElement>(null)
  const trimmed = text.trim()
  const canSend = trimmed !== '' && !busy
  const walk = (t: Target) => ({ 'data-walk': t, 'data-active': walkTarget ? String(walkTarget === t) : undefined })
  const lifted = (t: Target) => walkTarget === t && LIFTED
  // On phones the docked bar sits above the overlay as a whole, so the parts that are not explained dim themselves.
  const dim = (t: Target) => walkTarget && walkTarget !== 'bar' && walkTarget !== t && 'opacity-60 blur-[3px]'
  return (
    <form
      ref={form}
      role="search"
      {...walk('bar')}
      className={cn('rounded-[16px] bg-muted/40 px-4 pt-4 pb-3 transition-shadow focus-within:ring-3 focus-within:ring-ring/50', lifted('bar'))}
      onSubmit={(e) => { e.preventDefault(); if (canSend) onSearch(trimmed) }}
    >
      <textarea
        aria-label="Find a document"
        placeholder={placeholder}
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); form.current?.requestSubmit() }
        }}
        className={cn('field-sizing-content block max-h-[4lh] w-full resize-none overflow-y-auto bg-transparent p-0 text-base leading-normal outline-none placeholder:text-muted-foreground', walkTarget && walkTarget !== 'bar' && 'opacity-60 blur-[3px]')}
      />
      <div className="mt-3 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <input
            ref={picker}
            type="file"
            multiple
            accept="image/jpeg,image/png"
            className="sr-only"
            tabIndex={-1}
            onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) onAddFiles?.(f) }}
          />
          <Button type="button" variant="outline" size="icon" aria-label="Add a document" {...walk('add')} onClick={() => picker.current?.click()} className={cn('size-9 shrink-0 rounded-md pointer-coarse:size-11', lifted('add'), dim('add'))}>
            <PlusIcon weight="bold" />
          </Button>
          {status && (
            <div {...walk('status')} className={cn('-mx-1.5 min-w-0 rounded-md px-1.5 py-1', lifted('status'), dim('status'))}>
              <StatusLine status={status} />
            </div>
          )}
        </div>
        <div className={cn('flex items-center gap-1', walkTarget && walkTarget !== 'bar' && 'opacity-60 blur-[3px]')}>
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
