import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { toast } from 'sonner'

const a = vi.hoisted(() => ({ signIn: vi.fn() }))
vi.mock('sonner', () => ({ toast: { error: vi.fn() } }))
vi.mock('@/auth', () => ({ signIn: a.signIn, useUser: () => null }))

import SignIn from './SignIn'

afterEach(() => { cleanup(); vi.clearAllMocks() })
const click = () => { render(<MemoryRouter><SignIn /></MemoryRouter>); fireEvent.click(screen.getByRole('button', { name: /Sign in with Google/ })) }

describe('SignIn', () => {
  it('names the page kSnap', () => {
    render(<MemoryRouter><SignIn /></MemoryRouter>)
    expect(screen.getByRole('heading', { name: 'kSnap' })).toBeTruthy()
  })
  it('shows a toast when sign-in fails', async () => {
    a.signIn.mockRejectedValueOnce({ code: 'auth/popup-blocked' })
    click()
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith(expect.stringContaining('auth/popup-blocked')))
  })
  it('stays quiet when the user closes the popup', async () => {
    a.signIn.mockRejectedValueOnce({ code: 'auth/popup-closed-by-user' })
    click()
    await new Promise((r) => setTimeout(r, 20))
    expect(toast.error).not.toHaveBeenCalled()
  })
})
