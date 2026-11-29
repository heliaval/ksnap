import { useEffect, useRef, useState } from 'react'
import { CaretDownIcon, EyeIcon, PrinterIcon, XIcon } from '@phosphor-icons/react'
import AddPage from '@/components/AddPage'
import AppHeader from '@/components/AppHeader'
import type { Account } from '@/components/AccountMenu'
import DeviceControl, { type DeviceState } from '@/components/DeviceControl'
import PageBlock, { Photo } from '@/components/PageBlock'
import PrintView from '@/components/PrintView'
import GroupSuggestion from '@/components/GroupSuggestion'
import TableView from '@/components/TableView'
import TagList from '@/components/TagList'
import TypeView from '@/components/TypeView'
import WhereLabel from '@/components/WhereLabel'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { cleanFields, DOC_TYPES, detectedType, effectiveType, TYPE_LABEL } from '@/lib/doctype'
import type { Doc, DocType, Page } from '@/lib/types'
import { useDocView } from '@/lib/docView'
import { coversPage, parseQuad } from '@/lib/quad'
import { useStraightened } from '@/lib/useStraightened'
import { cn } from '@/lib/utils'

export interface DocumentScreenProps {
  doc: Doc
  pages: Page[]
  photos: Record<string, string>
  device: DeviceState
  deviceProgress?: number
  arriveId?: string
  editingAt?: { page: number; line: number }
  defaultPreview?: boolean
  account?: Account
  suggestion?: { into: string; pageNumber: number; source?: 'device' | 'cloud'; onAccept?: () => void; onKeep?: () => void; pending?: boolean }
  onTurnOn?: () => void
  onTitle?: (title: string, subject: string) => void
  onShowAs?: (t: DocType | null) => void
  onFields?: (fields: Record<string, string>) => void
  onAddFile?: (f: File) => void
  onReject?: (reason: string) => void
  onRetry?: (pageId: string) => void
  onEditLine?: (pageId: string, line: number, text: string) => void
  onFixLine?: (pageId: string, line: number) => void
}

/** Thumbnail in the page strip: the straightened photo when the page photo shows it (same cache, no second warp). */
function Thumb({ page, src, masked }: { page: Page; src?: string; masked: boolean }) {
  const straight = useStraightened(page.id, src, ((q) => (q && coversPage(q) ? q : null))(parseQuad(page.quad)))
  return <Photo small blurred={masked} src={straight ?? src} alt={`Page ${page.index + 1} thumbnail`} className="h-[5.25rem] aspect-auto" />
}

