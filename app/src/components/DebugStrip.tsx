import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { deviceDebugToken } from '@/lib/appCheck'

export default function DebugStrip() {
  const token = deviceDebugToken('', localStorage)
  if (!token) return null
  return (
    <details data-print="hide" className="mx-auto max-w-6xl px-4 py-2 text-[0.8125rem] text-muted-foreground print:hidden md:px-6">
      <summary className="w-fit cursor-pointer rounded-sm outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center">This device needs App Check registration</summary>
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>Register this token in Firebase App Check: <code className="break-all font-mono text-foreground">{token}</code></span>
        <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(token).then(() => toast.success('Token copied.'), () => toast.error('Could not copy. Select the token and copy it by hand.'))}>Copy</Button>
      </div>
    </details>
  )
}
