import { Link } from 'react-router'
import { CaretLeftIcon } from '@phosphor-icons/react'
import mark from '@/assets/brand/ksnap-mark.svg'
import wordmark from '@/assets/brand/ksnap-wordmark.svg'

export default function AppHeader({ back, children }: { back?: { to: string; label: string }; children?: React.ReactNode }) {
  return (
    <header data-print="hide" className="border-b border-border print:hidden">
      <div className="mx-auto flex h-12 max-w-6xl items-center gap-3 px-4 md:px-6">
        <Link to="/docs" aria-label="kSnap, Library" className="flex items-center shrink-0 gap-2 pointer-coarse:min-h-11 pointer-coarse:min-w-11 pointer-coarse:justify-center">
          <img src={mark} alt="" className="h-5 w-auto" />
          <img src={wordmark} alt="" className="hidden h-3 w-auto sm:block" />
        </Link>
        {back && (
          <Link to={back.to} className="flex items-center gap-0.5 pointer-coarse:min-h-11 pointer-coarse:px-2 pointer-coarse:-mx-2 text-[0.8125rem] text-muted-foreground hover:text-foreground">
            <CaretLeftIcon className="size-3.5" />
            {back.label}
          </Link>
        )}
        <div className="ml-auto flex items-center gap-2">{children}</div>
      </div>
    </header>
  )
}
