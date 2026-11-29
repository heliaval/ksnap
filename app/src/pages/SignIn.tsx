import { Navigate } from 'react-router'
import HomeScreen from '@/screens/HomeScreen'
import { resetPassword, signIn, signInWithEmail, signUpWithEmail, useUser } from '@/auth'

const actions = { google: signIn, signIn: signInWithEmail, signUp: signUpWithEmail, reset: resetPassword }

export default function SignIn() {
  const user = useUser()
  if (user) return <Navigate to="/docs" replace />
  if (user === undefined) return null
  return <HomeScreen actions={actions} />
}
