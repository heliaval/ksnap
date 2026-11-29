import { useRef, useState } from 'react'
import { ArrowUpIcon, XIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { statusParts, type ModelStatus } from '@/ai/status'

export default function PromptBar({ value, busy = false, status, onSearch, onClear }: {
  value: string
  busy?: boolean
  status?: ModelStatus | null
  onSearch: (q: string) => void
  onClear: () => void
}) {
  const [text, setText] = useState(value)
  const form = useRef<HTMLFormElement>(null)
  const trimmed = text.trim()
  const canSend = trimmed !== '' && !busy
  return (
    <form
      ref={form}
      role="search"
      className="rounded-2xl border border-border bg-card px-4 pt-4 pb-3 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50"
      onSubmit={(e) => { e.preventDefault(); if (canSend) onSearch(trimmed) }}
    >
      <textarea
        aria-label="Find a document"
        placeholder={'Ask your documents, like "receipts from last week over $30"'}
        rows={1}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); form.current?.requestSubmit() }
        }}
        className="field-sizing-content block max-h-[4lh] w-full resize-none overflow-y-auto bg-transparent p-0 text-base leading-normal outline-none placeholder:text-muted-foreground"
      />
      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="min-h-5 min-w-0 text-xs leading-5 text-muted-foreground">{status && statusParts(status).join(' · ')}</span>
        <div className="flex items-center gap-1">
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