export default function DocumentScreen(p: DocumentScreenProps) {
  const [preview, setPreview] = useState(p.defaultPreview ?? false)
  const { view, available, setView } = useDocView()
  const goTo = useRef<string | null | undefined>(undefined) // set by a Table view item: page id, or null for the top
  useEffect(() => {
    if (view !== 'concise' || goTo.current === undefined) return
    const id = goTo.current
    goTo.current = undefined
    if (id) document.getElementById(id)?.scrollIntoView?.()
    else window.scrollTo?.({ top: 0 })
  }, [view])
  const openInConcise = (id?: string) => { goTo.current = id ?? null; setView('concise', false) }
  const { doc } = p
  const type = effectiveType(doc, p.pages)
  const [revealed, setRevealed] = useState(false) // gift card Show, this view only, never saved
  const [seen, setSeen] = useState(`${doc.id}|${type}`)
  if (seen !== `${doc.id}|${type}`) { setSeen(`${doc.id}|${type}`); setRevealed(false) } // another document or type starts hidden
  const masked = type === 'gift_card' && !revealed
  const [title, setTitle] = useState(doc.title)
  const [subject, setSubject] = useState(doc.subject)
  // Live updates from another device replace what is shown; a change typed here is saved on blur or Enter.
  // Typed text is never overwritten: live values sync only while the fields are untouched since the last save.
  const dirty = useRef(false)
  useEffect(() => { if (!dirty.current) setTitle(doc.title) }, [doc.title])
  useEffect(() => { if (!dirty.current) setSubject(doc.subject) }, [doc.subject])
  const save = () => { dirty.current = false; if (title !== doc.title || subject !== doc.subject) p.onTitle?.(title, subject) }
  const enter = (e: React.KeyboardEvent<HTMLInputElement>) => { if (e.key === 'Enter') e.currentTarget.blur() }
  return (
    <div className="min-h-screen pb-28 md:pb-24 print:min-h-0 print:pb-0">
      <AppHeader back={{ to: '/docs', label: 'Library' }} account={p.account}>
        {available && (
          <div role="group" aria-label="Document view" className="hidden gap-2 md:flex">
            {(['table', 'concise'] as const).map((v) => (
              <Button key={v} variant="outline" aria-pressed={view === v} onClick={() => setView(v)} className={cn(view === v && 'bg-accent')}>
                {v === 'table' ? 'Table' : 'Concise'}
              </Button>
            ))}
          </div>
        )}
        <Button variant="ghost" onClick={() => setPreview((v) => !v)} aria-pressed={preview} className="hidden md:inline-flex">
          {preview ? <XIcon data-icon="inline-start" /> : <EyeIcon data-icon="inline-start" />}
          {preview ? 'Close preview' : 'Preview print'}
        </Button>
        <Button onClick={() => window.print()} className="hidden md:inline-flex">
          <PrinterIcon data-icon="inline-start" />
          Export
        </Button>
      </AppHeader>

      <PrintView type={type} doc={doc} pages={p.pages} photos={p.photos} className={cn('mx-auto', preview ? 'my-8 max-w-[44rem] border border-border bg-card px-6 py-10 md:px-16 md:py-14 print:m-0 print:max-w-none print:border-0 print:bg-transparent print:p-0 print:shadow-none' : 'hidden print:block')} />

      {view === 'table' && !preview && (
        <>
          <div data-print="hide" className="mx-auto max-w-6xl px-4 pt-6 md:px-6 print:hidden">
            {p.suggestion && <GroupSuggestion {...p.suggestion} className="mb-4" />}
            <DeviceControl state={p.device} progress={p.deviceProgress} onTurnOn={p.onTurnOn} />
          </div>
          <TableView doc={doc} pages={p.pages} photos={p.photos} type={type} masked={masked} onOpen={openInConcise} />
        </>
      )}

      {view !== 'table' && <main data-print="hide" className={cn('mx-auto max-w-6xl px-4 md:px-6', preview ? 'hidden' : 'print:hidden')}>
        <div className="pt-8 pb-6">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <Input value={title} onChange={(e) => { dirty.current = true; setTitle(e.target.value) }} onBlur={save} onKeyDown={enter} aria-label="Title" className="h-auto min-w-0 flex-1 basis-72 border-transparent bg-transparent px-1 py-0.5 font-page text-[1.375rem] font-bold tracking-tight hover:border-input md:text-[1.75rem]" />
            {doc.titleSource === 'device' && <WhereLabel where="device">Filed on device</WhereLabel>}
            {doc.titleSource === 'cloud' && <WhereLabel where="cloud">Filed in cloud</WhereLabel>}
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <Input value={subject} onChange={(e) => { dirty.current = true; setSubject(e.target.value) }} onBlur={save} onKeyDown={enter} aria-label="Document type" className="h-auto w-72 max-w-full border-transparent bg-transparent px-1 py-0.5 text-[0.9375rem] text-muted-foreground hover:border-input md:text-[0.9375rem]" />
            <DropdownMenu>
              <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="text-[0.8125rem] text-muted-foreground" />}>
                Show as: {TYPE_LABEL[type]}
                <CaretDownIcon data-icon="inline-end" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-auto min-w-48 rounded-[6px] border border-border bg-card shadow-none ring-0 motion-reduce:animate-none!">
                <DropdownMenuItem onClick={() => p.onShowAs?.(null)}>Automatic ({TYPE_LABEL[detectedType(p.pages, doc.subject)]})</DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuRadioGroup value={type} onValueChange={(v) => p.onShowAs?.(v as DocType)}>
                  {DOC_TYPES.map((t) => <DropdownMenuRadioItem key={t} value={t}>{TYPE_LABEL[t]}</DropdownMenuRadioItem>)}
                </DropdownMenuRadioGroup>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          {type !== 'sticky_note' && <TagList tags={doc.tags} className="mt-2 px-1" />}
        </div>

        <TypeView type={type} doc={doc} pages={p.pages} photos={p.photos} revealed={revealed} onReveal={setRevealed} onFields={(f) => p.onFields?.(cleanFields(type, f))} />

        {p.suggestion && <GroupSuggestion {...p.suggestion} className="mb-4" />}

        <DeviceControl state={p.device} progress={p.deviceProgress} onTurnOn={p.onTurnOn} />

        <nav aria-label="Pages" className="-mx-4 mt-6 flex gap-3 overflow-x-auto px-4 pb-1 md:hidden">
          {p.pages.map((pg) => (
            <a key={pg.id} href={`#${pg.id}`} className="w-16 shrink-0 text-[0.8125rem] text-muted-foreground">
              <Thumb page={pg} src={p.photos[pg.id]} masked={masked} />
              <span className="mt-1 block font-mono">{pg.index + 1}{pg.status === 'reading' ? ' Reading' : pg.status === 'error' ? ' Error' : ''}</span>
            </a>
          ))}
        </nav>

        <div className="mt-6 md:mt-8">
          {p.pages.map((pg, pi) => (
            <PageBlock
              key={pg.id}
              page={pg}
              photo={p.photos[pg.id]}
              arrive={p.arriveId === pg.id}
              masked={masked}
              editing={p.editingAt?.page === pi ? p.editingAt.line : undefined}
              onRetry={() => p.onRetry?.(pg.id)}
              onEditLine={(i, t) => p.onEditLine?.(pg.id, i, t)}
              onFixLine={(i) => p.onFixLine?.(pg.id, i)}
            />
          ))}
        </div>

        <div className="hidden border-t border-border pt-6 md:block">
          <AddPage mode="file" onFile={p.onAddFile} onReject={p.onReject} />
        </div>
      </main>}
      <div data-print="hide" className="fixed inset-x-0 bottom-0 flex gap-3 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden print:hidden">
        <AddPage mode="camera" variant="default" onFile={p.onAddFile} onReject={p.onReject} className="h-12 flex-1" />
        <Button variant="outline" onClick={() => window.print()} className="h-12 flex-1">
          <PrinterIcon data-icon="inline-start" />
          Export
        </Button>
      </div>
    </div>
  )
}
