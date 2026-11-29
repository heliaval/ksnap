import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'

const a = vi.hoisted(() => ({ signIn: vi.fn(), user: null as null | { uid: string } }))
vi.mock('@/auth', () => ({
  signIn: a.signIn,
  signInWithEmail: vi.fn(),
  signUpWithEmail: vi.fn(),
  resetPassword: vi.fn(),
  useUser: () => a.user,
}))
vi.mock('@/components/CursorGrid', () => ({ default: () => null }))

import SignIn from './SignIn'

afterEach(() => { cleanup(); vi.clearAllMocks(); a.user = null })
const show = () => render(<MemoryRouter><SignIn /></MemoryRouter>)

describe('SignIn page', () => {
  it('names the page', () => {
    show()
    expect(screen.getByRole('heading', { level: 1, name: 'Paper pages, typed up.' })).toBeTruthy()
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
  it('sends a signed-in user to /docs', () => {
    a.user = { uid: 'u' }
    render(<MemoryRouter initialEntries={['/']}><Routes><Route path="/" element={<SignIn />} /><Route path="/docs" element={<p>docs page</p>} /></Routes></MemoryRouter>)
    expect(screen.getByText('docs page')).toBeTruthy()
  })
})
