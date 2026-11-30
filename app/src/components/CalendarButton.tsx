import { CaretDownIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { calendarEvent, googleCalendarUrl, icsFile, type CalendarEvent } from '@/lib/calendar'
import type { Doc, Page } from '@/lib/types'
import { cn } from '@/lib/utils'

/** A simplified Google Calendar mark (brand colours by the user's request): white page, coloured edges, a blue 31. */
function GoogleCalendarMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path fill="#4285F4" d="M5 3h14a2 2 0 0 1 2 2v13h-3V6H6V3z" />
      <path fill="#FBBC04" d="M3 5a2 2 0 0 1 2-2h1v15H3z" />
      <path fill="#34A853" d="M6 18h12v3H6z" />
      <path fill="#188038" d="M3 18h3v3H5a2 2 0 0 1-2-2z" />
      <path fill="#EA4335" d="M18 18h3l-3 3z" />
      <rect x="6" y="6" width="12" height="12" fill="#fff" />
      <text x="12" y="15.6" textAnchor="middle" fontSize="8" fontWeight="700" fontFamily="system-ui, sans-serif" fill="#4285F4">31</text>
    </svg>
  )
}

const eventFor = (doc: Doc, pages?: Page[]): CalendarEvent | null => {
  const e = calendarEvent(doc, pages)
  return e && { ...e, details: [e.details, `Open in kSnap: ${location.origin}/docs/${doc.id}`].filter(Boolean).join('\n') }
}

export function calendarLink(doc: Doc, pages?: Page[]): string | null {
  const e = eventFor(doc, pages)
  return e && googleCalendarUrl(e)
}

/** Saves the event as <title>.ics. On iOS Safari the same download opens the add-to-calendar sheet. */
function downloadIcs(e: CalendarEvent) {
  const url = URL.createObjectURL(new Blob([icsFile(e)], { type: 'text/calendar;charset=utf-8' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${e.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'event'}.ics`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const ITEM = 'min-h-11 rounded-[6px]'
const GOOGLE = 'Google Calendar'
const ICS = 'Apple / Outlook (.ics)'

function IcsItem({ doc, pages }: { doc: Doc; pages?: Page[] }) {
  const e = eventFor(doc, pages)
  return e && <DropdownMenuItem className={ITEM} onClick={() => downloadIcs(e)}>{ICS}</DropdownMenuItem>
}

export function CalendarMenuItem({ doc, pages }: { doc: Doc; pages?: Page[] }) {
  const url = calendarLink(doc, pages)
  return url && <DropdownMenuItem className={ITEM} onClick={() => window.open(url, '_blank', 'noopener,noreferrer')}>{GOOGLE}</DropdownMenuItem>
}

/** Both choices, for a menu that already exists (the More menu). */
export function CalendarMenuItems({ doc, pages }: { doc: Doc; pages?: Page[] }) {
  return <><CalendarMenuItem doc={doc} pages={pages} /><IcsItem doc={doc} pages={pages} /></>
}

export default function CalendarButton({ doc, pages, variant, className }: { doc: Doc; pages?: Page[]; variant: 'button' | 'icon'; className?: string }) {
  const url = calendarLink(doc, pages)
  if (!url) return null
  if (variant === 'icon') {
    return (
      <Button variant="ghost" size="icon" nativeButton={false} className={cn('size-11 rounded-full border-border bg-card hover:bg-muted', className)} aria-label={`Add ${doc.title} to Google Calendar`} onClick={(e) => e.stopPropagation()}
        render={<a href={url} target="_blank" rel="noopener noreferrer" />}>
        <GoogleCalendarMark className="size-5" />
      </Button>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" className={cn('bg-card', className)} />}>
        <GoogleCalendarMark className="size-4" />
        Add to calendar
        <CaretDownIcon data-icon="inline-end" className="size-3.5 text-muted-foreground" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-48 rounded-[6px] border border-border bg-card shadow-none ring-0 motion-reduce:animate-none!">
        <DropdownMenuItem className={ITEM} render={<a href={url} target="_blank" rel="noopener noreferrer" />}>{GOOGLE}</DropdownMenuItem>
        <IcsItem doc={doc} pages={pages} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
