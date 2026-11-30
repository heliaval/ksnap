import { act } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import PromptBar from './PromptBar'

const mm = (matches: (q: string) => boolean) => Object.defineProperty(window, 'matchMedia', { value: (q: string) => ({ matches: matches(q) }), configurable: true })
beforeEach(() => mm(() => false))
afterEach(() => { cleanup(); vi.useRealTimers() })

function setup(props: Partial<Parameters<typeof PromptBar>[0]> = {}) {
  const onSearch = vi.fn()
  const onClear = vi.fn()
  render(<PromptBar value="" onSearch={onSearch} onClear={onClear} {...props} />)
  const box = screen.getByLabelText('Find a document') as HTMLTextAreaElement
  return { onSearch, onClear, box }
}
const type = (box: HTMLElement, v: string) => fireEvent.change(box, { target: { value: v } })

describe('PromptBar', () => {
  it('submits trimmed text on Enter', () => {
    const { onSearch, box } = setup()
    type(box, '  receipts  ')
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(onSearch).toHaveBeenCalledWith('receipts')
  })

  it('Shift+Enter does not submit', () => {
    const { onSearch, box } = setup()
    type(box, 'receipts')
    fireEvent.keyDown(box, { key: 'Enter', shiftKey: true })
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('Enter while composing does not submit', () => {
    const { onSearch, box } = setup()
    type(box, 'receipts')
    fireEvent.keyDown(box, { key: 'Enter', isComposing: true })
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('empty or whitespace does not submit and send is disabled', () => {
    const { onSearch, box } = setup()
    type(box, '   ')
    expect((screen.getByRole('button', { name: 'Search' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('send submits the text', () => {
    const { onSearch, box } = setup()
    type(box, 'tax')
    fireEvent.click(screen.getByRole('button', { name: 'Search' }))
    expect(onSearch).toHaveBeenCalledWith('tax')
  })

  it('busy disables send', () => {
    const { onSearch, box } = setup({ busy: true })
    type(box, 'tax')
    const send = screen.getByRole('button', { name: 'Search' })
    expect((send as HTMLButtonElement).disabled).toBe(true)
    expect(send.getAttribute('aria-busy')).toBe('true')
    fireEvent.keyDown(box, { key: 'Enter' })
    expect(onSearch).not.toHaveBeenCalled()
  })

  it('clear shows only for an active search and calls onClear', () => {
    cleanup()
    setup()
    expect(screen.queryByRole('button', { name: 'Clear' })).toBeNull()
    cleanup()
    const { onClear, box } = setup({ value: 'tax' })
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onClear).toHaveBeenCalledTimes(1)
    expect(box.value).toBe('')
  })

  it('labels', () => {
    const { box } = setup()
    expect(box.tagName).toBe('TEXTAREA')
    expect(box.rows).toBe(1)
  })

  it('has no border at rest and shows a ring only on focus', () => {
    setup()
    const cls = screen.getByRole('search').className
    expect(cls).not.toMatch(/(^|\s)border/)
    expect(cls).toContain('focus-within:ring-ring/50')
    expect(cls).not.toMatch(/(^|\s)ring/)
  })

  it('status line follows the status prop', () => {
    setup({ status: { model: 'Gemini Nano 4', where: 'device', online: true } })
    expect(screen.getByText('Connected to PC, Gemini Nano 4, online')).toBeTruthy()
    cleanup()
    setup({ status: { model: 'Gemini Nano 4', where: 'cloud', detail: 'Model not downloaded', online: false } })
    expect(screen.getByText('Using the cloud model, Model not downloaded, offline')).toBeTruthy()
    cleanup()
    setup()
    expect(screen.queryByText(/online|offline/i)).toBeNull()
  })

  it('add button passes chosen files on and ignores an empty choice', () => {
    const onAddFiles = vi.fn()
    setup({ onAddFiles })
    const btn = screen.getByRole('button', { name: 'Add a document' })
    expect(btn.className).toContain('pointer-coarse:size-11')
    const input = document.querySelector('input[type=file]') as HTMLInputElement
    expect(input.accept).toBe('image/jpeg,image/png')
    expect(input.hasAttribute('data-add-picker')).toBe(true)
    fireEvent.change(input, { target: { files: [] } })
    expect(onAddFiles).not.toHaveBeenCalled()
    const f = new File(['x'], 'a.png', { type: 'image/png' })
    fireEvent.change(input, { target: { files: [f] } })
    expect(onAddFiles).toHaveBeenCalledWith([f])
  })

  it('the + button carries the visible text Add for phones', () => {
    setup({ onAddFiles: vi.fn() })
    const btn = screen.getByRole('button', { name: 'Add a document' })
    const label = [...btn.querySelectorAll('span')].find((s) => s.textContent === 'Add')
    expect(label?.classList.contains('md:hidden')).toBe(true)
    expect(btn.className).toContain('max-md:min-h-11')
  })

  it('touch rules', () => {
    const { box } = setup()
    expect(screen.getByRole('button', { name: 'Search' }).className).toContain('size-11')
    expect(box.className).toContain('text-base')
  })

  it('shows the model in the status line', () => {
    setup({ status: { model: 'Gemini Nano 4', where: 'device', online: true } })
    expect(screen.getByText('Connected to PC, Gemini Nano 4', { selector: '[data-active="true"]' })).toBeTruthy()
  })
})

describe('PromptBar example prompts', () => {
  const hint = () => document.querySelector('[data-hint]') as HTMLElement | null
  const run = (ms: number) => { for (let t = 0; t < ms; t += 5) act(() => { vi.advanceTimersByTime(5) }) }

  it('types, holds, deletes and moves on, inside an aria-hidden overlay with no placeholder', () => {
    vi.useFakeTimers()
    const { box } = setup()
    expect(box.getAttribute('placeholder')).toBeNull()
    expect(hint()!.getAttribute('aria-hidden')).toBe('true')
    expect(hint()!.className).toContain('text-muted-foreground')
    expect(hint()!.textContent).toBe('Ask your documents, like')
    run(50 * 5)
    expect(hint()!.textContent).toBe('Ask your documents, like "recei"')
    run(50 * 28)
    expect(hint()!.textContent).toBe('Ask your documents, like "receipts from last week over $30"')
    run(1800 + 25 * 32 + 5)
    expect(hint()!.textContent).toBe('Ask your documents, like')
    run(50 * 8)
    expect(hint()!.textContent).toMatch(/^Ask your documents, like "my chem/)
    expect(vi.getTimerCount()).toBe(1)
  })

  it('hides and stops when the user types, resumes when emptied', () => {
    vi.useFakeTimers()
    const { box } = setup()
    type(box, 'x')
    expect(hint()).toBeNull()
    expect(vi.getTimerCount()).toBe(0)
    type(box, '')
    expect(hint()).not.toBeNull()
  })

  it('clears its timer on unmount', () => {
    vi.useFakeTimers()
    setup()
    cleanup()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('reduced motion shows the first example statically', () => {
    vi.useFakeTimers()
    mm((q) => q.includes('reduce'))
    const { box } = setup()
    expect(hint()).toBeNull()
    expect(box.placeholder).toBe('Ask your documents, like "receipts from last week over $30"')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('phones show the short form with no animation', () => {
    vi.useFakeTimers()
    mm((q) => q.includes('767'))
    const { box } = setup()
    expect(hint()).toBeNull()
    expect(box.placeholder).toBe('Ask your documents')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('never shows empty quotes between examples', () => {
    vi.useFakeTimers()
    const { container } = render(<PromptBar value="" onSearch={vi.fn()} onClear={vi.fn()} />)
    const text = () => container.querySelector('[data-hint]')!.textContent
    expect(text()).toBe('Ask your documents, like')
    act(() => { vi.advanceTimersByTime(50) })
    expect(text()).toBe('Ask your documents, like "r"')
  })

  it('on the status step the whole bar is lifted, the status line sharp and the rest blurred', () => {
    const { container } = render(<PromptBar value="" status={{ model: 'Gemini Nano 4', where: 'device', online: true }} onSearch={vi.fn()} onClear={vi.fn()} walkTarget="status" />)
    expect(container.querySelector('form')!.className).toContain('z-50')
    expect(container.querySelector('[data-walk="status"]')!.className).not.toContain('blur-[3px]')
    expect(screen.getByLabelText('Find a document').className).toContain('blur-[3px]')
    expect(screen.getByLabelText('Add a document').className).toContain('blur-[3px]')
  })

  it('shows Retry only with trouble', () => {
    const onRetry = vi.fn()
    const st = { model: 'Gemini Nano 4', where: 'cloud' as const, detail: 'On-device model timed out', online: true }
    setup({ status: { ...st, trouble: true }, onRetry })
    const retry = screen.getByRole('button', { name: 'Retry the on-device model' })
    expect(retry.textContent).toBe('Retry')
    fireEvent.click(retry)
    expect(onRetry).toHaveBeenCalledTimes(1)
    cleanup()
    setup({ status: st, onRetry })
    expect(screen.queryByRole('button', { name: 'Retry the on-device model' })).toBeNull()
  })
})
