import { Link } from 'react-router'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

export type Account = { name: string | null; email: string | null; photoURL: string | null; onSignOut: () => void }

/** First letters of the first two words of the name, else the first letter of the email, else `?`. */
export function initials(name: string | null, email: string | null): string {
  const words = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (words.length) return words.slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  return (email ?? '').trim()[0]?.toUpperCase() ?? '?'
}

export default function AccountMenu({ account }: { account: Account }) {
  const { name, email, photoURL, onSignOut } = account
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label="Account menu" className="flex size-9 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background pointer-coarse:size-11">
        <Avatar>
          {photoURL && <AvatarImage src={photoURL} alt="" referrerPolicy="no-referrer" />}
          <AvatarFallback className="text-[0.75rem] font-medium text-foreground">{initials(name, email)}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 rounded-[6px] border border-border bg-card shadow-none ring-0 motion-reduce:animate-none!">
        {(name || email) && (
          <>
            <DropdownMenuGroup>
              <DropdownMenuLabel className="flex flex-col gap-0.5 px-2 py-2">
                {name && <span className="truncate text-[0.875rem] font-medium text-foreground">{name}</span>}
                {email && <span className="truncate text-[0.8125rem] font-normal text-muted-foreground">{email}</span>}
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuItem render={<Link to="/" />} className="rounded-[6px] px-2 py-2 text-[0.875rem] pointer-coarse:min-h-11">Home</DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/docs?tour=1" />} className="rounded-[6px] px-2 py-2 text-[0.875rem] pointer-coarse:min-h-11">Tutorial</DropdownMenuItem>
        <DropdownMenuItem onClick={onSignOut} className="rounded-[6px] px-2 py-2 text-[0.875rem] pointer-coarse:min-h-11">Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
