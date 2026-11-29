import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'

const asset = vi.hoisted(() => ({ url: undefined as string | undefined }))
vi.mock('@/components/tutorial/assets', () => ({ tutorialAsset: () => asset.url }))
import SampleNote from './SampleNote'

afterEach(() => { cleanup(); asset.url = undefined })

describe('SampleNote', () => {
  it('arrive shows the note and the Sample caption, no labels', () => {
    render(<SampleNote phase="arrive" />)
    expect(screen.getByText('Sample')).toBeTruthy()
    expect(screen.queryByText('Read in cloud')).toBeNull()
  })
  it('read shows the cloud label and the canned lines', () => {
    render(<SampleNote phase="read" />)
    expect(screen.getByText('Read in cloud')).toBeTruthy()
    expect(screen.getAllByText('Milk, eggs, rice')).toHaveLength(2)
  })
  it('filed adds the title, tags and device label', () => {
    render(<SampleNote phase="filed" />)
    expect(screen.getByText('Grocery list')).toBeTruthy()
    expect(screen.getByText('Filed on device')).toBeTruthy()
  })
  it('open adds a decorative Open button', () => {
    render(<SampleNote phase="open" />)
    const b = screen.getByText('Open', { selector: 'button'})
    expect(b.closest('button')!.getAttribute('tabindex')).toBe('-1')
  })
  it('renders the dropped artwork when present, else the placeholder', () => {
    const { container, unmount } = render(<SampleNote phase="arrive" />)
    expect(screen.getByTestId('note-placeholder')).toBeTruthy()
    unmount()
    asset.url = '/x.svg'
    const r = render(<SampleNote phase="arrive" />)
    expect(r.container.querySelector('img')).toBeTruthy()
    expect(container).toBeTruthy()
  })
})
