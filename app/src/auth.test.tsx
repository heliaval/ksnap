import { beforeEach, describe, expect, it, vi } from 'vitest'

const fb = vi.hoisted(() => ({
  signInEmail: vi.fn(async () => {}),
  signUpEmail: vi.fn(async () => {}),
  reset: vi.fn(async () => {}),
}))
vi.mock('@/firebase', () => ({ auth: {} }))
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {},
  onAuthStateChanged: vi.fn(),
  signInWithPopup: vi.fn(),
  signOut: vi.fn(),
  signInWithEmailAndPassword: fb.signInEmail,
  createUserWithEmailAndPassword: fb.signUpEmail,
  sendPasswordResetEmail: fb.reset,
}))

import { auth } from '@/firebase'
import { authMessage, resetPassword, signInWithEmail, signUpWithEmail } from './auth'

beforeEach(() => vi.clearAllMocks())

describe('email auth', () => {
  it('signInWithEmail calls Firebase with auth, email, password', async () => {
    await signInWithEmail('a@b.co', 'secret1')
    expect(fb.signInEmail).toHaveBeenCalledWith(auth, 'a@b.co', 'secret1')
  })
  it('signUpWithEmail calls Firebase with auth, email, password', async () => {
    await signUpWithEmail('a@b.co', 'secret1')
    expect(fb.signUpEmail).toHaveBeenCalledWith(auth, 'a@b.co', 'secret1')
  })
  it('resetPassword calls Firebase with auth and email', async () => {
    await resetPassword('a@b.co')
    expect(fb.reset).toHaveBeenCalledWith(auth, 'a@b.co')
  })
})

describe('authMessage', () => {
  it('returns null for a closed or cancelled popup', () => {
    expect(authMessage('auth/popup-closed-by-user')).toBeNull()
    expect(authMessage('auth/cancelled-popup-request')).toBeNull()
  })

  const mismatch = "That email and password don't match. Check them or reset your password."
  const invalidEmail = 'Enter a valid email address.'
  it.each([
    ['auth/invalid-credential', mismatch],
    ['auth/wrong-password', mismatch],
    ['auth/user-not-found', mismatch],
    ['auth/email-already-in-use', "Couldn't create that account. Try signing in or resetting your password."],
    ['auth/weak-password', 'Use a password with at least 6 characters.'],
    ['auth/invalid-email', invalidEmail],
    ['auth/missing-email', invalidEmail],
    ['auth/missing-password', 'Enter your password.'],
    ['auth/too-many-requests', 'Too many tries. Wait a few minutes and try again.'],
    ['auth/network-request-failed', "You're offline or the connection dropped. Check your network and try again."],
    ['auth/operation-not-allowed', "Email sign-in isn't available yet. Use Google for now."],
    ['auth/popup-blocked', 'Your browser blocked the Google window. Allow pop-ups for this site and try again.'],
  ])('maps %s', (code, message) => {
    expect(authMessage(code)).toBe(message)
  })

  it('falls back', () => {
    expect(authMessage('auth/xyz')).toBe("Sign-in didn't work. Try again.")
    expect(authMessage(undefined)).toBe("Sign-in didn't work. Try again.")
  })
})
