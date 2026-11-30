import { useEffect, useId, useRef, useState } from 'react'
import { CaretDownIcon, EyeIcon, EyeSlashIcon, PrinterIcon, XIcon } from '@phosphor-icons/react'
import AddPage from '@/components/AddPage'
import DeleteDocumentAction from '@/components/DeleteDocumentAction'
import AppHeader from '@/components/AppHeader'
import CalendarButton from '@/components/CalendarButton'
import type { Account } from '@/components/AccountMenu'
import DeviceControl, { type DeviceState } from '@/components/DeviceControl'
import PageBlock from '@/components/PageBlock'
import ScanViewer from '@/components/ScanViewer'
import PrintView from '@/components/PrintView'
import GroupSuggestion from '@/components/GroupSuggestion'
import { FieldList, ParsedDocument } from '@/components/TypeView'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { cleanFields, DOC_TYPES, detectedType, effectiveType, FIELD_KEYS, maskDigits, TYPE_LABEL } from '@/lib/doctype'
import type { Doc, DocType, Page } from '@/lib/types'
import { cn } from '@/lib/utils'

export interface DocumentScreenProps {
  doc: Doc
  pages: Page[]
  pagesReady?: boolean
  pageTarget?: string
  photos: Record<string, string>
  loadPhoto?: (pageId: string) => Promise<string | null>
  device: DeviceState
  deviceProgress?: number
  arriveId?: string
  editingAt?: { page: number; line: number }
  defaultPreview?: boolean
  account?: Account
  suggestion?: { into: string; pageNumber: number; source?: 'device' | 'cloud'; onAccept?: () => void; onKeep?: () => void; pending?: boolean }
  onDelete?: () => Promise<void>
  onTurnOn?: () => void
  onTitle?: (title: string, subject: string) => void
  onShowAs?: (t: DocType | null) => void
  onFields?: (fields: Record<string, string>, keys: string[]) => void
  onAddFile?: (f: File, onAdded: (id: string) => void) => void
  onReject?: (reason: string) => void
  onRetry?: (pageId: string) => void
  onEditLine?: (pageId: string, line: number, text: string) => void
  onFixLine?: (pageId: string, line: number) => void
}

type DocumentTab = 'overview' | 'pages'

