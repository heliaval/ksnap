import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import PaperObjects from './PaperObjects'
import type { Doc } from '@/lib/types'

const mk = (id: string, title: string, extra: Partial<Doc> = {}): Doc => ({ id, title, subject: 'Notes', titleUserSet: false, titleSource: 'device', pageCount: 1, tags: [], updatedAt: new Date('2026-11-22T15:00:00'), ...extra })
const show = (docs: Doc[]) => render(<MemoryRouter><PaperObjects docs={docs} /></MemoryRouter>)

afterEach(() => { cleanup(); vi.unstubAllGlobals() })

describe('PaperObjects', () => {
  it('shows the 7 newest documents as links, newest first', () => {
    const docs = Array.from({ length: 9 }, (_, i) => mk(`d${i}`, `Doc ${i}`))
    show(docs)
    const links = screen.getAllByRole('link')
    expect(links).toHaveLength(7)
    expect(links[0].getAttribute('href')).toBe('/docs/d0')
    expect(links[0].getAttribute('aria-label')).toBe('Open Doc 0')
  })
  it('a gift card never shows its number', () => {
    const { container } = show([mk('g', 'Store card 1234 5678 9012 3456', { docTypeUser: 'gift_card' })])
    expect(container.querySelector('[data-shape="gift_card"]')).toBeTruthy()
    expect(container.innerHTML).not.toMatch(/1234|5678|9012/)
  })
  it('the shape follows the subject when the user chose none', () => {
    const { container } = show([mk('r', 'Greenway', { subject: 'Receipt' })])
    expect(container.querySelector('[data-shape="receipt"]')).toBeTruthy()
  })
  it('an empty library shows three decorative samples with no links', () => {
    const { container } = show([])
    expect(screen.queryAllByRole('link')).toHaveLength(0)
    const root = container.querySelector('[aria-hidden="true"]')!
    expect(root.querySelectorAll('[data-shape]')).toHaveLength(3)
  })
  it('coarse pointers get no parallax', () => {
    vi.stubGlobal('matchMedia', (q: string) => ({ matches: q.includes('coarse'), media: q, addEventListener() {}, removeEventListener() {} }))
    const { container } = show([mk('a', 'A'), mk('b', 'B')])
    const before = Array.from(container.querySelectorAll<HTMLElement>('[data-layer]')).map((e) => e.style.transform)
    fireEvent.pointerMove(window, { clientX: 5, clientY: 5 })
    const after = Array.from(container.querySelectorAll<HTMLElement>('[data-layer]')).map((e) => e.style.transform)
    expect(after).toEqual(before)
    expect(after.length).toBe(2)
  })
})
