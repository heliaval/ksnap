import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { deviceDebugToken } from '@/lib/appCheck'

export default function DebugStrip() {
  const token = deviceDebugToken('', localStorage)
  if (!token) return null
  return (
    <div data-print="hide" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-muted px-4 py-2 text-[0.8125rem] text-muted-foreground print:hidden md:px-6">
      <span>Debug mode on this device. Register this token in Firebase App Check: <code className="break-all font-mono text-foreground">{token}</code></span>
      <Button variant="outline" size="sm" onClick={() => navigator.clipboard.writeText(token).then(() => toast.success('Token copied.'), () => toast.error('Could not copy. Select the token and copy it by hand.'))}>Copy</Button>
    </div>
  )
}
