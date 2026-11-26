import { cn } from '@/lib/utils'

/** Up to 5 tags as small muted chips (6 px radius, not pills). */
export default function TagList({ tags, className }: { tags: string[]; className?: string }) {
  if (tags.length === 0) return null
  return (
    <ul aria-label="Tags" className={cn('flex flex-wrap gap-1.5', className)}>
      {tags.slice(0, 5).map((t) => (
        <li key={t} className="rounded-[6px] bg-muted px-1.5 py-0.5 text-[0.8125rem] leading-4 text-muted-foreground">{t}</li>
      ))}
    </ul>
  )
}
