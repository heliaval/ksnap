import { useEffect, useState } from 'react'
import { GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut as fbSignOut, type User } from 'firebase/auth'
import { auth } from '@/firebase'

/** undefined while Firebase restores the session, null when signed out. */
export function useUser(): User | null | undefined {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  useEffect(() => onAuthStateChanged(auth, setUser), [])
  return user
}

const isMobile = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)

/** Popup on desktop, redirect on phones where popups are blocked; the redirect result arrives through onAuthStateChanged. */
export async function signIn(): Promise<void> {
  const provider = new GoogleAuthProvider()
  if (isMobile()) await signInWithRedirect(auth, provider)
  else await signInWithPopup(auth, provider)
}

export const signOut = () => fbSignOut(auth)
