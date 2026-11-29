import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import PromptBar from './PromptBar'

afterEach(cleanup)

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
    expect(box.placeholder).toBe('Ask your documents, like "receipts from last week over $30"')
  })

  it('has no border at rest and shows a ring only on focus', () => {
    setup()
    const cls = screen.getByRole('search').className
    expect(cls).not.toMatch(/(^|\s)border/)
    expect(cls).toContain('focus-within:ring-ring/50')
    expect(cls).not.toMatch(/(^|\s)ring/)
  })

  it('status line follows the status prop', () => {
    setup({ status: { model: 'Gemini 4 Nano', where: 'device', online: true } })
    expect(screen.getByText('Gemini 4 Nano, running on this device, online')).toBeTruthy()
    cleanup()
    setup({ status: { model: 'Gemini 4 Nano', where: 'cloud', detail: 'Model not downloaded', online: false } })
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
    fireEvent.change(input, { target: { files: [] } })
    expect(onAddFiles).not.toHaveBeenCalled()
    const f = new File(['x'], 'a.png', { type: 'image/png' })
    fireEvent.change(input, { target: { files: [f] } })
    expect(onAddFiles).toHaveBeenCalledWith([f])
  })

  it('touch rules', () => {
    const { box } = setup()
    expect(screen.getByRole('button', { name: 'Search' }).className).toContain('size-11')
    expect(box.className).toContain('text-base')
  })

  it('uses a short placeholder on narrow screens and the full one otherwise', () => {
    const mm = (matches: boolean) => Object.defineProperty(window, 'matchMedia', { value: () => ({ matches }), configurable: true })
    mm(true)
    expect(setup().box.placeholder).toBe('Ask your documents')
    cleanup()
    mm(false)
    expect(setup().box.placeholder).toBe('Ask your documents, like "receipts from last week over $30"')
  })
})
