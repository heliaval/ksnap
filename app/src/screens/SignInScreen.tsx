import { GoogleLogoIcon } from '@phosphor-icons/react'
import mark from '@/assets/brand/ksnap-mark.svg'
import wordmark from '@/assets/brand/ksnap-wordmark.svg'
import DebugStrip from '@/components/DebugStrip'
import { Button } from '@/components/ui/button'

export default function SignInScreen({ onSignIn }: { onSignIn?: () => void }) {
  return (
    <>
    <DebugStrip />
    <main className="flex min-h-screen items-center px-6 md:px-0">
      <div className="w-full max-w-sm border-l border-border py-2 pl-6 md:ml-[14vw] md:pl-10">
        <h1>
          <img src={mark} alt="" className="h-14 w-auto" />
          <img src={wordmark} alt="" className="mt-4 h-5 w-auto" />
          <span className="sr-only">kSnap</span>
        </h1>
        <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted-foreground">
          Photograph a paper page on your phone. The text appears on your laptop, ready to edit and save as a PDF.
        </p>
        <Button size="lg" onClick={onSignIn} className="mt-8 h-auto min-h-10 max-w-full whitespace-normal px-4 py-2 text-[0.9375rem]">
          <GoogleLogoIcon data-icon="inline-start" />
          Sign in with Google
        </Button>
      </div>
    </main>
    </>
  )
}
