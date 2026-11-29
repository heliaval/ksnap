import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, act } from '@testing-library/react'

const seen = vi.hoisted(() => ({ tutorialSeen: vi.fn(), markTutorialSeen: vi.fn(async () => {}) }))
vi.mock('@/auth', () => ({ useUser: () => ({ uid: 'u1' }) }))
vi.mock('@/data/profile', () => seen)
vi.mock('@/firebase', () => ({ missingConfig: () => [] }))
vi.mock('@/pages/Library', () => ({
  default: ({ walkthrough, onWalkthroughDone }: { walkthrough?: boolean; onWalkthroughDone?: () => void }) => (
    <div>
      <output data-testid="probe">{String(walkthrough)}</output>
      <button onClick={onWalkthroughDone}>done</button>
    </div>
  ),
}))

import App from './App'

const at = (url: string) => {
  window.history.pushState({}, '', url)
  render(<App />)
}

beforeEach(() => { seen.tutorialSeen.mockReset(); seen.markTutorialSeen.mockClear() })
afterEach(() => { cleanup(); window.history.pushState({}, '', '/') })

describe('LiveDocs walkthrough', () => {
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
