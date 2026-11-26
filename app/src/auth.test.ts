import { beforeEach, describe, expect, it, vi } from 'vitest'

const fb = vi.hoisted(() => ({ popup: vi.fn(async () => {}), redirect: vi.fn(async () => {}) }))
vi.mock('@/firebase', () => ({ auth: {} }))
vi.mock('firebase/auth', () => ({
  GoogleAuthProvider: class {},
  onAuthStateChanged: vi.fn(),
  signInWithPopup: fb.popup,
  signInWithRedirect: fb.redirect,
  signOut: vi.fn(),
}))

import { signIn } from './auth'

beforeEach(() => vi.clearAllMocks())

describe('signIn', () => {
  it('uses a popup on phones too', async () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' })
    await signIn()
    expect(fb.popup).toHaveBeenCalledTimes(1)
    expect(fb.redirect).not.toHaveBeenCalled()
  })
})
