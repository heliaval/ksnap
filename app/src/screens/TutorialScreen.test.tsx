import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import TutorialScreen, { STEPS } from './TutorialScreen'
import Stage from '@/components/tutorial/Stage'
import { tutorialAsset } from '@/components/tutorial/assets'

vi.mock('@/components/tutorial/assets', () => ({ tutorialAsset: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.mocked(tutorialAsset).mockReset()
})

const heading = (name: string) => screen.getByRole('heading', { name })

describe('TutorialScreen', () => {
  it('has six steps and starts on the first', () => {
    expect(STEPS).toHaveLength(6)
    render(<TutorialScreen onDone={vi.fn()} />)
    expect(heading('Snap a page')).toBeTruthy()
    expect(screen.getByText('1 of 6')).toBeTruthy()
  })

  it('Next and Back move between steps', () => {
    render(<TutorialScreen onDone={vi.fn()} />)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(heading('Read in the cloud')).toBeTruthy()
    expect(screen.getByText('2 of 6')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Back' }))
    expect(heading('Snap a page')).toBeTruthy()
  })

  it('arrow keys step and Escape skips once', () => {
    const onDone = vi.fn()
    render(<TutorialScreen onDone={onDone} />)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    expect(heading('Read in the cloud')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    expect(heading('Snap a page')).toBeTruthy()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('ignores arrow keys with a modifier', () => {
    render(<TutorialScreen onDone={vi.fn()} />)
    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyDown(window, { key: 'ArrowLeft', altKey: true })
    expect(heading('Read in the cloud')).toBeTruthy()
  })

  it('Skip calls onDone once', () => {
    const onDone = vi.fn()
    render(<TutorialScreen onDone={onDone} />)
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('the last step reads Open my library and finishes', () => {
    const onDone = vi.fn()
    render(<TutorialScreen onDone={onDone} initialStep={5} />)
    fireEvent.click(screen.getByRole('button', { name: 'Open my library' }))
    expect(onDone).toHaveBeenCalledTimes(1)
  })

  it('Back is disabled on step 1', () => {
    render(<TutorialScreen onDone={vi.fn()} />)
    expect((screen.getByRole('button', { name: 'Back' }) as HTMLButtonElement).disabled).toBe(true)
  })
})

describe('Stage', () => {
  it('shows the asset image when one exists', () => {
    vi.mocked(tutorialAsset).mockReturnValue('/note.svg')
    const { container } = render(<Stage step={0} />)
    expect(container.querySelector('img')?.getAttribute('src')).toBe('/note.svg')
    expect(screen.queryByTestId('note-placeholder')).toBeNull()
  })

  it('falls back to the placeholder note', () => {
    vi.mocked(tutorialAsset).mockReturnValue(undefined)
    render(<Stage step={0} />)
    expect(screen.getByTestId('note-placeholder')).toBeTruthy()
  })

  it.each([0, 1, 2, 3, 4, 5])('renders step %i', (s) => {
    vi.mocked(tutorialAsset).mockReturnValue(undefined)
    render(<Stage step={s} />)
    expect(screen.getByTestId('note-placeholder')).toBeTruthy()
  })
})
