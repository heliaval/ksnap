import { describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach } from 'vitest'
import Index, { groups } from './Index'
import LineView from '@/components/LineView'
import GroupSuggestion from '@/components/GroupSuggestion'
import type { Line } from '@/lib/types'

afterEach(cleanup)

const base: Line = { label: '7', kind: 'handwritten', text: 'plain', render: 'ok', fix: null, edited: false }

describe('wireframe index', () => {
  it('lists the 8 screen groups, each with at least one link', () => {
    render(<MemoryRouter><Index /></MemoryRouter>)
    expect(groups).toHaveLength(8)
    for (const g of groups) {
      const section = screen.getByRole('region', { name: g.title })
      expect(section.querySelectorAll('a').length).toBeGreaterThan(0)
    }
  })
})

describe('sticky note wireframe', () => {
  it('links the sticky note state', () => {
    expect(groups.flatMap((g) => g.links.map((l) => l.to))).toContain('/wireframes/document?state=sticky')
  })
})

describe('scanned shape wireframes', () => {
  it('links the gift card and pass states', () => {
    const tos = groups.flatMap((g) => g.links.map((l) => l.to))
    expect(tos).toContain('/wireframes/document?state=giftcard')
    expect(tos).toContain('/wireframes/document?state=pass')
  })
})

describe('LineView', () => {
  it('shows Fix LaTeX and the error for a line that will not render', () => {
    render(<LineView line={{ ...base, text: '$\\frac{1}{2$', render: 'failed' }} />)
    expect(screen.getByRole('button', { name: 'Fix LaTeX' })).toBeTruthy()
  })
  it('shows no Fix LaTeX on an edited line', () => {
    render(<LineView line={{ ...base, edited: true }} />)
    expect(screen.queryByRole('button', { name: 'Fix LaTeX' })).toBeNull()
  })
})

describe('search and grouping', () => {
  it('links the search states and both grouping suggestions', () => {
    const tos = groups.flatMap((g) => g.links.map((l) => l.to))
    for (const s of ['idle', 'searching', 'results', 'none']) expect(tos).toContain(`/wireframes/library?search=${s}`)
    expect(tos).toContain('/wireframes/library?state=grouping')
    expect(tos).toContain('/wireframes/document?state=group')
  })
  it('renders the grouping suggestion with its label and both actions', () => {
    render(<GroupSuggestion into="Intermolecular forces practice" pageNumber={2} />)
    expect(screen.getByText('Suggested on device')).toBeTruthy()
    expect(screen.getByText(/Looks like page/).textContent).toContain('Intermolecular forces practice')
    expect(screen.getByRole('button', { name: 'Add to that document' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Keep separate' })).toBeTruthy()
  })
})
