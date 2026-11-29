import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import App from './App'

const seen = vi.hoisted(() => ({ tutorialSeen: vi.fn(), markTutorialSeen: vi.fn(async () => {}) }))
vi.mock('@/data/profile', () => seen)
vi.mock('@/auth', () => ({ useUser: () => ({ uid: 'u1', displayName: 'A', email: 'a@b.c', photoURL: null }), signOut: vi.fn() }))
vi.mock('@/firebase', () => ({ missingConfig: () => [], db: {}, auth: {} }))
vi.mock('@/pages/Library', () => ({ default: () => <p>library page</p> }))
vi.mock('@/pages/Document', () => ({ default: () => <p>document page</p> }))

beforeEach(() => { vi.clearAllMocks(); window.history.pushState({}, '', '/docs') })
afterEach(cleanup)

describe('tutorial gate', () => {
  it('shows the tutorial at /docs when not seen, and Skip marks it seen', async () => {
    seen.tutorialSeen.mockResolvedValue(false)
    seen.markTutorialSeen.mockImplementation(async () => { seen.tutorialSeen.mockResolvedValue(true) })
    render(<App />)
    await screen.findByRole('heading', { name: 'Snap a page' })
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(seen.markTutorialSeen).toHaveBeenCalledWith('u1')
    await screen.findByText('library page')
  })
  it('waits for markTutorialSeen before leaving, and ignores a second click', async () => {
    seen.tutorialSeen.mockResolvedValue(false)
    let done!: () => void
    seen.markTutorialSeen.mockImplementation(() => new Promise<void>((r) => { done = () => { seen.tutorialSeen.mockResolvedValue(true); r() } }))
    render(<App />)
    await screen.findByRole('heading', { name: 'Snap a page' })
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(seen.markTutorialSeen).toHaveBeenCalledTimes(1)
    expect(screen.queryByText('library page')).toBeNull()
    done()
    await screen.findByText('library page')
  })
  it('shows the library when seen', async () => {
    seen.tutorialSeen.mockResolvedValue(true)
    render(<App />)
    await screen.findByText('library page')
    expect(screen.queryByRole('heading', { name: 'Snap a page' })).toBeNull()
  })
  it('does not gate a direct document link', async () => {
    seen.tutorialSeen.mockResolvedValue(false)
    window.history.pushState({}, '', '/docs/abc')
    render(<App />)
    await waitFor(() => screen.getByText('document page'))
  })
})
