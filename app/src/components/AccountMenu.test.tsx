import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import AccountMenu, { initials, type Account } from './AccountMenu'
import AppHeader from './AppHeader'
import LibraryScreen from '@/screens/LibraryScreen'
import DocumentScreen from '@/screens/DocumentScreen'
import { docs, scenarios } from '@/fixtures'

const account = (over: Partial<Account> = {}): Account => ({ name: 'Albert Bell', email: 'albert@example.com', photoURL: null, onSignOut: vi.fn(), ...over })
const show = (a: Account, at = '/docs') => render(
  <MemoryRouter initialEntries={[at]}>
    <Routes>
      <Route path="/" element={<p>home page</p>} />
      <Route path="*" element={<AccountMenu account={a} />} />
    </Routes>
  </MemoryRouter>,
)

// jsdom never loads images; this stand-in loads or fails on demand so Avatar can decide image vs initials.
function stubImage(outcome: 'load' | 'error') {
  class Img {
    onload: (() => void) | null = null
    onerror: (() => void) | null = null
    referrerPolicy = ''
    set src(_: string) { setTimeout(() => (outcome === 'load' ? this.onload : this.onerror)?.(), 0) }
  }
  vi.stubGlobal('Image', Img)
}

beforeEach(() => { vi.unstubAllGlobals(); vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} }) }) // the ticket card in the library fixtures needs it
afterEach(cleanup)

describe('initials', () => {
  it('uses the first letters of the first two words of the name', () => {
    expect(initials('Albert Bell', null)).toBe('AB')
    expect(initials('albert bell smith', 'x@y.com')).toBe('AB')
    expect(initials('Zoe', null)).toBe('Z')
  })
  it('falls back to the email, then a question mark', () => {
    expect(initials(null, 'zoe@x.com')).toBe('Z')
    expect(initials('  ', 'zoe@x.com')).toBe('Z')
    expect(initials(null, null)).toBe('?')
  })
})

describe('AccountMenu', () => {
  it('shows initials with no photo, on a trigger named Account menu', () => {
    show(account())
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeTruthy()
    expect(screen.getByText('AB')).toBeTruthy()
  })
  it('loads the photo without a referrer', async () => {
    stubImage('load')
    show(account({ photoURL: 'https://lh3.googleusercontent.com/a/me' }))
    const img = await waitFor(() => { const i = document.querySelector('img'); if (!i) throw new Error('no img'); return i })
    expect(img.getAttribute('referrerpolicy')).toBe('no-referrer')
    expect(img.getAttribute('src')).toBe('https://lh3.googleusercontent.com/a/me')
  })
  it('falls back to initials when the photo fails', async () => {
    stubImage('error')
    show(account({ photoURL: 'https://lh3.googleusercontent.com/a/broken' }))
    await waitFor(() => screen.getByText('AB'))
    expect(document.querySelector('img')).toBeNull()
  })
  it('opens with name, email, Home and Sign out', async () => {
    show(account())
    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }))
    await waitFor(() => screen.getByRole('menuitem', { name: 'Sign out' }))
    expect(screen.getByText('Albert Bell')).toBeTruthy()
    expect(screen.getByText('albert@example.com')).toBeTruthy()
    expect(screen.getByRole('menuitem', { name: 'Home' })).toBeTruthy()
  })
  it('has no Tutorial item', async () => {
    show(account())
    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }))
    await screen.findByRole('menuitem', { name: 'Home' })
    expect(screen.queryByRole('menuitem', { name: 'Tutorial' })).toBeNull()
  })
  it('signs out once', async () => {
    const a = account()
    show(a)
    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sign out' }))
    expect(a.onSignOut).toHaveBeenCalledTimes(1)
  })
  it('Home goes to /', async () => {
    show(account())
    fireEvent.click(screen.getByRole('button', { name: 'Account menu' }))
    fireEvent.click(await screen.findByRole('menuitem', { name: 'Home' }))
    await waitFor(() => screen.getByText('home page'))
  })
})

describe('header and screens', () => {
  it('AppHeader has no New document or Sign out button, and no avatar without an account', () => {
    render(<MemoryRouter><AppHeader /></MemoryRouter>)
    expect(screen.queryByRole('button', { name: /New document/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Account menu' })).toBeNull()
  })
  it('AppHeader puts the avatar after its children', () => {
    render(<MemoryRouter><AppHeader account={account()}><button>Export</button></AppHeader></MemoryRouter>)
    const buttons = screen.getAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)
    expect(buttons).toEqual(['Export', 'Account menu'])
  })
  it('Library has the avatar, no header New document or Sign out, and no phone New document bar', () => {
    render(<MemoryRouter><LibraryScreen docs={docs} account={account()} /></MemoryRouter>)
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: /New document/ })).toBeNull()
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull()
  })
  it('Document header keeps Add page, avatar rightmost; Preview print and Export lead, Details ends the row', () => {
    const sc = scenarios.done
    render(<MemoryRouter><DocumentScreen doc={sc.doc} pages={sc.pages} photos={sc.photos} device="unavailable" account={account()} /></MemoryRouter>)
    const header = screen.getAllByRole('banner')[0]
    const labels = Array.from(header.querySelectorAll('button')).map((b) => b.getAttribute('aria-label') ?? b.textContent?.trim())
    expect(labels).toEqual(['Add page', 'Account menu'])
    const row = screen.getByRole('button', { name: 'Details' }).parentElement!
    const rowLabels = Array.from(row.querySelectorAll('button')).map((b) => b.textContent?.trim())
    expect(rowLabels.slice(-3)).toEqual(['Preview print', 'Export', 'Details'])
  })
})
