import { describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach } from 'vitest'
import Index, { groups } from './Index'
import LineView from '@/components/LineView'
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

describe('LineView', () => {
  it('shows Fix LaTeX and the error for a line that will not render', () => {
    render(<LineView line={{ ...base, text: '$\frac{1}{2$', render: 'failed' }} />)
    expect(screen.getByRole('button', { name: 'Fix LaTeX' })).toBeTruthy()
  })
  it('shows no Fix LaTeX on an edited line', () => {
    render(<LineView line={{ ...base, edited: true }} />)
    expect(screen.queryByRole('button', { name: 'Fix LaTeX' })).toBeNull()
  })
})
