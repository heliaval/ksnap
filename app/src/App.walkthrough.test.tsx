import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor, act } from '@testing-library/react'
import { Link } from 'react-router'

const seen = vi.hoisted(() => ({ tutorialSeen: vi.fn(), markTutorialSeen: vi.fn(async () => {}) }))
vi.mock('@/auth', () => ({
  useUser: () => ({ uid: 'u1' }),
  signIn: vi.fn(),
  signInWithEmail: vi.fn(),
  signUpWithEmail: vi.fn(),
  resetPassword: vi.fn(),
}))
vi.mock('@/components/MicroSlats', () => ({ default: () => null }))
vi.mock('@/data/profile', () => seen)
vi.mock('@/firebase', () => ({ missingConfig: () => [] }))
vi.mock('@/pages/Library', () => ({
  default: ({ walkthrough, onWalkthroughDone }: { walkthrough?: boolean; onWalkthroughDone?: () => void }) => (
    <div>
      <output data-testid="probe">{String(walkthrough)}</output>
      <button onClick={onWalkthroughDone}>done</button>
      <Link to="/">Home</Link>
    </div>
  ),
}))

import App from './App'

const at = (url: string) => {
  window.history.pushState({}, '', url)
  return render(<App />)
}

beforeEach(() => { seen.tutorialSeen.mockReset(); seen.markTutorialSeen.mockClear() })
afterEach(() => { cleanup(); localStorage.removeItem('ksnap:home-walkthrough-seen'); window.history.pushState({}, '', '/') })

describe('LiveDocs walkthrough', () => {
  const openLibrary = () => fireEvent.click(screen.getAllByRole('button', { name: 'Open library' })[0])
  // Each step takes two continues: one finishes the typing, the next moves on (or closes on the last).
  const finishHome = () => { for (let i = 0; i < 6; i++) fireEvent.keyDown(window, { key: 'ArrowRight' }) }

  it('replays both tours after refresh and only once across navigation in that load', async () => {
    localStorage.setItem('ksnap:home-walkthrough-seen', '1')
    seen.tutorialSeen.mockResolvedValue(true)
    const app = at('/')
    openLibrary()
    expect(screen.getByRole('dialog', { name: 'How kSnap works' })).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(window.location.pathname).toBe('/')
    openLibrary()
    expect(screen.getByRole('dialog', { name: 'How kSnap works' })).toBeTruthy()
    finishHome()
    expect(window.location.search).toBe('?tour=1')
    expect(screen.getByTestId('probe').textContent).toBe('true')
    await act(async () => { fireEvent.click(screen.getByText('done')) })
    fireEvent.click(screen.getByRole('link', { name: 'Home' }))
    openLibrary()
    await act(async () => {})
    expect(window.location.pathname + window.location.search).toBe('/docs')
    expect(screen.getByTestId('probe').textContent).toBe('false')

    app.unmount()
    at('/')
    openLibrary()
    expect(screen.getByRole('dialog', { name: 'How kSnap works' })).toBeTruthy()
  })

  it('hands off to the Library tour after a manual Home tour', async () => {
    seen.tutorialSeen.mockResolvedValue(true)
    at('/')
    fireEvent.click(screen.getByRole('button', { name: 'How it works' }))
    finishHome()
    openLibrary()
    await act(async () => {})
    expect(window.location.search).toBe('?tour=1')
    expect(screen.getByTestId('probe').textContent).toBe('true')
  })

  it('does not restart after Skip when the profile check is still loading', async () => {
    let resolveSeen!: (value: boolean) => void
    seen.tutorialSeen.mockReturnValue(new Promise<boolean>((resolve) => { resolveSeen = resolve }))
    at('/docs?tour=1')
    await act(async () => { fireEvent.click(screen.getByText('done')) })
    await act(async () => { resolveSeen(false) })
    expect(screen.getByTestId('probe').textContent).toBe('false')
  })

  it('starts when the tutorial was not seen', async () => {
    seen.tutorialSeen.mockResolvedValue(false)
    at('/docs')
    expect(screen.getByTestId('probe').textContent).toBe('false')
    await waitFor(() => expect(screen.getByTestId('probe').textContent).toBe('true'))
  })
  it('stays off when seen', async () => {
    seen.tutorialSeen.mockResolvedValue(true)
    at('/docs')
    await waitFor(() => expect(seen.tutorialSeen).toHaveBeenCalledWith('u1'))
    await act(async () => {})
    expect(screen.getByTestId('probe').textContent).toBe('false')
  })
  it('?tour=1 forces it on', async () => {
    seen.tutorialSeen.mockResolvedValue(true)
    at('/docs?tour=1')
    await act(async () => {})
    expect(screen.getByTestId('probe').textContent).toBe('true')
  })
  it('done marks seen once and drops tour', async () => {
    seen.tutorialSeen.mockResolvedValue(true)
    at('/docs?tour=1')
    await act(async () => {})
    await act(async () => { screen.getByText('done').click(); screen.getByText('done').click() })
    expect(seen.markTutorialSeen).toHaveBeenCalledTimes(1)
    expect(seen.markTutorialSeen).toHaveBeenCalledWith('u1')
    expect(window.location.search).toBe('')
    expect(screen.getByTestId('probe').textContent).toBe('false')
  })
  it('/tutorial redirects to /docs?tour=1', async () => {
    seen.tutorialSeen.mockResolvedValue(true)
    at('/tutorial')
    await act(async () => {})
    expect(window.location.pathname + window.location.search).toBe('/docs?tour=1')
  })
})
