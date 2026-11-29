import { afterEach, describe, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import DebugStrip from './DebugStrip'

afterEach(() => { cleanup(); localStorage.clear() })

describe('DebugStrip', () => {
  it('renders nothing without a device token', () => {
    const { container } = render(<DebugStrip />)
    expect(container.firstChild).toBeNull()
  })
  it('is a closed details with the token and Copy inside', () => {
    localStorage.setItem('ksnap-appcheck-debug', 'tok-123')
    render(<DebugStrip />)
    const d = document.querySelector('details')!
    expect(d.open).toBe(false)
    expect(d.querySelector('summary')!.textContent).toBe('This device needs App Check registration')
    expect(d.textContent).toContain('tok-123')
    expect(d.contains(screen.getByRole('button', { name: 'Copy', hidden: true }))).toBe(true)
  })
})
