import { useEffect, useState } from 'react'
import katex from 'katex'
import { PencilSimpleIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { maskDigits } from '@/lib/doctype'
import { renderCheck, splitMath } from '@/lib/latex'
import { cn } from '@/lib/utils'
import type { Line } from '@/lib/types'
import WhereLabel from './WhereLabel'

const CELL = /\s\|\s/

function MathSpan({ value, display }: { value: string; display: boolean }) {
  const html = katex.renderToString(value, { throwOnError: false, displayMode: display })
  return <span className="text-[1.05em]" dangerouslySetInnerHTML={{ __html: html }} />
}

/** Text with rendered math, or aligned columns when a line is a table row (`a | b | c`). */
export function LineBody({ text }: { text: string }) {
  if (CELL.test(text)) {
    const cells = text.split(CELL)
    return (
      <span className="grid gap-x-4 overflow-x-auto" style={{ gridTemplateColumns: `minmax(0,1fr) repeat(${cells.length - 1}, 5.5rem)` }}>
        {cells.map((c, i) => (
          <span key={i} className={cn(i > 0 && 'text-right font-mono tabular-nums')}>{c}</span>
        ))}
      </span>
    )
  }
  return <>{splitMath(text).map((p, i) => (p.math ? <MathSpan key={i} value={p.value} display={p.display} /> : <span key={i}>{p.value}</span>))}</>
}

const strip = (s: string) => s.trim().replace(/[.)]$/, '').toLowerCase()
// The gutter label is hidden when the text already begins with it (stored text is never changed).
const repeatsLabel = (line: Line) => {
  const l = strip(line.label)
  return l !== '' && strip(line.text.trim().slice(0, line.label.trim().length)) === l
}

const fixLabel = (line: Line) =>
  line.fix && <WhereLabel where={line.fix}>{line.fix === 'device' ? 'Fixed on device' : 'Fixed in cloud'}</WhereLabel>

/** `masked` shows the line with its long numbers hidden and offers no way to edit it. */
export default function LineView({ line, defaultEditing = false, masked = false, onSave, onFix }: { line: Line; defaultEditing?: boolean; masked?: boolean; onSave?: (text: string) => void; onFix?: () => void }) {
  const [editingState, setEditing] = useState(defaultEditing)
  const editing = editingState && !masked
  const [draft, setDraft] = useState(line.text)
  // A line changed from another device shows its new text the next time editing starts.
  useEffect(() => { if (!editing) setDraft(line.text) }, [line.text, editing])
  const check = line.render === 'failed' && !masked ? renderCheck(line.text) : null
  const printed = line.kind === 'printed'

  return (
    <div className="group grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3 py-1.5 md:grid-cols-[3.5rem_minmax(0,1fr)_7rem]">
      <span className="pt-[0.2rem] text-right font-mono text-[0.8125rem] text-muted-foreground">{repeatsLabel(line) ? '' : line.label}</span>
      <div className="min-w-0">
        {editing ? (
          <div className="space-y-2">
            <Textarea
              autoFocus
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              aria-label={`Edit line ${line.label}`}
              className="min-h-16 rounded-[6px] bg-card font-mono text-[0.9375rem] leading-[1.6]"
            />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => { onSave?.(draft); setEditing(false) }}>Save line</Button>
              <Button size="sm" variant="ghost" onClick={() => { setDraft(line.text); setEditing(false) }}>Cancel</Button>
            </div>
          </div>
        ) : check && !check.ok ? (
          <div className="space-y-1.5 border-l-2 border-destructive pl-3">
            <code className="block break-words font-mono text-[0.9375rem] leading-[1.6]">{line.text}</code>
            <p className="text-[0.8125rem] text-destructive">This line will not render: {check.error}</p>
            <div className="flex flex-wrap gap-2">
              {!line.edited && <Button size="sm" variant="outline" onClick={onFix}>Fix LaTeX</Button>}
              <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>Edit line</Button>
            </div>
          </div>
        ) : (
          <div className="flex items-start gap-1">
            <p className={cn('min-w-0 max-w-full flex-1 overflow-x-auto', !masked && 'cursor-text', 'font-page text-[1rem] leading-[1.6]', printed ? 'font-normal text-muted-foreground' : 'font-medium text-foreground')} onClick={(e) => {
              // Drag-selecting text to copy it must not open the editor.
              const sel = window.getSelection()
              if (masked || (sel && !sel.isCollapsed && e.currentTarget.contains(sel.anchorNode))) return
              setEditing(true)
            }}>
              <span className="sr-only">{printed ? 'Printed: ' : 'Handwritten: '}</span>
              <LineBody text={masked ? maskDigits(line.text) : line.text} />
            </p>
            {!masked && <Button variant="ghost" size="icon-xs" aria-label={line.label ? `Edit line ${line.label}` : 'Edit line'} className="mt-1 pointer-coarse:-mt-2 pointer-coarse:-mb-2 opacity-0 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100 print:hidden" onClick={() => setEditing(true)}>
              <PencilSimpleIcon />
            </Button>}
          </div>
        )}
        {!editing && line.fix && <div className="mt-1 md:hidden">{fixLabel(line)}</div>}
      </div>
      <div className="hidden flex-col items-start gap-1 pt-[0.2rem] text-[0.8125rem] leading-4 md:flex">
        {fixLabel(line)}
        {line.edited && <span className="text-muted-foreground">Edited</span>}
      </div>
    </div>
  )
}
