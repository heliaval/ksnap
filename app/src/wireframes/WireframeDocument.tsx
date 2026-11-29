import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { FileXIcon, ListIcon, PlayIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import type { DeviceState } from '@/components/DeviceControl'
import { Button } from '@/components/ui/button'
import { scenarios, suggestion } from '@/fixtures'
import { renderCheck } from '@/lib/latex'
import type { Page } from '@/lib/types'
import DocumentScreen from '@/screens/DocumentScreen'
import { stubAccount } from '@/fixtures'

const HEIC = 'That file is a HEIC image. Choose a JPEG or PNG photo.'
const reject = (reason: string) => toast.error('File not added', { description: reason })
const states: DeviceState[] = ['unavailable', 'ready', 'downloading', 'on']

/** Wireframe harness: holds sample state and adds a small control bar. The live screen gets real data instead. */
export default function WireframeDocument({ scenario }: { scenario?: string }) {
  const [q] = useSearchParams()
  const key = scenario ?? q.get('state') ?? 'done'
  const sc = scenarios[key] ?? scenarios.done
  const dev = q.get('device')
  const [pages, setPages] = useState<Page[]>(sc.pages)
  const [arriveId, setArriveId] = useState<string>()
  const [device, setDevice] = useState<DeviceState>(states.includes(dev as DeviceState) ? (dev as DeviceState) : 'ready')
  const [fields, setFields] = useState(sc.doc.fields)
  const [fieldsUserSet, setFieldsUserSet] = useState(false)
  const [suggest, setSuggest] = useState(key === 'group')
  const [progress, setProgress] = useState(42)

  useEffect(() => { if (q.get('toast') === 'heic') reject(HEIC) }, [q])
  useEffect(() => {
    if (device !== 'downloading' || q.get('device') === 'downloading') return
    const t = setInterval(() => setProgress((p) => (p >= 100 ? (setDevice('on'), 100) : p + 8)), 400)
    return () => clearInterval(t)
  }, [device, q])

  const patchLine = (pageId: string, i: number, f: (t: Page['lines'][number]) => Page['lines'][number]) =>
    setPages((ps) => ps.map((p) => (p.id === pageId ? { ...p, lines: p.lines.map((l, j) => (j === i ? f(l) : l)) } : p)))

  function simulate() {
    const target = pages.find((p) => p.status !== 'done')
    if (!target || !sc.arrival) return
    setPages((ps) => ps.map((p) => (p.id === target.id ? { ...p, status: 'done', error: null, lines: sc.arrival!, model: 'cloud', readMs: 3800 } : p)))
    setArriveId(target.id)
  }

  return (
    <>
      <DocumentScreen
        doc={{ ...sc.doc, fields, fieldsUserSet }}
        account={stubAccount}
        pages={pages}
        photos={sc.photos}
        device={device}
        deviceProgress={progress}
        arriveId={arriveId}
        editingAt={sc.editing}
        defaultPreview={q.get('print') === '1'}
        suggestion={suggest ? { ...suggestion, onAccept: () => { setSuggest(false); toast('Added as page 2 of ' + suggestion.into) }, onKeep: () => setSuggest(false) } : undefined}
        onTurnOn={() => { setProgress(0); setDevice('downloading') }}
        onFields={(f) => { setFields(f); setFieldsUserSet(true) }}
        onReject={reject}
        onRetry={simulate}
        onEditLine={(pid, i, text) => patchLine(pid, i, (l) => ({ ...l, text, edited: true, render: renderCheck(text).ok ? 'ok' : 'failed' }))}
        // demo fix: closes the missing brace; the live app asks Gemini Nano or the cloud
        onFixLine={(pid, i) => patchLine(pid, i, (l) => ({ ...l, text: l.text.replace(/\$$/, '}$'), render: 'ok', fix: 'device' }))}
      />
      {q.get('embed') !== '1' && <div className="fixed right-3 bottom-3 z-10 flex items-center gap-1.5 rounded-[6px] border border-border bg-popover p-2 text-[0.8125rem] shadow-[0_2px_8px_color-mix(in_srgb,var(--foreground)_12%,transparent)] print:hidden">
        <Link to="/wireframes" aria-label="All wireframes" className="flex items-center gap-1 px-1.5 text-muted-foreground hover:text-foreground">
          <ListIcon className="size-4 md:hidden" />
          <span className="hidden md:inline">All wireframes</span>
        </Link>
        <Button size="sm" variant="outline" aria-label="Simulate arrival" onClick={simulate} disabled={!pages.some((p) => p.status !== 'done') || !sc.arrival}>
          <PlayIcon className="md:hidden" />
          <span className="hidden md:inline">Simulate arrival</span>
        </Button>
        <Button size="sm" variant="outline" aria-label="Pick a HEIC file" onClick={() => reject(HEIC)}>
          <FileXIcon className="md:hidden" />
          <span className="hidden md:inline">Pick a HEIC file</span>
        </Button>
      </div>}
    </>
  )
}
