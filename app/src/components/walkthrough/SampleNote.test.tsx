import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

vi.mock('@/components/tutorial/assets', () => ({ tutorialAsset: (name: string) => `/assets/${name}` }))
import SampleNote from './SampleNote'
import { READ_LINES } from '@/lib/tutorialSample'

afterEach(cleanup)

describe('SampleNote', () => {
  it('arrive shows the photo card, skeleton lines and no labels', () => {
    render(<SampleNote phase="arrive" />)
    expect(screen.getByText('Sample')).toBeTruthy()
    expect(screen.queryByText('Read in cloud')).toBeNull()
    expect(screen.queryByText(READ_LINES[0])).toBeNull()
  })
  it('read renders all seven lines and the cloud label', () => {
    render(<SampleNote phase="read" />)
    for (const l of READ_LINES) expect(screen.getByText(l)).toBeTruthy()
    expect(screen.getByText('Read in cloud')).toBeTruthy()
  })
  it('filed shows the title, tags and device label', () => {
    render(<SampleNote phase="filed" />)
    expect(screen.getByText('Integral equation')).toBeTruthy()
    expect(screen.getByText('math')).toBeTruthy()
    expect(screen.getByText('calculus')).toBeTruthy()
    expect(screen.getByText('Filed on device')).toBeTruthy()
  })
  it('open adds a decorative Open button', () => {
    render(<SampleNote phase="open" />)
    const b = screen.getByText('Open', { selector: 'button' })
    expect(b.getAttribute('tabindex')).toBe('-1')
  })
  it('the photo is the sticky-note.jpg asset', () => {
    const { container } = render(<SampleNote phase="arrive" />)
    expect(container.querySelector('img')!.getAttribute('src')).toBe('/assets/sticky-note.jpg')
  })
  it('drop stays hidden without a + to fly into', () => {
    render(<SampleNote phase="drop" />)
    expect((screen.getByTestId('note-drop') as HTMLImageElement).hidden).toBe(true)
  })
  it('drop renders an aria-hidden photo and no hand or pointer', () => {
    const add = document.body.appendChild(Object.assign(document.createElement('button'), { type: 'button' }))
    add.dataset.walk = 'add'
    render(<SampleNote phase="drop" />)
    const img = screen.getByTestId('note-drop')
    expect(img.getAttribute('aria-hidden')).toBe('true')
    expect(img.getAttribute('src')).toBe('/assets/sticky-note.jpg')
    add.remove()
  })
})