export default function DocumentScreen(p: DocumentScreenProps) {
  const [preview, setPreview] = useState(p.defaultPreview ?? false)
  const [details, setDetails] = useState(false)
  const [allLabels, setAllLabels] = useState(false)
  const detailsId = useId()
  const labelsId = useId()
  const { doc } = p
  const pages = [...p.pages].sort((a, b) => a.index - b.index)
  const type = effectiveType(doc, p.pages)
  const [firstTab, setFirstTab] = useState<DocumentTab>()
  const [chosenTab, setChosenTab] = useState<DocumentTab>()
  const [pageId, setPageId] = useState<string>()
  const [scanAt, setScanAt] = useState<string>()
  const [visitedPages, setVisitedPages] = useState(() => new Set<string>())
  const pagesTab = useRef<HTMLButtonElement>(null)
  const target = pages.find((page) => page.id === p.pageTarget) ?? (p.editingAt && pages[p.editingAt.page])
  const selected = pages.find((page) => page.id === pageId) ?? target ?? pages[0]
  const isReady = p.pagesReady !== false
  if (isReady && !firstTab) setFirstTab(pages.some((page) => page.status === 'done') ? 'overview' : 'pages')
  const tab = chosenTab ?? (target ? 'pages' : firstTab)
  if (tab === 'pages' && selected && !visitedPages.has(selected.id)) {
    setVisitedPages(new Set(visitedPages).add(selected.id))
  }
  const needsAttention = pages.filter((page) => page.status === 'error')
  const reading = pages.filter((page) => page.status === 'reading')
  const showPages = (id?: string) => {
    if (id) setPageId(id)
    setChosenTab('pages')
    pagesTab.current?.focus()
  }
  const add = (file: File) => p.onAddFile?.(file, showPages)
  const [revealed, setRevealed] = useState(false) // gift card Show, this view only, never saved
  const [seen, setSeen] = useState(`${doc.id}|${type}`)
  if (seen !== `${doc.id}|${type}`) { setSeen(`${doc.id}|${type}`); setRevealed(false) } // another document or type starts hidden
  const masked = type === 'gift_card' && !revealed
  const display = (text: string) => masked ? maskDigits(text) : text
  const hiddenLabels = (doc.labels ?? []).filter((l) => !doc.tags.some((t) => t.toLowerCase() === l.toLowerCase()))
  const labelList = [...doc.tags, ...hiddenLabels]
  const status = [
    doc.titleSource === 'device' ? 'Filed on device' : doc.titleSource === 'cloud' ? 'Filed in cloud' : null,
    selected?.status === 'done' ? `Page ${selected.index + 1} read in cloud` : null,
    selected?.status === 'done' && selected.readMs != null ? <span key="ms" className="font-mono tabular-nums">{(selected.readMs / 1000).toFixed(1)} s</span> : null,
  ].filter(Boolean)
  const [title, setTitle] = useState(doc.title)
  const [subject, setSubject] = useState(doc.subject)
  // Live updates from another device replace what is shown; a change typed here is saved on blur or Enter.
  // Typed text is never overwritten: live values sync only while the fields are untouched since the last save.
  const dirty = useRef(false)
  useEffect(() => { if (!dirty.current) setTitle(doc.title) }, [doc.title])
  useEffect(() => { if (!dirty.current) setSubject(doc.subject) }, [doc.subject])
  const save = () => { dirty.current = false; if (title !== doc.title || subject !== doc.subject) p.onTitle?.(title, subject) }
  const enter = (e: React.KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.nativeEvent.isComposing) { e.preventDefault(); e.currentTarget.blur() }
  }
  return (
    <div className="min-h-screen pb-28 md:pb-24 print:min-h-0 print:pb-0">
      <AppHeader back={{ to: '/docs', label: 'Library' }} account={p.account} wrap>
        <Button variant="ghost" onClick={() => setPreview((v) => !v)} aria-pressed={preview} className="hidden md:inline-flex">
          {preview ? <XIcon data-icon="inline-start" /> : <EyeIcon data-icon="inline-start" />}
          {preview ? 'Close preview' : 'Preview print'}
        </Button>
        <Button onClick={() => window.print()} className="hidden md:inline-flex">
          <PrinterIcon data-icon="inline-start" />
          Export
        </Button>
        {p.onDelete && <DeleteDocumentAction title={display(doc.title)} onDelete={p.onDelete} />}
      </AppHeader>

      <PrintView type={type} doc={doc} pages={pages} photos={p.photos} className={cn('mx-auto', preview ? 'my-8 max-w-[44rem] border border-border bg-card px-6 py-10 md:px-16 md:py-14 print:m-0 print:max-w-none print:border-0 print:bg-transparent print:p-0 print:shadow-none' : 'hidden print:block')} />

      <main hidden={preview} data-print="hide" className="mx-auto max-w-4xl px-4 pt-8 md:px-6 md:pt-12 print:hidden">
        <h1 className="mb-3">
          <Textarea rows={1} value={display(title)} readOnly={display(title) !== title} onChange={(e) => { dirty.current = true; setTitle(e.target.value) }} onBlur={save} onKeyDown={enter} aria-label="Title" className="min-h-11 resize-none border-transparent bg-transparent px-0 py-1 font-page text-2xl leading-tight font-bold tracking-tight hover:border-input md:text-3xl" />
        </h1>
        <div>
          {isReady && tab && (
            <Tabs value={tab} onValueChange={(v) => setChosenTab(v as DocumentTab)} className="gap-0">
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-border">
                <TabsList variant="line" activateOnFocus aria-label="Document views" className="group-data-horizontal/tabs:h-auto px-0">
                  <TabsTrigger value="overview" className="min-h-11 rounded-md px-3">Overview</TabsTrigger>
                  <TabsTrigger ref={pagesTab} value="pages" className="min-h-11 rounded-md px-3">Pages</TabsTrigger>
                </TabsList>
                <div className="flex flex-wrap items-center gap-1">
                  <CalendarButton doc={doc} pages={pages} variant="button" />
                  {type === 'gift_card' && <Button variant="ghost" size="sm" className="min-h-11" aria-label={`${revealed ? 'Hide' : 'Show'} gift card details`} onClick={() => setRevealed(!revealed)}>
                    {revealed ? <EyeSlashIcon data-icon="inline-start" /> : <EyeIcon data-icon="inline-start" />}
                    {revealed ? 'Hide' : 'Show'}
                  </Button>}
                  <Button variant="ghost" size="sm" className="min-h-11 text-muted-foreground" aria-expanded={details} aria-controls={detailsId} onClick={() => setDetails(!details)}>
                    Details <CaretDownIcon data-icon="inline-end" className={cn(details && 'rotate-180')} />
                  </Button>
                </div>
              </div>

              <div id={detailsId} hidden={!details} className="space-y-4 border-b border-border py-4">
                <div className="flex flex-wrap items-end gap-x-4 gap-y-2">
                  <label className="block w-64 max-w-full text-sm text-muted-foreground">
                    Filing subject
                    <Input value={display(subject)} readOnly={display(subject) !== subject} onChange={(e) => { dirty.current = true; setSubject(e.target.value) }} onBlur={save} onKeyDown={enter} className="mt-1 min-h-11 bg-card" />
                  </label>
                  <DropdownMenu>
                    <DropdownMenuTrigger render={<Button variant="ghost" size="sm" className="min-h-11 text-muted-foreground" />}>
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
                {FIELD_KEYS[type].length > 0 && <FieldList key={type} keys={FIELD_KEYS[type]} fields={doc.fields} masked={masked} placeholder="" clean={(f) => cleanFields(type, f)} onSave={(f) => p.onFields?.(f, FIELD_KEYS[type])} className="grid max-w-xl gap-3 sm:grid-cols-2 [&_input]:border-input" />}
                {labelList.length > 0 && (
                  <div className="space-y-2">
                    <Button variant="ghost" size="sm" className="min-h-11 text-muted-foreground" aria-expanded={allLabels} aria-controls={labelsId} onClick={() => setAllLabels(!allLabels)}>
                      {allLabels ? 'Hide labels' : `Show all labels (${labelList.length})`}
                    </Button>
                    <p id={labelsId} role="group" aria-label="All labels" hidden={!allLabels} className="rounded-[6px] border border-border bg-card px-3 py-2 text-[0.8125rem] break-words text-muted-foreground">{labelList.map(display).join(', ')}</p>
                  </div>
                )}
                {status.length > 0 && <p className="text-[0.8125rem] text-muted-foreground">{status.flatMap((part, i) => i ? [' · ', part] : [part])}</p>}
                {p.device !== 'on' && <DeviceControl state={p.device} progress={p.deviceProgress} onTurnOn={p.onTurnOn} />}
              </div>

              <TabsContent value="overview" className="min-w-0 py-6 focus-visible:outline-2 focus-visible:outline-ring md:py-8">
                {p.suggestion && <GroupSuggestion {...p.suggestion} className="mb-5" />}
                {needsAttention.length > 0 && (
                  <Button variant="ghost" className="mb-4 min-h-11 text-destructive" onClick={() => showPages(needsAttention[0].id)}>
                    {needsAttention.length} {needsAttention.length === 1 ? 'page' : 'pages'} could not be read
                  </Button>
                )}
                {reading.length > 0 && (
                  <Button variant="ghost" className="mb-4 min-h-11" onClick={() => showPages(reading[0].id)}>
                    {reading.length} {reading.length === 1 ? 'page' : 'pages'} still reading
                  </Button>
                )}
                <ParsedDocument type={type} doc={doc} pages={pages} masked={masked} />
                {p.pageTarget && !target && <Button variant="ghost" className="mt-4 min-h-11" onClick={() => showPages()}>View pages</Button>}
              </TabsContent>

              <TabsContent value="pages" keepMounted className="min-w-0 py-6 focus-visible:outline-2 focus-visible:outline-ring md:py-8">
                {tab === 'pages' && p.suggestion && <GroupSuggestion {...p.suggestion} className="mb-5" />}
                {pages.length > 1 && (
                  <label className="mb-4 flex w-fit max-w-full items-center gap-3">
                    <span className="sr-only">Select page</span>
                    <select value={selected?.id} onChange={(e) => setPageId(e.target.value)} className="min-h-11 max-w-full rounded-md border border-border bg-card px-3 text-base focus-visible:outline-2 focus-visible:outline-ring">
                      {pages.map((page) => <option key={page.id} value={page.id}>Page {page.index + 1}{page.status === 'reading' ? ' · Reading' : page.status === 'error' ? ' · Could not read' : ''}</option>)}
                    </select>
                  </label>
                )}
                {!selected && <p className="text-muted-foreground">Add a page to start reading.</p>}
                {pages.map((page, i) => visitedPages.has(page.id) && (
                  <div key={page.id} hidden={selected?.id !== page.id}>
                    <PageBlock page={page} active={tab === 'pages' && selected?.id === page.id}
                      arrive={p.arriveId === page.id} masked={masked}
                      editing={tab === 'pages' && selected?.id === page.id && p.editingAt?.page === i ? p.editingAt.line : undefined}
                      onRetry={() => p.onRetry?.(page.id)} onEditLine={(line, text) => p.onEditLine?.(page.id, line, text)} onFixLine={(line) => p.onFixLine?.(page.id, line)} />
                  </div>
                ))}
                {selected && <Button variant="outline" className="mt-4 min-h-11" onClick={() => setScanAt(selected.id)}>Show scan</Button>}
              </TabsContent>
            </Tabs>
          )}
        </div>

        <ScanViewer open={!!scanAt} onOpenChange={(o) => !o && setScanAt(undefined)} title={display(doc.title)} pages={pages} startId={scanAt} key={scanAt}
          photo={(id) => p.photos[id] ? Promise.resolve(p.photos[id]) : p.loadPhoto?.(id) ?? Promise.resolve(null)} masked={masked} />

        <div className="hidden border-t border-border pt-6 md:block">
          <AddPage mode="file" onFile={add} onReject={p.onReject} />
        </div>
      </main>
      <div data-print="hide" className="fixed inset-x-0 bottom-0 flex items-stretch justify-center gap-2 border-t border-border bg-card px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden print:hidden">
        {!preview && <AddPage mode="camera" variant="default" onFile={add} onReject={p.onReject} className="h-auto min-h-12 min-w-0 flex-1 whitespace-normal" />}
        <Button variant="ghost" aria-label={preview ? 'Close preview' : 'Preview print'} aria-pressed={preview} onClick={() => setPreview(!preview)} className="h-auto min-h-12 min-w-[44px] px-2">
          {preview ? <XIcon /> : <EyeIcon />}
        </Button>
        <Button variant="outline" onClick={() => window.print()} className="h-auto min-h-12 min-w-0 flex-1 whitespace-normal">
          <PrinterIcon data-icon="inline-start" />
          Export
        </Button>
      </div>
    </div>
  )
}
