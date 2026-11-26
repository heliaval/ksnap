import { afterEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render } from '@testing-library/react'
import AddPage from './AddPage'

afterEach(cleanup)
const input = (c: HTMLElement) => c.querySelector('input[type=file]') as HTMLInputElement
const pick = (el: HTMLInputElement, f: File) => fireEvent.change(el, { target: { files: [f] } })

describe('AddPage', () => {
  it('on desktop rejects a HEIC file with the reason', () => {
    const onFile = vi.fn()
    const onReject = vi.fn()
    const { container } = render(<AddPage mode="file" onFile={onFile} onReject={onReject} />)
    expect(input(container).accept).toBe('image/jpeg,image/png')
    pick(input(container), new File(['x'], 'a.heic', { type: 'image/heic' }))
    expect(onReject).toHaveBeenCalledWith('That file is a HEIC image. Choose a JPEG or PNG photo.')
    expect(onFile).not.toHaveBeenCalled()
  })
  it('passes a JPEG on', () => {
    const onFile = vi.fn()
    const { container } = render(<AddPage mode="file" onFile={onFile} />)
    pick(input(container), new File(['x'], 'a.jpg', { type: 'image/jpeg' }))
    expect(onFile).toHaveBeenCalledOnce()
  })
  it('on a phone opens the rear camera', () => {
    const { container } = render(<AddPage mode="camera" />)
    expect(input(container).getAttribute('capture')).toBe('environment')
    expect(input(container).accept).toBe('image/*')
  })
})
