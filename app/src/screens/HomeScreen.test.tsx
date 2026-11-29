import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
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

})

const MORE = [
  'Open kSnap on your phone and photograph a page. Homework, a receipt, a sticky note: anything on paper.',
  'The photo goes to Gemini in the cloud, which reads handwriting, cursive and math and sends back the text.',
  'Back on your laptop, Gemini Nano runs on your device. It names the document, files it, groups related pages and repairs broken math. Then you edit, print or save a PDF.',
]
const typeTime = (i: number) => MORE[i].length * 25

describe('How it works walkthrough', () => {
  let scroll: ReturnType<typeof vi.fn<() => void>>
  const setup = (reduced = false) => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: reduced && q.includes('reduced-motion') }))
    render(<HomeScreen actions={actions} />)
    const trigger = screen.getByRole('button', { name: 'How it works' })
    fireEvent.click(trigger)
    return trigger
  }
  const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
  const active = () => [...document.querySelectorAll('#steps li')].findIndex((l) => l.getAttribute('data-active') === 'true')
  const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }))

  beforeEach(() => {
    vi.useFakeTimers()
    scroll = vi.fn<() => void>()
    Element.prototype.scrollIntoView = scroll
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it.each([
    [true, 'auto'],
    [false, 'smooth'],
  ])('opens on step 1 and scrolls it into view (reduced motion %s)', (reduced, behavior) => {
    setup(reduced)
    const li = document.querySelectorAll('#steps li')[0]
    expect(li.getAttribute('data-active')).toBe('true')
    expect(scroll).toHaveBeenCalledWith({ block: 'center', behavior })
    expect(scroll.mock.contexts[0]).toBe(li)
  })

  it('opens with step 1 typing', () => {
    setup()
    expect(screen.getByRole('status').textContent).toContain(MORE[0])
    expect(screen.getByTestId('typewriter-typed').textContent).toBe('')
    expect([...document.querySelectorAll('#steps li')].map((l) => l.getAttribute('data-active'))).toEqual(['true', 'false', 'false'])
    expect(screen.getByTestId('walkthrough-overlay')).toBeTruthy()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }))
  })

  it('auto-advances 1.5 s after typing', () => {
    setup()
    advance(typeTime(0))
    advance(1499)
    expect(active()).toBe(0)
    advance(1)
    expect(active()).toBe(1)
  })

  it('Next during the wait advances once', () => {
    setup()
    advance(typeTime(0))
    click('Next')
    advance(1500)
    expect(active()).toBe(1)
  })

  it('Next mid-typing does not skip a step', () => {
    setup()
    advance(500)
    click('Next')
    expect(active()).toBe(1)
    advance(typeTime(0))
    expect(active()).toBe(1)
  })

  it('step 3 stops and Done closes', () => {
    setup()
    click('Next')
    click('Next')
    expect(active()).toBe(2)
    advance(10000)
    expect(active()).toBe(2)
    expect(screen.queryByRole('button', { name: 'Next' })).toBeNull()
    click('Done')
    expect(screen.queryByTestId('walkthrough-overlay')).toBeNull()
  })

  it('Back, arrows and clamping', () => {
    setup()
    expect((screen.getByRole('button', { name: 'Back' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(active()).toBe(1)
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(active()).toBe(0)
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(active()).toBe(0)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(active()).toBe(2)
    expect(screen.getByTestId('walkthrough-overlay')).toBeTruthy()
    click('Back')
    expect(active()).toBe(1)
  })

  it.each([
    ['Escape', () => fireEvent.keyDown(window, { key: 'Escape' })],
    ['Close', () => fireEvent.click(screen.getByRole('button', { name: 'Close walkthrough' }))],
    ['overlay click', () => fireEvent.click(screen.getByTestId('walkthrough-overlay'))],
    ['Done', () => {
      fireEvent.keyDown(window, { key: 'ArrowRight' })
      fireEvent.keyDown(window, { key: 'ArrowRight' })
      fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    }],
  ])('closes and restores with %s', (_n, close) => {
    const trigger = setup()
    close()
    expect(screen.queryByTestId('walkthrough-overlay')).toBeNull()
    expect(document.querySelectorAll('#steps [data-active]')).toHaveLength(0)
    expect(document.activeElement).toBe(trigger)
    expect(screen.getByTestId('home-content').hasAttribute('inert')).toBe(false)
    expect(document.querySelector('header')!.hasAttribute('inert')).toBe(false)
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    expect(screen.getByRole('dialog', { name: 'Sign in to kSnap' })).toBeTruthy()
  })

  it('close stops timers', () => {
    setup()
    advance(500)
    click('Close walkthrough')
    advance(10000)
    expect(screen.queryByTestId('walkthrough-overlay')).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('makes header, hero and bottom bar inert while walking, not the content wrapper', () => {
    setup()
    const parts = () => [document.querySelector('header')!, screen.getByTestId('home-hero'), screen.getByTestId('home-bottom-bar')]
    for (const el of parts()) expect(el.hasAttribute('inert')).toBe(true)
    expect(screen.getByTestId('home-content').hasAttribute('inert')).toBe(false)
    click('Close walkthrough')
    for (const el of parts()) expect(el.hasAttribute('inert')).toBe(false)
  })

  it('reduced motion shows the text at once and never auto-advances', () => {
    setup(true)
    expect(screen.getByTestId('typewriter-typed').textContent).toBe(MORE[0])
    advance(10000)
    expect(active()).toBe(0)
    click('Next')
    expect(active()).toBe(1)
  })

  it('keeps the overlay out of the page content and the content out of a stacking context', () => {
    setup()
    const steps = document.getElementById('steps')!
    expect(steps.classList.contains('relative')).toBe(true)
    expect(steps.classList.contains('z-50')).toBe(true)
    const content = screen.getByTestId('home-content')
    expect(content.contains(screen.getByTestId('walkthrough-overlay'))).toBe(false)
    expect(content.className).not.toMatch(/relative|z-|transform|filter/)
  })

  it('edge arrows keep auto-advance alive and Done working', () => {
    setup()
    advance(typeTime(0))
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    advance(1500)
    expect(active()).toBe(1)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(active()).toBe(2)
    click('Done')
    expect(screen.queryByTestId('walkthrough-overlay')).toBeNull()
  })

  it.each([0, 1, 2])('Next describes itself with the full explanation on step %i', (i) => {
    setup()
    for (let k = 0; k < i; k++) click('Next')
    const next = screen.getByRole('button', { name: i === 2 ? 'Done' : 'Next' })
    const el = document.getElementById(next.getAttribute('aria-describedby')!)
    expect(el!.textContent).toBe(MORE[i])
  })

  it('is a named modal dialog only while walking', () => {
    setup()
    const d = screen.getByRole('dialog', { name: 'How kSnap works' })
    expect(d.getAttribute('aria-modal')).toBe('true')
    expect(d.contains(screen.getByRole('button', { name: 'Next' }))).toBe(true)
    click('Close walkthrough')
    expect(screen.queryByRole('dialog', { name: 'How kSnap works' })).toBeNull()
  })

  it('keeps Sign in and Get started inert while walking', () => {
    setup()
    const inert = (b: HTMLElement) => b.closest('[inert]') !== null
    for (const name of ['Sign in', 'Get started']) {
      for (const b of screen.getAllByRole('button', { name, hidden: true })) expect(inert(b)).toBe(true)
    }
  })

  it('puts How it works inside an inert wrapper while the sign-in card is open', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: false }))
    render(<HomeScreen actions={actions} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    expect(screen.getByRole('button', { name: 'How it works', hidden: true }).closest('[inert]')).not.toBeNull()
  })
})
