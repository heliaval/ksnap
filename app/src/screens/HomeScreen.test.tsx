import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import HomeScreen from './HomeScreen'

vi.mock('@/components/MicroSlats', () => ({ default: () => null }))

const actions = { google: vi.fn(), signIn: vi.fn(), signUp: vi.fn(), reset: vi.fn() }

afterEach(cleanup)

describe('HomeScreen', () => {
  it('shows the headline and a non-interactive grid wrapper', () => {
    render(<HomeScreen actions={actions} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Snap!' })).toBeTruthy()
    const grid = screen.getByTestId('home-grid')
    expect(grid.getAttribute('aria-hidden')).toBe('true')
    expect(grid.className).toContain('pointer-events-none')
  })

  it('shows the sentence and no technical line', () => {
    render(<HomeScreen actions={actions} />)
    const one = screen.getByText('Take a picture of anything: homework, receipts, sticky notes, gift cards or passes.')
    const two = screen.getByText('kSnap turns it into clean, typeset text in a layout that is easy to read, ready to edit, print or save as a PDF.')
    expect(one).not.toBe(two)
    expect(one.className).toContain('block')
    expect(two.className).toContain('block')
    expect(one.parentElement).toBe(two.parentElement)
    expect(one.parentElement!.textContent).toBe(`${one.textContent}${two.textContent}`)
    expect(screen.queryByText(/Gemini reads the page in the cloud/)).toBeNull()
  })

  it('keeps the step descriptions short', () => {
    render(<HomeScreen actions={actions} />)
    for (const t of ['Photograph a page with your phone.', 'Handwriting and math are read in the cloud.', 'On-device AI names the document and fixes lines.']) expect(screen.getByText(t)).toBeTruthy()
  })

  it('uses pill buttons on the home page and in the card', () => {
    render(<HomeScreen actions={actions} />)
    for (const name of ['Get started', 'How it works', 'Sign in']) {
      for (const b of screen.getAllByRole('button', { name })) expect(b.className).toContain('rounded-full')
    }
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    expect(screen.getByRole('button', { name: 'Continue with Google' }).className).toContain('rounded-full')
  })

  it.each(['Sign in', 'Get started'])('%s opens the sign-in card', (name) => {
    render(<HomeScreen actions={actions} />)
    fireEvent.click(screen.getAllByRole('button', { name })[0])
    expect(screen.getByRole('dialog', { name: 'Sign in to kSnap' })).toBeTruthy()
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

  it('has no sample before-and-after', () => {
    render(<HomeScreen actions={actions} />)
    expect(screen.queryByRole('img', { name: /worksheet/i })).toBeNull()
    expect(screen.queryByTestId('home-sample')).toBeNull()
  })

  it('has no eyebrow above the headline', () => {
    render(<HomeScreen actions={actions} />)
    const main = screen.getByRole('main')
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(main.querySelector('h1')!.closest('div')!.firstElementChild!.tagName).toBe('H1')
  })

  it.each([
    [true, 'auto'],
    [false, 'smooth'],
  ])('How it works scrolls to the steps (reduced motion %s)', (reduced, behavior) => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduced && q.includes('reduced-motion') }))
    const spy = vi.fn()
    Element.prototype.scrollIntoView = spy
    render(<HomeScreen actions={actions} />)
    fireEvent.click(screen.getByRole('button', { name: 'How it works' }))
    expect(spy).toHaveBeenCalledWith({ behavior })
    expect(spy.mock.contexts[0]).toBe(document.getElementById('steps'))
    vi.unstubAllGlobals()
  })
})
