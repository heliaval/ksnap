import { useState } from 'react'
import { MagnifyingGlassIcon, XIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function SearchBar({ value, onSearch, onClear }: { value: string; onSearch: (q: string) => void; onClear: () => void }) {
  const [text, setText] = useState(value)
  return (
    <form role="search" className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) onSearch(text.trim()) }}>
      <div className="relative min-w-0 flex-1">
        <MagnifyingGlassIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          aria-label="Find a document"
          placeholder="receipts from last week over $30"
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="h-10 rounded-[6px] border-input pl-8 text-[0.9375rem] md:text-[0.9375rem]"
        />
      </div>
      {value ? (
        <Button type="button" variant="ghost" className="h-10" onClick={() => { setText(''); onClear() }}>
          <XIcon data-icon="inline-start" />
          Clear
        </Button>
      ) : (
        <Button type="submit" className="h-10">Search</Button>
      )}
    </form>
  )
}
