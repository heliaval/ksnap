import { useRef, useState } from 'react'
import { GoogleLogoIcon } from '@phosphor-icons/react'
import mark from '@/assets/brand/ksnap-mark.svg'
import { authMessage } from '@/auth'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export type AuthActions = {
  google(): Promise<void>
  signIn(email: string, password: string): Promise<void>
  signUp(email: string, password: string): Promise<void>
  reset(email: string): Promise<void>
}

const resetSent = 'If that email has an account, a reset link is on its way.'

export default function SignInDialog({ open, onOpenChange, actions }: { open: boolean; onOpenChange(open: boolean): void; actions: AuthActions }) {
  const [creating, setCreating] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  const busy = useRef(false) // blocks a second submit before state re-renders
  const [message, setMessage] = useState<string | null>(null)

  const run = async (go: () => Promise<void>, onError?: (code?: string) => string | null) => {
    if (busy.current) return
    busy.current = true
    setPending(true)
    setMessage(null)
    try {
      await go()
    } catch (e) {
      const code = (e as { code?: string })?.code
      setMessage(onError ? onError(code) : authMessage(code))
    } finally {
      busy.current = false
      setPending(false)
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    const addr = email.trim()
    void run(() => (creating ? actions.signUp(addr, password) : actions.signIn(addr, password)))
  }

  const forgot = () => {
    const addr = email.trim()
    if (!addr) return setMessage('Enter your email first, then tap Forgot password.')
    void run(
      async () => {
        await actions.reset(addr)
        setMessage(resetSent)
      },
      (code) => (code === 'auth/user-not-found' ? resetSent : authMessage(code)),
    )
  }

  const switchMode = () => {
    setCreating(!creating)
    setMessage(null)
  }

  const change = (o: boolean) => {
    if (!o) {
      setCreating(false)
      setEmail('')
      setPassword('')
      setMessage(null)
      setPending(false)
      busy.current = false
    }
    onOpenChange(o)
  }

  const link = 'text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-ring rounded-sm pointer-coarse:min-h-11 pointer-coarse:px-1'

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogContent className="font-sans">
        <img src={mark} alt="" className="h-6 w-auto justify-self-start" />
        <DialogTitle className="text-xl leading-tight">{creating ? 'Create your kSnap account' : 'Sign in to kSnap'}</DialogTitle>
        <Button variant="outline" size="lg" className="rounded-full" disabled={pending} onClick={() => void run(actions.google)}>
          <GoogleLogoIcon />
          Continue with Google
        </Button>
        <div className="flex items-center gap-3 text-xs text-muted-foreground" aria-hidden="true">
          <span className="h-px flex-1 bg-border" />
          or
          <span className="h-px flex-1 bg-border" />
        </div>
        <form onSubmit={submit} className="grid gap-4">
          <div className="grid gap-1.5">
            <Label htmlFor="signin-email">Email</Label>
            <Input id="signin-email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} className="h-10 pointer-coarse:h-11" />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="signin-password">Password</Label>
            <Input
              id="signin-password"
              type="password"
              autoComplete={creating ? 'new-password' : 'current-password'}
              required
              minLength={creating ? 6 : undefined}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="h-10 pointer-coarse:h-11"
            />
          </div>
          {message && (
            <p role="alert" className="text-sm text-foreground">
              {message}
            </p>
          )}
          <Button type="submit" size="lg" className="rounded-full" disabled={pending}>
            {creating ? 'Create account' : 'Sign in'}
          </Button>
        </form>
        {!creating && (
          <button type="button" onClick={forgot} disabled={pending} className={`${link} justify-self-start text-sm`}>
            Forgot password?
          </button>
        )}
        <p className="text-sm text-muted-foreground">
          {creating ? 'Have an account? ' : 'New here? '}
          <button type="button" onClick={switchMode} className={link}>
            {creating ? 'Sign in' : 'Create an account'}
          </button>
        </p>
      </DialogContent>
    </Dialog>
  )
}
