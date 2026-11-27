import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import DocRow, { relativeTime } from './DocRow'
import type { Doc } from '@/lib/types'

const now = new Date('2026-11-26T12:00:00Z')
const at = (ms: number) => new Date(now.getTime() - ms)

describe('relativeTime', () => {
  it('says just now under a minute', () => expect(relativeTime(at(30_000), now)).toBe('just now'))
  it('uses minutes under an hour', () => expect(relativeTime(at(5 * 60_000), now)).toBe('5 minutes ago'))
  it('uses hours under a day', () => expect(relativeTime(at(3 * 3600_000), now)).toBe('3 hours ago'))
  it('uses days after that', () => expect(relativeTime(at(2 * 86400_000), now)).toBe('2 days ago'))
})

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
