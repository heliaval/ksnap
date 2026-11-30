import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import HomeScreen from './HomeScreen'

vi.mock('@/components/MicroSlats', () => ({ default: () => null }))

const actions = { google: vi.fn(), signIn: vi.fn(), signUp: vi.fn(), reset: vi.fn() }
// How it works already finished in this load, so Sign in and Get started go straight to their action.
const seen = () => ({ current: true })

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
    for (const t of ['Photograph a page with your phone.', 'Any page is read in the cloud, math included.', 'On-device AI names the document and fixes lines.']) expect(screen.getByText(t)).toBeTruthy()
  })

  it('uses pill buttons on the home page and in the card', () => {
    render(<HomeScreen actions={actions} walkthroughSeen={seen()} />)
    for (const name of ['Get started', 'Sign in']) {
      for (const b of screen.getAllByRole('button', { name })) expect(b.className).toContain('rounded-full')
    }
    // The specular button draws its pill through a radius variable.
    expect(screen.getByRole('button', { name: 'How it works' }).style.getPropertyValue('--sb-radius')).toBe('999px')
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    expect(screen.getByRole('button', { name: 'Continue with Google' }).className).toContain('rounded-full')
  })

  it.each(['Sign in', 'Get started'])('%s opens the sign-in card', (name) => {
    render(<HomeScreen actions={actions} walkthroughSeen={seen()} />)
    fireEvent.click(screen.getAllByRole('button', { name })[0])
    expect(screen.getByRole('dialog', { name: 'Sign in to kSnap' })).toBeTruthy()
  })

  it('passes actions to the card', async () => {
    render(<HomeScreen actions={actions} walkthroughSeen={seen()} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    fireEvent.click(screen.getByRole('button', { name: 'Continue with Google' }))
    await waitFor(() => expect(actions.google).toHaveBeenCalled())
  })

  it('makes the page behind the card inert only while it is open', () => {
    render(<HomeScreen actions={actions} walkthroughSeen={seen()} />)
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
  'kSnap is a Firebase hybrid AI project for #BuildHybridAI. Photograph a page and Firebase AI Logic sends it to Gemini in the cloud.',
  'Gemini reads any page in the cloud, from homework and receipts to tickets and sticky notes. It copies every line as written, turns math into LaTeX, and finds the outline of the paper.',
  'Back on your laptop, Gemini Nano titles and files it on this device, with cloud fallback. The document is saved in Firestore, ready to print.',
]
const typeTime = (i: number) => MORE[i].length * 25

describe('How it works when signed in', () => {
  it('opens the walkthrough, not the Library tutorial', () => {
    Element.prototype.scrollIntoView = vi.fn()
    render(<HomeScreen actions={actions} signedIn />)
    fireEvent.click(screen.getByRole('button', { name: 'How it works' }))
    expect(screen.getByRole('dialog', { name: 'How kSnap works' })).toBeTruthy()
  })
})

describe('How it works walkthrough', () => {
  let scroll: ReturnType<typeof vi.fn<() => void>>
  const setup = (reduced = false, coarse = false) => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: (reduced && q.includes('reduced-motion')) || (coarse && q.includes('pointer: coarse')) }))
    render(<HomeScreen actions={actions} walkthroughSeen={seen()} />)
    const trigger = screen.getByRole('button', { name: 'How it works' })
    fireEvent.click(trigger)
    return trigger
  }
  const advance = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
  const active = () => [...document.querySelectorAll('#steps li')].findIndex((l) => l.getAttribute('data-active') === 'true')
  const cont = () => screen.getByRole('button', { name: /^(Click or tab|Tap) to (continue|finish)$/ })
  const typed = () => screen.getByTestId('typewriter-typed').textContent
  const closeBtn = () => screen.getByRole('button', { name: 'Close walkthrough' })
  // First click finishes the text, the second moves on.
  const next = () => {
    fireEvent.click(cont())
    fireEvent.click(cont())
  }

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
  ])('opens on step 1 and scrolls the caption and panel into view (reduced motion %s)', (reduced, behavior) => {
    setup(reduced)
    expect(document.querySelectorAll('#steps li')[0].getAttribute('data-active')).toBe('true')
    expect(scroll).toHaveBeenCalledWith({ block: 'center', behavior })
    const dialog = screen.getByRole('dialog', { name: 'How kSnap works' })
    expect(scroll.mock.contexts[0]).toBe(dialog)
    expect(dialog.contains(document.getElementById('steps'))).toBe(true)
  })

  it('opens with step 1 typing and focus on the continue button', () => {
    setup()
    expect(screen.getByRole('status').textContent).toContain(MORE[0])
    expect(typed()).toBe('')
    expect([...document.querySelectorAll('#steps li')].map((l) => l.getAttribute('data-active'))).toEqual(['true', 'false', 'false'])
    expect(screen.getByTestId('walkthrough-overlay')).toBeTruthy()
    expect(document.activeElement).toBe(cont())
    expect(cont().textContent).toBe('Click or tab to continue')
  })

  it('has no Back, Next or Done buttons', () => {
    setup()
    for (const name of ['Back', 'Next', 'Done']) expect(screen.queryByRole('button', { name })).toBeNull()
  })

  it('puts one shared caption above the panel, outside the cells', () => {
    setup()
    const steps = document.getElementById('steps')!
    const caption = screen.getByRole('status')
    expect(steps.contains(caption)).toBe(false)
    expect(steps.querySelector('[data-testid="typewriter-typed"]')).toBeNull()
    expect(caption.compareDocumentPosition(steps) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(screen.getByRole('dialog', { name: 'How kSnap works' }).contains(caption)).toBe(true)
  })

  it('uses Tap wording on coarse pointers', () => {
    setup(false, true)
    expect(cont().textContent).toBe('Tap to continue')
    next()
    next()
    expect(cont().textContent).toBe('Tap to finish')
  })

  it('Tab continues like a click and Shift+Tab goes back, without moving focus', () => {
    setup()
    const t = fireEvent.keyDown(window, { key: 'Tab' })
    expect(t).toBe(false)
    expect(typed()).toBe(MORE[0])
    fireEvent.keyDown(window, { key: 'Tab' })
    expect(active()).toBe(1)
    const s = fireEvent.keyDown(window, { key: 'Tab', shiftKey: true })
    expect(s).toBe(false)
    expect(active()).toBe(0)
    expect(document.activeElement).toBe(cont())
    for (let k = 0; k < 6; k++) fireEvent.keyDown(window, { key: 'Tab' })
    expect(screen.queryByTestId('walkthrough-overlay')).toBeNull()
  })

  it('leaves Tab alone when the walkthrough is closed', () => {
    setup()
    fireEvent.click(closeBtn())
    expect(fireEvent.keyDown(window, { key: 'Tab' })).toBe(true)
  })

  it('shows the caption as plain big text, not in a card', () => {
    setup()
    const c = screen.getByTestId('walkthrough-caption')
    expect(c.className).not.toMatch(/bg-card|border|rounded|shadow|(^|\s)p[xy]?-/)
    expect(c.className).toContain('text-[1.5rem]')
    expect(c.className).toContain('md:text-[1.875rem]')
  })

  it('shows the continue control as plain text, not a pill', () => {
    setup()
    expect(cont().className).not.toMatch(/rounded-full|border|bg-/)
  })

  it('highlights the active cell inset without changing its size', () => {
    setup()
    const on = document.querySelectorAll('#steps li')[0].className
    expect(on).toContain('ring-inset')
    expect(on).not.toMatch(/scale-|outline|ring-offset|ring-8/)
    const base = (c: string) => c.match(/(^|\s)(md:)?(first:|last:)?p[xy l r]?-\S+/g)!.join('|')
    const off = document.querySelectorAll('#steps li')[1].className
    expect(base(on)).toBe(base(off))
  })

  it('keeps the panel the same size on every step', () => {
    setup()
    const steps = document.getElementById('steps')!
    const cls = steps.className
    const texts = () => [...steps.querySelectorAll('li p')].map((p) => p.textContent)
    const before = texts()
    next()
    next()
    expect(active()).toBe(2)
    expect(steps.className).toBe(cls)
    expect(texts()).toEqual(before)
  })

  it('first click finishes the text, the next click moves on', () => {
    setup()
    advance(500)
    expect(typed()!.length).toBeLessThan(MORE[0].length)
    fireEvent.click(cont())
    expect(typed()).toBe(MORE[0])
    expect(active()).toBe(0)
    fireEvent.click(cont())
    expect(active()).toBe(1)
    expect(typed()).toBe('')
  })

  it('a click after the text typed on its own moves on', () => {
    setup()
    advance(typeTime(0))
    expect(typed()).toBe(MORE[0])
    fireEvent.click(cont())
    expect(active()).toBe(1)
  })

  it('never advances by itself', () => {
    setup()
    advance(typeTime(0) + 20000)
    expect(active()).toBe(0)
  })

  it('last step says Click or tab to finish and a click on the finished text closes', () => {
    setup()
    next()
    next()
    expect(active()).toBe(2)
    expect(cont().textContent).toBe('Click or tab to finish')
    fireEvent.click(cont())
    expect(typed()).toBe(MORE[2])
    expect(screen.getByTestId('walkthrough-overlay')).toBeTruthy()
    fireEvent.click(cont())
    expect(screen.queryByTestId('walkthrough-overlay')).toBeNull()
  })

  it('keeps the same button node across steps', () => {
    setup()
    const b = cont()
    next()
    expect(cont()).toBe(b)
    expect(document.activeElement).toBe(b)
    next()
    expect(cont()).toBe(b)
    expect(b.textContent).toBe('Click or tab to finish')
  })

  it('arrows: right continues like a click, left goes back, clamped at step 1', () => {
    setup()
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(active()).toBe(0)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(typed()).toBe(MORE[0])
    expect(active()).toBe(0)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(active()).toBe(1)
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(active()).toBe(0)
    expect(typed()).toBe('')
  })

  it('clicking the blurred overlay or the page area continues, not closes', () => {
    setup()
    fireEvent.click(screen.getByTestId('walkthrough-overlay'))
    expect(typed()).toBe(MORE[0])
    fireEvent.click(screen.getByTestId('walkthrough-overlay'))
    expect(active()).toBe(1)
    expect(screen.getByTestId('walkthrough-overlay')).toBeTruthy()
    fireEvent.click(document.querySelectorAll('#steps li')[1])
    expect(typed()).toBe(MORE[1])
  })

  it('a click on the continue button counts once', () => {
    setup()
    fireEvent.click(cont())
    expect(typed()).toBe(MORE[0])
    expect(active()).toBe(0)
  })

  it.each([
    ['Escape', () => fireEvent.keyDown(window, { key: 'Escape' })],
    ['Close', () => fireEvent.click(closeBtn())],
    ['the last click', () => {
      for (let k = 0; k < 3; k++) next()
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
    fireEvent.click(closeBtn())
    advance(10000)
    expect(screen.queryByTestId('walkthrough-overlay')).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('makes header, hero and bottom bar inert while walking, not the content wrapper', () => {
    setup()
    const parts = () => [document.querySelector('header')!, screen.getByTestId('home-hero'), screen.getByTestId('home-bottom-bar')]
    for (const el of parts()) expect(el.hasAttribute('inert')).toBe(true)
    expect(screen.getByTestId('home-content').hasAttribute('inert')).toBe(false)
    fireEvent.click(closeBtn())
    for (const el of parts()) expect(el.hasAttribute('inert')).toBe(false)
  })

  it('reduced motion shows the text at once and the first click goes to the next step', () => {
    setup(true)
    expect(typed()).toBe(MORE[0])
    advance(10000)
    expect(active()).toBe(0)
    fireEvent.click(cont())
    expect(active()).toBe(1)
    expect(typed()).toBe(MORE[1])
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

  it.each([0, 1, 2])('the continue button describes itself with the full explanation on step %i', (i) => {
    setup()
    for (let k = 0; k < i; k++) next()
    const el = document.getElementById(cont().getAttribute('aria-describedby')!)
    expect(el!.textContent).toBe(MORE[i])
  })

  it('is a named modal dialog holding the controls only while walking', () => {
    setup()
    const d = screen.getByRole('dialog', { name: 'How kSnap works' })
    expect(d.getAttribute('aria-modal')).toBe('true')
    expect(d.contains(cont())).toBe(true)
    expect(d.contains(closeBtn())).toBe(true)
    fireEvent.click(closeBtn())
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
    render(<HomeScreen actions={actions} walkthroughSeen={seen()} />)
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign in' })[0])
    expect(screen.getByRole('button', { name: 'How it works', hidden: true }).closest('[inert]')).not.toBeNull()
  })

  describe('signed in', () => {
    it('swaps Sign in and Get started for Open library', () => {
      const open = vi.fn()
      render(<HomeScreen actions={actions} signedIn onOpenLibrary={open} />)
      expect(screen.queryByRole('button', { name: 'Sign in' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Get started' })).toBeNull()
      const btns = screen.getAllByRole('button', { name: 'Open library' })
      expect(btns).toHaveLength(3)
      expect(screen.queryByRole('dialog', { name: 'Sign in to kSnap' })).toBeNull()
    })
    it('keeps How it works', () => {
      render(<HomeScreen actions={actions} signedIn />)
      fireEvent.click(screen.getByRole('button', { name: 'How it works' }))
      expect(screen.getByRole('dialog', { name: 'How kSnap works' })).toBeTruthy()
    })
  })

  it('links the header logo home', () => {
    render(<HomeScreen actions={actions} />)
    expect(screen.getByRole('link', { name: 'kSnap, home' }).getAttribute('href')).toBe('/')
  })
})

describe('Continue at the end of the walkthrough', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.useFakeTimers()
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('reduced-motion') }))
    Element.prototype.scrollIntoView = vi.fn()
  })
  afterEach(() => {
    cleanup()
    localStorage.clear()
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })
  const dialog = () => screen.queryByRole('dialog', { name: 'How kSnap works' })
  const skip = () => screen.queryByRole('button', { name: 'Close walkthrough' })
  const finish = () => { for (let i = 0; i < 3; i++) fireEvent.keyDown(window, { key: 'ArrowRight' }) }
  const escape = () => fireEvent.keyDown(window, { key: 'Escape' })
  const openLib = (i = 0) => fireEvent.click(screen.getAllByRole('button', { name: 'Open library' })[i])

  it.each([0, 1, 2])('first Open library (button %i) plays How it works with no Skip', (i) => {
    render(<HomeScreen actions={actions} signedIn onOpenLibrary={vi.fn()} />)
    openLib(i)
    expect(dialog()).toBeTruthy()
    expect(skip()).toBeNull()
  })

  it('Escape during it stays on Home and does not open the library; Open library plays it again', () => {
    const onOpenLibrary = vi.fn()
    render(<HomeScreen actions={actions} signedIn onOpenLibrary={onOpenLibrary} />)
    openLib()
    escape()
    expect(dialog()).toBeNull()
    expect(onOpenLibrary).not.toHaveBeenCalled()
    openLib()
    expect(dialog()).toBeTruthy()
    expect(onOpenLibrary).not.toHaveBeenCalled()
  })

  it.each([
    ['the last click', finish],
    ['Continue', () => {
      for (let i = 0; i < 2; i++) fireEvent.keyDown(window, { key: 'ArrowRight' })
      fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    }],
  ] as const)('finishing it with %s opens the library once, and later Open library goes straight there', (_, done) => {
    const onOpenLibrary = vi.fn()
    render(<HomeScreen actions={actions} signedIn onOpenLibrary={onOpenLibrary} />)
    openLib()
    done()
    expect(dialog()).toBeNull()
    expect(onOpenLibrary).toHaveBeenCalledTimes(1)
    openLib()
    expect(dialog()).toBeNull()
    expect(onOpenLibrary).toHaveBeenCalledTimes(2)
  })

  it.each(['Get started', 'Sign in'])('signed out, %s plays How it works without Skip; finishing opens the sign-in card', (name) => {
    render(<HomeScreen actions={actions} />)
    fireEvent.click(screen.getAllByRole('button', { name })[0])
    expect(dialog()).toBeTruthy()
    expect(skip()).toBeNull()
    expect(screen.queryByRole('dialog', { name: 'Sign in to kSnap' })).toBeNull()
    finish()
    expect(screen.getByRole('dialog', { name: 'Sign in to kSnap' })).toBeTruthy()
  })

  it('the How it works button keeps Skip, and a skipped viewing does not count', () => {
    const onOpenLibrary = vi.fn()
    render(<HomeScreen actions={actions} signedIn onOpenLibrary={onOpenLibrary} />)
    fireEvent.click(screen.getByRole('button', { name: 'How it works' }))
    fireEvent.click(skip()!)
    expect(onOpenLibrary).not.toHaveBeenCalled()
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'How it works' }))
    openLib()
    expect(dialog()).toBeTruthy()
    expect(onOpenLibrary).not.toHaveBeenCalled()
  })

  it('a finished viewing from the How it works button counts', () => {
    const onOpenLibrary = vi.fn()
    render(<HomeScreen actions={actions} signedIn onOpenLibrary={onOpenLibrary} />)
    fireEvent.click(screen.getByRole('button', { name: 'How it works' }))
    finish()
    expect(onOpenLibrary).not.toHaveBeenCalled()
    openLib()
    expect(dialog()).toBeNull()
    expect(onOpenLibrary).toHaveBeenCalledTimes(1)
  })

  const toLast = (props: { signedIn?: boolean; onOpenLibrary?: () => void }) => {
    render(<HomeScreen actions={actions} {...props} />)
    fireEvent.click(screen.getByRole('button', { name: 'How it works' }))
    // Reduced motion types instantly, so each key moves one step.
    for (let i = 0; i < 2; i++) fireEvent.keyDown(window, { key: 'ArrowRight' })
  }

  it('is absent before the last step', () => {
    render(<HomeScreen actions={actions} />)
    fireEvent.click(screen.getByRole('button', { name: 'How it works' }))
    expect(screen.queryByRole('button', { name: 'Continue' })).toBeNull()
  })

  it('signed in: appears on the last step, takes focus, and opens the library', () => {
    const onOpenLibrary = vi.fn()
    toLast({ signedIn: true, onOpenLibrary })
    const btn = screen.getByRole('button', { name: 'Continue' })
    expect(document.activeElement).toBe(btn)
    fireEvent.click(btn)
    expect(onOpenLibrary).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole('dialog', { name: 'How kSnap works' })).toBeNull()
  })

  it('signed out: closes the walkthrough and opens the sign-in card', () => {
    toLast({})
    fireEvent.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.queryByRole('dialog', { name: 'How kSnap works' })).toBeNull()
    expect(screen.getByTestId('home-content').hasAttribute('inert')).toBe(true)
  })
})
