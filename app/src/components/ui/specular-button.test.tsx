import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SpecularButton from './specular-button'

afterEach(cleanup)

describe('SpecularButton', () => {
  it('renders children as a type=button by default', () => {
    render(<SpecularButton>Go</SpecularButton>)
    const button = screen.getByRole('button', { name: 'Go' })
    expect(button.getAttribute('type')).toBe('button')
  })

  it('exposes the button through ref', () => {
    const ref = createRef<HTMLButtonElement>()
    render(<SpecularButton ref={ref}>Go</SpecularButton>)
    expect(ref.current).toBe(screen.getByRole('button', { name: 'Go' }))
  })

  it('forwards onClick and disabled', () => {
    const onClick = vi.fn()
    const { rerender } = render(<SpecularButton onClick={onClick}>Go</SpecularButton>)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledTimes(1)
    rerender(<SpecularButton disabled onClick={onClick}>Go</SpecularButton>)
    expect((screen.getByRole('button') as HTMLButtonElement).disabled).toBe(true)
  })

  it('shows a plain border when WebGL2 is unavailable', () => {
    render(<SpecularButton>Go</SpecularButton>)
    expect(screen.getByRole('button').className).toContain('border-border')
  })

  it('hides the canvas from assistive tech', () => {
    const { container } = render(<SpecularButton>Go</SpecularButton>)
    expect(container.querySelector('canvas')?.getAttribute('aria-hidden')).toBe('true')
  })
})
