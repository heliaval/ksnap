import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseQuad } from './quad'
import { formSample, NOTE_QUAD, READ_LINES, readSample, sampleDoc } from './tutorialSample'

afterEach(() => { vi.restoreAllMocks(); localStorage.clear() })

describe('tutorialSample', () => {
  it('forms per scope and reads back a Date', () => {
    formSample('u1')
    expect(readSample('u1')).toBeInstanceOf(Date)
    expect(readSample('u2')).toBeNull()
  })
  it('a throwing localStorage reads null and forming does not throw', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('private') })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('private') })
    expect(readSample('u1')).toBeNull()
    expect(() => formSample('u1')).not.toThrow()
    expect(formSample('u1')).toBeInstanceOf(Date)
  })
  it('sampleDoc is the green lined sticky note', () => {
    const at = new Date('2026-11-30T10:00:00')
    const d = sampleDoc(at)
    expect(d).toMatchObject({ id: 'tutorial-sample', docTypeUser: 'sticky_note', title: 'Integral equation', tags: ['math', 'calculus'], paper: { color: 'green', ruling: 'lined' }, pageCount: 1, updatedAt: at })
    expect(d.thumb).toBeTruthy()
  })
  it('NOTE_QUAD is a valid quad', () => {
    expect(parseQuad(NOTE_QUAD)).not.toBeNull()
  })
  it('READ_LINES are the seven lines on the photo', () => {
    expect(READ_LINES).toEqual([
      'Nov 30, 2026',
      'Solve: y(x) = 1 + ∫₀ˣ y(t) dt',
      'y′(x) = y(x)',
      'dy/y = dx ⇒ ln|y| = x + c',
      'y(x) = Aeˣ',
      'y(0) = 1 + 0 ⇒ A = 1',
      'y(x) = eˣ',
    ])
  })
})
