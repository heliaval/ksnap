import { useState } from 'react'
import { groups } from './Index'

const phone = new Set([
  '/wireframes/home',
  '/wireframes/home?dialog=open',
  '/wireframes/library',
  '/wireframes/library?search=results',
  '/wireframes/document?state=done',
  '/wireframes/document?state=sticky',
  '/wireframes/document?state=capture',
  '/wireframes/document?state=group',
])
const frames = groups.flatMap((g) => g.links)
const embed = (to: string) => `${to}${to.includes('?') ? '&' : '?'}embed=1`
type Mode = 'Laptop' | 'Phone' | 'Both'

function Row({ title, items, w, h, scale }: { title: string; items: typeof frames; w: number; h: number; scale: number }) {
  return (
    <section aria-label={title} className="mb-16">
      <h2 className="mb-6 text-[1.125rem] font-medium">{title}</h2>
      <div className="flex flex-wrap items-start gap-x-8 gap-y-10">
        {items.map((f) => (
          <figure key={f.to} className="shrink-0">
            <a href={f.to} target="_blank" rel="noreferrer" className="mb-2 block text-[0.8125rem] font-medium hover:underline">{f.label}</a>
            <div className="overflow-hidden rounded-[6px] border border-border bg-background" style={{ width: w * scale + 2, height: h * scale + 2 }}>
              <iframe title={`${title}: ${f.label}`} src={embed(f.to)} loading="lazy" tabIndex={-1} className="block origin-top-left border-0" style={{ width: w, height: h, transform: `scale(${scale})` }} />
            </div>
          </figure>
        ))}
      </div>
    </section>
  )
}

export default function Board() {
  const [mode, setMode] = useState<Mode>('Both')
  const laptop = mode !== 'Phone'
  const ph = mode !== 'Laptop'
  const phones = frames.filter((f) => phone.has(f.to))
  const count = (laptop ? frames.length : 0) + (ph ? phones.length : 0)
  return (
    <div className="min-h-screen bg-background px-8 pb-16">
      <header className="sticky top-0 z-10 -mx-8 mb-10 flex h-12 items-center gap-6 border-b border-border bg-background px-8">
        <h1 className="text-[1rem] font-semibold">kSnap wireframes</h1>
        <span className="text-[0.8125rem] text-muted-foreground">{count} frames</span>
        <div className="ml-auto flex gap-1" role="group" aria-label="Show">
          {(['Laptop', 'Phone', 'Both'] as Mode[]).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`rounded-[6px] border border-border px-3 py-1 text-[0.8125rem] outline-none focus-visible:ring-2 focus-visible:ring-ring ${mode === m ? 'bg-primary text-primary-foreground' : 'bg-card hover:bg-accent'}`}>{m}</button>
          ))}
        </div>
      </header>
      {laptop && <Row title="Laptop" items={frames} w={1440} h={900} scale={0.35} />}
      {ph && <Row title="Phone" items={phones} w={390} h={844} scale={0.5} />}
    </div>
  )
}
