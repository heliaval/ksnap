import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import Board from './Board'
import { groups } from './Index'

afterEach(cleanup)
const frames = () => Array.from(document.querySelectorAll('iframe'))
const total = groups.flatMap((g) => g.links).length

describe('wireframe board', () => {
  it('shows one embedded iframe per index entry in Laptop mode', () => {
    render(<MemoryRouter><Board /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Laptop' }))
    expect(frames()).toHaveLength(total)
    expect(frames().every((f) => f.getAttribute('src')!.includes('embed=1'))).toBe(true)
  })
  it('shows only the phone subset in Phone mode', () => {
    render(<MemoryRouter><Board /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Phone' }))
    expect(frames()).toHaveLength(8)
    expect(frames().every((f) => f.getAttribute('src')!.includes('embed=1'))).toBe(true)
  })
  it('includes the sticky note frame', () => {
    render(<MemoryRouter><Board /></MemoryRouter>)
    fireEvent.click(screen.getByRole('button', { name: 'Phone' }))
    expect(frames().some((f) => f.getAttribute('src')!.includes('state=sticky'))).toBe(true)
  })
})
