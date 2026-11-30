import { afterEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'

vi.mock('@/components/tutorial/assets', () => ({ tutorialAsset: (name: string) => `/assets/${name}` }))
import SampleNote from './SampleNote'
import { NOTE_QUAD, READ_LINES } from '@/lib/tutorialSample'

const rmMock = vi.hoisted(() => ({ on: false }))
vi.mock('motion/react', async (orig) => ({ ...(await orig<typeof import('motion/react')>()), useReducedMotion: () => rmMock.on }))

afterEach(() => { cleanup(); vi.useRealTimers(); rmMock.on = false })

describe('SampleNote', () => {
  it('arrive shows the photo card, skeleton lines and no labels', () => {
    vi.useFakeTimers()
    render(<SampleNote phase="arrive" />)
    act(() => { vi.advanceTimersByTime(2400) })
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
  it('arrive first shows the untouched photo with the outline, then the flat note face', () => {
    vi.useFakeTimers()
    const { container } = render(<SampleNote phase="arrive" />)
    const c = screen.getByTestId('note-correction')
    expect(c.querySelector('img')!.getAttribute('src')).toBe('/assets/sticky-note-original.jpg')
    expect(c.querySelector('polygon')!.getAttribute('points')).toBe(`${NOTE_QUAD[0]},${NOTE_QUAD[1]} ${NOTE_QUAD[2]},${NOTE_QUAD[3]} ${NOTE_QUAD[4]},${NOTE_QUAD[5]} ${NOTE_QUAD[6]},${NOTE_QUAD[7]}`)
    act(() => { vi.advanceTimersByTime(2400) })
    expect(screen.queryByTestId('note-correction')).toBeNull()
    expect(container.querySelector('img')!.getAttribute('src')).toBe('/assets/sticky-note.jpg')
    expect(screen.getByText('Sample')).toBeTruthy()
  })
  it('read renders the face directly', () => {
    const { container } = render(<SampleNote phase="read" />)
    expect(screen.queryByTestId('note-correction')).toBeNull()
    expect(container.querySelector('img')!.getAttribute('src')).toBe('/assets/sticky-note.jpg')
  })
  it('reduced motion renders the face directly in arrive', () => {
    rmMock.on = true
    render(<SampleNote phase="arrive" />)
    expect(screen.queryByTestId('note-correction')).toBeNull()
    expect(screen.getByText('Sample')).toBeTruthy()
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
    expect(img.getAttribute('src')).toBe('/assets/sticky-note-original.jpg')
    add.remove()
  })
})
