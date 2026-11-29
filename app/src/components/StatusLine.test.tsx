import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import StatusLine from './StatusLine'
import type { ModelStatus } from '@/ai/status'

const dev: ModelStatus = { model: 'Gemini 4 Nano', where: 'device', hardware: '8 CPU cores', online: true }
const reduced = (on: boolean) => Object.defineProperty(window, 'matchMedia', { value: () => ({ matches: on }), configurable: true })
const visible = () => [...document.querySelectorAll('[data-active="true"]')].map((e) => e.textContent)

beforeEach(() => { vi.useFakeTimers(); reduced(false) })
afterEach(() => { cleanup(); vi.useRealTimers() })

describe('StatusLine', () => {
  it('rotates in order and wraps', () => {
    render(<StatusLine status={dev} />)
    const order = ['Connected to External PC', 'Gemini 4 Nano on this device', '8 CPU cores', 'Online', 'Connected to External PC']
    expect(visible()).toEqual([order[0]])
    for (const t of order.slice(1)) {
      act(() => { vi.advanceTimersByTime(3500) })
      expect(visible()).toEqual([t])
    }
  })
  it('fades the old text out before the new one in, one layer visible at every step', () => {
    render(<StatusLine status={dev} />)
    const layers = () => [...document.querySelectorAll('[data-rotor] > span')] as HTMLElement[]
    for (let step = 0; step < 5; step++) {
      const on = layers().filter((e) => e.className.includes('opacity-100'))
      const off = layers().filter((e) => !e.className.includes('opacity-100'))
      expect(on).toHaveLength(1)
      expect(on[0].className).toContain('delay-200')
      expect(off.every((e) => e.className.includes('opacity-0') && !e.className.includes('delay-'))).toBe(true)
      act(() => { vi.advanceTimersByTime(3500) })
    }
  })
  it('device dot is primary, cloud and offline are muted', () => {
    const dot = () => document.querySelector('[data-dot]')!.className
    render(<StatusLine status={dev} />)
    expect(dot()).toContain('bg-primary')
    cleanup()
    render(<StatusLine status={{ ...dev, where: 'cloud', detail: 'Model not downloaded' }} />)
    expect(dot()).toContain('bg-muted-foreground')
    cleanup()
    render(<StatusLine status={{ ...dev, online: false }} />)
    expect(dot()).toContain('bg-muted-foreground')
    expect(visible()).toEqual(['Offline'])
  })
  it('cloud rotates its texts', () => {
    render(<StatusLine status={{ ...dev, where: 'cloud', detail: 'Model not downloaded' }} />)
    expect(visible()).toEqual(['Using the cloud model'])
    act(() => { vi.advanceTimersByTime(3500) })
    expect(visible()).toEqual(['Model not downloaded'])
  })
  it('reduced motion shows only the first text', () => {
    reduced(true)
    render(<StatusLine status={dev} />)
    act(() => { vi.advanceTimersByTime(20000) })
    expect(visible()).toEqual(['Connected to External PC'])
  })
  it('keeps one complete sr-only sentence and hides the rotation', () => {
    render(<StatusLine status={dev} />)
    expect(screen.getByText('Gemini 4 Nano, running on this device, 8 CPU cores, online').className).toContain('sr-only')
    expect(document.querySelector('[aria-hidden="true"][data-rotor]')).toBeTruthy()
  })
  it('clears its timer on unmount', () => {
    const { unmount } = render(<StatusLine status={dev} />)
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })
})
