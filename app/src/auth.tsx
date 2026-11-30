import { useEffect, useState } from 'react'
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut as fbSignOut,
  type User,
} from 'firebase/auth'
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

export const signInWithEmail = async (email: string, password: string): Promise<void> =>
  void (await signInWithEmailAndPassword(auth, email, password))

export const signUpWithEmail = async (email: string, password: string): Promise<void> =>
  void (await createUserWithEmailAndPassword(auth, email, password))

export const resetPassword = (email: string): Promise<void> => sendPasswordResetEmail(auth, email)

const mismatch = "That email and password don't match. Check them or reset your password."
const invalidEmail = 'Enter a valid email address.'
const messages: Record<string, string> = {
  'auth/invalid-credential': mismatch,
  'auth/wrong-password': mismatch,
  'auth/user-not-found': mismatch,
  'auth/email-already-in-use': "Couldn't create that account. Try signing in or resetting your password.",
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/invalid-email': invalidEmail,
  'auth/missing-email': invalidEmail,
  'auth/missing-password': 'Enter your password.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes and try again.',
  'auth/network-request-failed': "You're offline or the connection dropped. Check your network and try again.",
  'auth/operation-not-allowed': "Email sign-in isn't available yet. Use Google for now.",
  'auth/popup-blocked': 'Your browser blocked the Google window. Allow pop-ups for this site and try again.',
}
const silent = new Set(['auth/popup-closed-by-user', 'auth/cancelled-popup-request'])

/** Plain message for a Firebase auth error code; null means show nothing. */
export const authMessage = (code: string | undefined): string | null =>
  code && silent.has(code) ? null : (code && messages[code]) || "Sign-in didn't work. Try again."
