import { CalendarPlusIcon, CaretDownIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { calendarEvent, googleCalendarUrl, icsFile, type CalendarEvent } from '@/lib/calendar'
import type { Doc, Page } from '@/lib/types'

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
      <Button variant="ghost" size="icon" nativeButton={false} className={`size-11 ${className ?? ''}`} aria-label={`Add ${doc.title} to Google Calendar`} onClick={(e) => e.stopPropagation()}
        render={<a href={url} target="_blank" rel="noopener noreferrer" />}>
        <CalendarPlusIcon />
      </Button>
    )
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="outline" className={`min-h-11 ${className ?? ''}`} />}>
        <CalendarPlusIcon data-icon="inline-start" />
        Add to calendar
        <CaretDownIcon data-icon="inline-end" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-auto min-w-48 rounded-[6px] border border-border bg-card shadow-none ring-0 motion-reduce:animate-none!">
        <DropdownMenuItem className={ITEM} render={<a href={url} target="_blank" rel="noopener noreferrer" />}>{GOOGLE}</DropdownMenuItem>
        <IcsItem doc={doc} pages={pages} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
