import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import DocRow from './DocRow'
import type { Doc } from '@/lib/types'

const now = new Date('2026-11-26T12:00:00Z')

describe('DocRow title', () => {
  const doc = { id: 'a', title: '', subject: '', titleUserSet: false, titleSource: null, pageCount: 1, tags: [], updatedAt: now } as Doc
  const show = (d: Partial<Doc>) => render(<MemoryRouter><DocRow doc={{ ...doc, ...d }} /></MemoryRouter>)
  afterEach(cleanup)
  it('says Filing… while a snapped document has no title yet', () => {
    show({})
    expect(screen.getByText('Filing…')).toBeTruthy()
  })
  it('says Untitled for an empty document', () => {
    show({ pageCount: 0 })
    expect(screen.getByText('Untitled')).toBeTruthy()
  })
  it('says Untitled once filing has run', () => {
    show({ titleSource: 'device' })
    expect(screen.getByText('Untitled')).toBeTruthy()
  })
})

describe('DocRow picture', () => {
  const base = { id: 'a', title: 'Lease', subject: 'Rental', titleUserSet: false, titleSource: 'device', pageCount: 2, tags: ['rent', 'flat'], updatedAt: now } as Doc
  const show = (d: Partial<Doc>, why?: string) => render(<MemoryRouter><DocRow doc={{ ...base, ...d }} why={why} /></MemoryRouter>)
  afterEach(cleanup)
  it('shows the stored thumbnail as a decorative lazy image', () => {
    const { container } = show({ thumb: 'data:image/jpeg;base64,AAAA' })
    const img = container.querySelector('img')!
    expect(img.getAttribute('src')).toBe('data:image/jpeg;base64,AAAA')
    expect(img.getAttribute('alt')).toBe('')
    expect(img.getAttribute('loading')).toBe('lazy')
  })
  it('shows a quiet placeholder without a thumbnail', () => {
    const { container } = show({})
    expect(screen.getByTestId('thumb-empty')).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
  })
  it('shows a sticky note as a square cropped thumbnail named Sticky note', () => {
    const { container } = show({ docType: 'sticky_note', subject: 'Lecture notes', thumb: 'data:image/jpeg;base64,AAAA' })
    expect(container.querySelector('img')!.className).toContain('object-cover')
    expect(container.querySelector('img')!.parentElement!.className).toContain('size-14')
    expect(screen.getByText('Sticky note')).toBeTruthy()
    expect(screen.queryByText('Lecture notes')).toBeNull()
  })
  it('masks a gift card even when it has a thumbnail', () => {
    const { container } = show({ docTypeUser: 'gift_card', thumb: 'data:image/jpeg;base64,AAAA' })
    expect(screen.getByTestId('thumb-masked')).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
  })
  it('masks a gift card typed by the read, with a neutral subject', () => {
    const { container } = show({ docType: 'gift_card', subject: 'Store card', thumb: 'data:image/jpeg;base64,AAAA' })
    expect(screen.getByTestId('thumb-masked')).toBeTruthy()
    expect(container.querySelector('img')).toBeNull()
  })
  it('masks a gift card detected from the subject', () => {
    show({ subject: 'Gift card from Aunt May', thumb: 'data:image/jpeg;base64,AAAA' })
    expect(screen.getByTestId('thumb-masked')).toBeTruthy()
  })
  it('lets an explicit type override a gift card subject', () => {
    show({ subject: 'Gift card', docTypeUser: 'receipt' })
    expect(screen.getByTestId('thumb-empty')).toBeTruthy()
  })
  it('renders no tag chips but keeps the why-it-matched line', () => {
    show({}, 'Mentions the deposit')
    expect(screen.queryByText('rent')).toBeNull()
    expect(screen.getByText('Mentions the deposit')).toBeTruthy()
  })
})
