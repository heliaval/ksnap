import { useNavigate } from 'react-router'
import HomeScreen from '@/screens/HomeScreen'
import { resetPassword, signIn, signInWithEmail, signUpWithEmail, useUser } from '@/auth'

export default function SignIn() {
  const user = useUser()
  const navigate = useNavigate()
  if (user === undefined) return null
  // A rejected action (closed popup, wrong password) skips the navigate.
  const then = <A extends unknown[]>(f: (...a: A) => Promise<void>) => async (...a: A) => {
    await f(...a)
    navigate('/docs')
  }
  const actions = { google: then(signIn), signIn: then(signInWithEmail), signUp: then(signUpWithEmail), reset: resetPassword }
  return <HomeScreen actions={actions} signedIn={!!user} onOpenLibrary={() => navigate('/docs')} onTutorial={() => navigate('/docs?tour=1')} />
}
