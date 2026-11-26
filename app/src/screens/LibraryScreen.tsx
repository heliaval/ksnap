import { PlusIcon } from '@phosphor-icons/react'
import AppHeader from '@/components/AppHeader'
import DocRow from '@/components/DocRow'
import { Button } from '@/components/ui/button'
import type { Doc } from '@/lib/types'

export default function LibraryScreen({ docs, onNew }: { docs: Doc[]; onNew?: () => void }) {
  const newButton = (
    <Button onClick={onNew}>
      <PlusIcon data-icon="inline-start" />
      New document
    </Button>
  )
  return (
    <div className="min-h-screen">
      <AppHeader>{docs.length > 0 && newButton}</AppHeader>
      <main className="mx-auto max-w-6xl px-4 md:px-6">
        <h1 className="pt-10 pb-4 text-[1.5rem] font-semibold tracking-tight">Documents</h1>
        {docs.length === 0 ? (
          <div className="max-w-md border-t border-border pt-8">
            <p className="text-[1.125rem] font-medium">No documents yet</p>
            <p className="mt-2 mb-6 leading-relaxed text-muted-foreground">
              Start a document, then photograph a page on your phone. The text shows up here as you go.
            </p>
            {newButton}
          </div>
        ) : (
          <div className="border-t border-border">
            {docs.map((d) => <DocRow key={d.id} doc={d} />)}
          </div>
        )}
      </main>
    </div>
  )
}
