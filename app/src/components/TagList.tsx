import { cn } from '@/lib/utils'

/** Up to `max` tags (default 5) as small muted chips (6 px radius, not pills). */
export default function TagList({ tags, max = 5, label = 'Tags', className }: { tags: string[]; max?: number; label?: string; className?: string }) {
  if (tags.length === 0) return null
  return (
    <ul aria-label={label} className={cn('flex flex-wrap gap-1.5', className)}>
      {tags.slice(0, max).map((t) => (
        <li key={t} className="rounded-[6px] bg-muted px-1.5 py-0.5 text-[0.8125rem] leading-4 text-muted-foreground">{t}</li>
      ))}
    </ul>
  )
}
