import { useRef, useState, type ReactNode } from 'react'
import { DotsThreeIcon } from '@phosphor-icons/react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

export default function DeleteDocumentAction({ title, onDelete, menu = false, items }: {
  title: string
  onDelete: () => Promise<void>
  menu?: boolean
  /** Extra menu items shown before Delete, with a separator. */
  items?: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const pending = useRef(false)
  const confirmAfterMenu = useRef(false)
  const more = useRef<HTMLButtonElement>(null)
  const cancel = useRef<HTMLButtonElement>(null)
  const name = title || 'Untitled'

  async function confirm() {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    try {
      await onDelete()
      setOpen(false)
    } catch {
      toast.error('Could not delete the document. Try again.')
    } finally {
      pending.current = false
      setBusy(false)
    }
  }

  return (
    <AlertDialog open={open} onOpenChange={(next) => { if (!pending.current) setOpen(next) }}>
      {menu ? (
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen} onOpenChangeComplete={(next) => {
          if (!next && confirmAfterMenu.current) {
            confirmAfterMenu.current = false
            setOpen(true)
          }
        }}>
          <DropdownMenuTrigger ref={more} aria-label={`More for ${name}`} render={<Button variant="ghost" size="icon" className="size-11 rounded-[6px] bg-card/95" />}>
            <DotsThreeIcon className="size-5" aria-hidden />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="rounded-[6px] border border-border bg-card shadow-none ring-0 motion-reduce:animate-none!">
            {items && <>{items}<DropdownMenuSeparator /></>}
            <DropdownMenuItem variant="destructive" closeOnClick={false} onClick={() => {
              confirmAfterMenu.current = true
              setMenuOpen(false)
            }} className="min-h-11 min-w-24 rounded-[6px]">Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <AlertDialogTrigger render={<Button variant="ghost" className="min-h-11 min-w-11 rounded-[6px]" />}>Delete</AlertDialogTrigger>
      )}
      <AlertDialogContent initialFocus={cancel} finalFocus={menu ? more : undefined} className="max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-auto rounded-[6px] border border-border bg-card p-5 text-foreground ring-0 motion-reduce:animate-none!">
        <AlertDialogHeader className="place-items-start text-left">
          <AlertDialogTitle className="font-page text-lg break-words [overflow-wrap:anywhere]">Delete the document {name}?</AlertDialogTitle>
          <AlertDialogDescription className="text-left text-pretty">This removes its pages and photos and can't be undone.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter className="m-0 flex-row justify-end rounded-none border-0 bg-transparent p-0">
          <AlertDialogCancel ref={cancel} disabled={busy} className="min-h-11 min-w-11 rounded-[6px]">Cancel</AlertDialogCancel>
          <AlertDialogAction variant="destructive" aria-disabled={busy} className="min-h-11 min-w-11 rounded-[6px] aria-disabled:opacity-50" onClick={() => void confirm()}>
            {busy ? 'Deleting…' : 'Delete'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
