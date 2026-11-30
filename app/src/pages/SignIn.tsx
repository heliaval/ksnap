import { useRef, type RefObject } from 'react'
import { useNavigate } from 'react-router'
import HomeScreen from '@/screens/HomeScreen'
import { resetPassword, signIn, signInWithEmail, signUpWithEmail, useUser } from '@/auth'

export default function SignIn({ homeWalkthroughSeen, libraryOpened }: {
  homeWalkthroughSeen?: RefObject<boolean>
  libraryOpened?: RefObject<boolean>
}) {
  const user = useUser()
  const navigate = useNavigate()
  const openedHere = useRef(false)
  const opened = libraryOpened ?? openedHere
  if (user === undefined) return null
  const openLibrary = () => {
    const first = !opened.current
    opened.current = true
    navigate(first ? '/docs?tour=1' : '/docs')
  }
  // A rejected action (closed popup, wrong password) skips the navigate.
  const then = <A extends unknown[]>(f: (...a: A) => Promise<void>) => async (...a: A) => {
    await f(...a)
    openLibrary()
  }
  const actions = { google: then(signIn), signIn: then(signInWithEmail), signUp: then(signUpWithEmail), reset: resetPassword }
  return <HomeScreen actions={actions} signedIn={!!user} onOpenLibrary={openLibrary} walkthroughSeen={homeWalkthroughSeen} />
}
