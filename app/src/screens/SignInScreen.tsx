import { GoogleLogoIcon } from '@phosphor-icons/react'
import DebugStrip from '@/components/DebugStrip'
import { Button } from '@/components/ui/button'

export default function SignInScreen({ onSignIn }: { onSignIn?: () => void }) {
  return (
    <>
    <DebugStrip />
    <main className="flex min-h-screen items-center px-6 md:px-0">
      <div className="w-full max-w-sm border-l border-border py-2 pl-6 md:ml-[14vw] md:pl-10">
        <h1 className="text-[2rem] font-semibold leading-tight tracking-tight">kSnap</h1>
        <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted-foreground">
          Photograph a paper page on your phone. The text appears on your laptop, ready to edit and save as a PDF.
        </p>
        <Button size="lg" onClick={onSignIn} className="mt-8 h-10 px-4 text-[0.9375rem]">
          <GoogleLogoIcon data-icon="inline-start" />
          Sign in with Google
        </Button>
      </div>
    </main>
    </>
  )
}
