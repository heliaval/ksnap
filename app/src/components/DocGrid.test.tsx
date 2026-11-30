import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import DocGrid from './DocGrid'
import type { Doc } from '@/lib/types'

const mk = (id: string, title: string, extra: Partial<Doc> = {}): Doc => ({ id, title, subject: 'x', titleUserSet: false, titleSource: 'device', pageCount: 2, tags: ['food', 'tagchip'], updatedAt: new Date('2026-11-22T15:00:00'), ...extra })
const show = (docs: Doc[], below: (id: string) => React.ReactNode = () => undefined) =>
  render(<MemoryRouter><DocGrid docs={docs} below={below} /></MemoryRouter>)
const shape = (s: string) => document.querySelector(`[data-shape="${s}"]`)!

beforeAll(() => { vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} }) })
afterEach(cleanup)

describe('DocGrid', () => {
  it('a ticket spans two columns and shows its picture', () => {
    show([mk('t', 'Harbor Line day pass', { docTypeUser: 'ticket_or_pass', thumb: 'data:image/jpeg;base64,AA', fields: { Date: 'Dec 6' } })])
    expect(shape('ticket_or_pass').className).toContain('lg:col-span-2')
    expect(shape('ticket_or_pass').querySelector('img')).toBeTruthy()
  })
  it('other types get their own shape and no tag chips', () => {
    show([mk('r', 'Corner Cafe', { docTypeUser: 'receipt', thumb: 'data:image/jpeg;base64,AA' }), mk('s', 'Note', { docTypeUser: 'sticky_note' }), mk('h', 'Chem', { docTypeUser: 'homework' })])
    for (const s of ['receipt', 'sticky_note', 'homework']) expect(shape(s)).toBeTruthy()
    expect(screen.queryByText('tagchip')).toBeNull()
  })
  it('a gift card never shows its photo or a long digit run', () => {
    show([mk('g', 'Card 4111 1111 1111 1111', { docTypeUser: 'gift_card', thumb: 'data:image/jpeg;base64,AA' })])
    const card = shape('gift_card')
    expect(card.querySelector('img')).toBeNull()
    expect(card.textContent).not.toMatch(/\d{4}/)
    expect(screen.getByTestId('thumb-masked')).toBeTruthy()
  })
  it('each card links to its document', () => {
    show([mk('a', 'Alpha'), mk('b', 'Beta')])
    expect(screen.getByRole('link', { name: 'Open Alpha' }).getAttribute('href')).toBe('/docs/a')
    expect(screen.getByRole('link', { name: 'Open Beta' }).getAttribute('href')).toBe('/docs/b')
  })
  it('a suggestion sits outside the link and widens the card', () => {
    show([mk('a', 'Alpha')], () => <p>Suggest here</p>)
    const note = screen.getByText('Suggest here')
    expect(note.closest('a')).toBeNull()
    expect(document.querySelector('[data-shape]')!.contains(note)).toBe(true)
    expect(document.querySelector('[data-shape]')!.className).toContain('lg:col-span-2')
  })
  it('no documents: three inert sample cards without links', () => {
    show([])
    expect(document.querySelectorAll('[data-shape]')).toHaveLength(3)
    expect(document.querySelector('[data-shape]')!.closest('[inert]')).toBeTruthy()
    expect(screen.queryAllByRole('link')).toHaveLength(0)
    expect(screen.getAllByText('Sample').length).toBe(3)
  })
  it('cards are clean surfaces: no border, whole picture, no picture border', () => {
    show([mk('h', 'Chem', { docTypeUser: 'homework', thumb: 'data:image/jpeg;base64,AA' })])
    const card = screen.getByRole('link', { name: 'Open Chem' })
    expect(card.className).not.toMatch(/(^|\s)border/)
    const img = card.querySelector('img')!
    expect(img.className).toContain('object-contain')
    expect(img.className).not.toMatch(/border/)
    expect(card.querySelector('[data-cursor-light]')).toBeTruthy()
  })
  it('the label follows the cloud type', () => {
    show([mk('t', 'Concert', { subject: 'Other', docType: 'ticket_or_pass' }), mk('r', 'Cafe', { subject: 'Other', docType: 'receipt' })])
    expect(shape('ticket_or_pass')).toBeTruthy()
    expect(shape('receipt').textContent).toContain('Receipt')
    expect(shape('ticket_or_pass').textContent).not.toContain('Homework')
  })
  it('paper colour fills the card and ruling shows only without a picture', () => {
    show([mk('a', 'Pink', { docTypeUser: 'homework', paper: { color: 'pink', ruling: 'lined' } }), mk('b', 'Pic', { docTypeUser: 'homework', paper: { ruling: 'lined' }, thumb: 'data:image/jpeg;base64,AA' })])
    expect(screen.getByRole('link', { name: 'Open Pink' }).style.backgroundColor).toBe('rgb(244, 228, 226)')
    expect(screen.getByRole('link', { name: 'Open Pink' }).querySelector('[data-ruling="lined"]')).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Open Pic' }).querySelector('[data-ruling]')).toBeNull()
  })
  it('keeps the ruling behind a text-only sticky note', () => {
    show([mk('note', 'Reminder', { docType: 'sticky_note', searchText: 'Bring the keys', paper: { ruling: 'dotted' } })])
    expect(screen.getByText('Bring the keys').closest('[data-ruling="dotted"]')).toBeTruthy()
  })
})
