import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import HomeScreen from './HomeScreen'

vi.mock('@/components/CursorGrid', () => ({ default: () => null }))

const actions = { google: vi.fn(), signIn: vi.fn(), signUp: vi.fn(), reset: vi.fn() }

afterEach(cleanup)

describe('HomeScreen', () => {
  it('shows the headline and a non-interactive grid wrapper', () => {
    render(<HomeScreen actions={actions} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Paper pages, typed up.' })).toBeTruthy()
    const grid = screen.getByTestId('home-grid')
    expect(grid.getAttribute('aria-hidden')).toBe('true')
    expect(grid.className).toContain('pointer-events-none')
  })

  it.each(['Sign in', 'Get started'])('%s opens the sign-in card', (name) => {
    render(<HomeScreen actions={actions} />)
    fireEvent.click(screen.getAllByRole('button', { name })[0])
    expect(screen.getByRole('dialog', { name: 'Sign in to kSnap' })).toBeTruthy()
  })

  it('keeps the sample panel inert and button-free', () => {
    render(<HomeScreen actions={actions} />)
    const panel = screen.getByTestId('home-sample')
    expect(panel.hasAttribute('inert')).toBe(true)
    expect(panel.className).toContain('[&_button]:hidden')
  })

  it('passes actions to the card', async () => {
    render(<HomeScreen actions={actions} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }))
    await waitFor(() => expect(actions.google).toHaveBeenCalled())
  })

  it('makes the page behind the card inert only while it is open', () => {
    render(<HomeScreen actions={actions} />)
    expect(screen.getByTestId('home-content').hasAttribute('inert')).toBe(false)
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    expect(screen.getByTestId('home-content').hasAttribute('inert')).toBe(true)
  })

  it('shows three sample lines with distinct labels and no drop shadow', () => {
    render(<HomeScreen actions={actions} />)
    const panel = screen.getByTestId('home-sample')
    expect(panel.className).not.toContain('shadow')
    const labels = ['15', '16', '17'].filter((n) => panel.textContent!.includes(n))
    expect(labels).toHaveLength(3)
  })
})
