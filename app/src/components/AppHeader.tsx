import { Link } from 'react-router'
import { CaretLeftIcon } from '@phosphor-icons/react'

export default function AppHeader({ back, children }: { back?: { to: string; label: string }; children?: React.ReactNode }) {
  return (
    <header data-print="hide" className="border-b border-border print:hidden">
      <div className="mx-auto flex h-12 max-w-6xl items-center gap-3 px-4 md:px-6">
        <Link to="/docs" className="font-semibold tracking-tight">kSnap</Link>
        {back && (
          <Link to={back.to} className="flex items-center gap-0.5 text-[0.8125rem] text-muted-foreground hover:text-foreground">
            <CaretLeftIcon className="size-3.5" />
            {back.label}
          </Link>
        )}
        <div className="ml-auto flex items-center gap-2">{children}</div>
      </div>
    </header>
  )
}
