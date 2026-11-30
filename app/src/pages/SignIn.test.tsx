import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes, useLocation } from 'react-router'

const a = vi.hoisted(() => ({ signIn: vi.fn(), signInWithEmail: vi.fn(), resetPassword: vi.fn(), user: null as null | undefined | { uid: string } }))
vi.mock('@/auth', () => ({
  signIn: a.signIn,
  signInWithEmail: a.signInWithEmail,
  signUpWithEmail: vi.fn(),
  resetPassword: a.resetPassword,
  useUser: () => a.user,
  authMessage: (code?: string) => (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' ? null : "Sign-in didn't work. Try again."),
}))
vi.mock('@/components/MicroSlats', () => ({ default: () => null }))

import SignIn from './SignIn'

afterEach(() => { cleanup(); vi.clearAllMocks(); a.user = null })
const seen = () => ({ current: true })
const show = () => render(<MemoryRouter><SignIn homeWalkthroughSeen={seen()} /></MemoryRouter>)

describe('SignIn page', () => {
  it('names the page', () => {
    show()
    expect(screen.getByRole('heading', { level: 1, name: 'Snap!' })).toBeTruthy()
  })
  it('both buttons open the card', async () => {
    show()
    for (const name of ['Sign in', 'Get started']) {
      fireEvent.click(screen.getAllByRole('button', { name })[0])
      expect(screen.getByRole('dialog', { name: 'Sign in to kSnap' })).toBeTruthy()
      fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    }
  })
  it('passes Firebase to the card', () => {
    show()
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/ }))
    expect(a.signIn).toHaveBeenCalled()
  })
  it('grid wrapper is inert', () => {
    show()
    const grid = screen.getByTestId('home-grid')
    expect(grid.className).toContain('pointer-events-none')
    expect(grid.getAttribute('aria-hidden')).toBe('true')
  })
  const Where = () => <p>docs page {useLocation().search}</p>
  const routed = (props: Parameters<typeof SignIn>[0] = { homeWalkthroughSeen: seen() }) => render(<MemoryRouter initialEntries={['/']}><Routes><Route path="/" element={<SignIn {...props} />} /><Route path="/docs" element={<Where />} /></Routes></MemoryRouter>)
  it('shows the home page to a signed-in user with no redirect', () => {
    a.user = { uid: 'u' }
    routed()
    expect(screen.getByRole('heading', { level: 1, name: 'Snap!' })).toBeTruthy()
    expect(screen.queryByText(/docs page/)).toBeNull()
    expect(screen.queryByRole('button', { name: 'Sign in' })).toBeNull()
  })
  it('opens the home walkthrough before the first trip to the library', () => {
    localStorage.clear()
    a.user = { uid: 'u' }
    routed({})
    fireEvent.click(screen.getAllByRole('button', { name: 'Open library' })[0])
    expect(screen.getByRole('dialog', { name: 'How kSnap works' })).toBeTruthy()
    expect(screen.queryByText(/docs page/)).toBeNull()
    for (let i = 0; i < 6; i++) fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(screen.getByText('docs page ?tour=1')).toBeTruthy()
    localStorage.clear()
  })
  it('renders nothing while auth is loading', () => {
    a.user = undefined
    const { container } = routed()
    expect(container.innerHTML).toBe('')
  })
  it('goes to /docs after a successful Google sign-in', async () => {
    a.signIn.mockResolvedValue(undefined)
    routed()
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/ }))
    await waitFor(() => expect(screen.getByText('docs page ?tour=1')).toBeTruthy())
  })
  it('a later sign-in in the same load opens plain /docs', async () => {
    a.signIn.mockResolvedValue(undefined)
    routed({ homeWalkthroughSeen: seen(), libraryOpened: { current: true } })
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/ }))
    await waitFor(() => expect(screen.getByText(/docs page/).textContent).toBe('docs page '))
  })
  it('stays put when the popup is closed', async () => {
    a.signIn.mockRejectedValue({ code: 'auth/popup-closed-by-user' })
    routed()
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    fireEvent.click(screen.getByRole('button', { name: /Continue with Google/ }))
    await waitFor(() => expect(a.signIn).toHaveBeenCalled())
    await new Promise((r) => setTimeout(r, 20))
    expect(screen.queryByText(/docs page/)).toBeNull()
    expect(screen.getByRole('dialog', { name: 'Sign in to kSnap' })).toBeTruthy()
  })
  it('goes to /docs after email sign-in and sign-up, not after reset', async () => {
    a.signInWithEmail.mockResolvedValue(undefined)
    a.resetPassword.mockResolvedValue(undefined)
    routed()
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    fireEvent.change(screen.getByLabelText(/Email/), { target: { value: 'a@b.co' } })
    fireEvent.click(screen.getByRole('button', { name: /Forgot password/ }))
    await waitFor(() => expect(a.resetPassword).toHaveBeenCalled())
    await new Promise((r) => setTimeout(r, 20))
    expect(screen.queryByText(/docs page/)).toBeNull()
    fireEvent.change(screen.getByLabelText(/Password/), { target: { value: 'secret12' } })
    fireEvent.submit(screen.getByLabelText(/Email/).closest('form')!)
    await waitFor(() => expect(screen.getByText(/docs page/)).toBeTruthy())
    expect(a.signInWithEmail).toHaveBeenCalled()
  })
})
