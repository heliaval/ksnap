import { cn } from '@/lib/utils'

/** Slate means on device, sand means in cloud. Text label only, never a dot. */
export default function WhereLabel({ where, children, className }: { where: 'device' | 'cloud'; children: React.ReactNode; className?: string }) {
  return (
    <span
      data-print="hide"
      className={cn(
        'inline-block print:hidden whitespace-nowrap rounded-[6px] px-1.5 py-0.5 text-[0.8125rem] leading-4 font-medium',
        where === 'device' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground',
        className,
      )}
    >
      {children}
    </span>
  )
}
