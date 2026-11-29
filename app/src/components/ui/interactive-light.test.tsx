import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render } from '@testing-library/react'
import InteractiveLight from './interactive-light'

const media = (matching: string[]) =>
  Object.defineProperty(window, 'matchMedia', { value: (q: string) => ({ matches: matching.some((m) => q.includes(m)) }), configurable: true })

afterEach(cleanup)

describe('InteractiveLight', () => {
  it('renders nothing under reduced motion', () => {
    media(['reduce'])
    expect(render(<InteractiveLight />).container.firstChild).toBeNull()
  })
  it('renders nothing on a coarse pointer', () => {
    media(['coarse'])
    expect(render(<InteractiveLight />).container.firstChild).toBeNull()
  })
  it('renders an aria-hidden, non-interactive wrapper otherwise', () => {
    media([])
    const el = render(<InteractiveLight />).container.firstChild as HTMLElement
    expect(el.getAttribute('aria-hidden')).toBe('true')
    expect(el.className).toContain('pointer-events-none')
  })
})
