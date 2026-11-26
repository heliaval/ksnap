import { Navigate } from 'react-router'
import { toast } from 'sonner'
import SignInScreen from '@/screens/SignInScreen'
import { signIn, useUser } from '@/auth'

export default function SignIn() {
  const user = useUser()
  if (user) return <Navigate to="/docs" replace />
  if (user === undefined) return null
  return <SignInScreen onSignIn={() => signIn().catch((e: { code?: string; message?: string }) => {
    if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') toast.error(`Sign-in failed. ${e.code ?? e.message ?? ''}`.trim())
  })} />
}
