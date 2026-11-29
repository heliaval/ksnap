import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import TearTicket from './tear-ticket'

beforeAll(() => {
  vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} })
})
afterEach(cleanup)

describe('TearTicket', () => {
  it('fires onTear when Enter is pressed on the stub', () => {
    const onTear = vi.fn()
    render(<TearTicket onTear={onTear}>Body</TearTicket>)
    fireEvent.keyDown(screen.getByRole('button', { name: 'Tear off the stub' }), { key: 'Enter' })
    expect(onTear).toHaveBeenCalledTimes(1)
  })
  it('hides the stub from assistive tech when torn', () => {
    render(<TearTicket torn>Body</TearTicket>)
    expect(screen.queryByRole('button')).toBeNull()
  })
})
