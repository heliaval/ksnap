import { useEffect, useState } from 'react'
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut as fbSignOut, type User } from 'firebase/auth'
import { auth } from '@/firebase'

/** undefined while Firebase restores the session, null when signed out. */
export function useUser(): User | null | undefined {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  useEffect(() => onAuthStateChanged(auth, setUser), [])
  return user
}

/** Popup everywhere: redirect sign-in loses its result on iPhone Safari when the auth domain differs from the host. */
export const signIn = async (): Promise<void> => void (await signInWithPopup(auth, new GoogleAuthProvider()))

export const signOut = () => fbSignOut(auth)
