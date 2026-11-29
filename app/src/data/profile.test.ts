import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
const fs = vi.hoisted(() => ({ getDoc: vi.fn(), setDoc: vi.fn() }))
vi.mock('firebase/firestore', async (orig) => ({ ...(await orig<object>()), getDoc: fs.getDoc, setDoc: fs.setDoc, doc: vi.fn(() => 'ref') }))
vi.mock('@/firebase', () => ({ db: {} }))
import { markTutorialSeen, seenFrom, tutorialSeen } from './profile'

beforeEach(() => { fs.getDoc.mockReset(); fs.setDoc.mockReset() })
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  localStorage.clear()
})

describe('seenFrom', () => {
  it('is true when either side says seen', () => {
    expect(seenFrom(true, false)).toBe(true)
    expect(seenFrom(undefined, false)).toBe(false)
    expect(seenFrom(false, true)).toBe(true)
  })
})

describe('tutorialSeen', () => {
  it('is false with no remote data and no local key', async () => {
    fs.getDoc.mockResolvedValue({ data: () => undefined })
    expect(await tutorialSeen('u')).toBe(false)
  })
  it('falls back to the local key when getDoc rejects', async () => {
    fs.getDoc.mockRejectedValue(new Error('offline'))
    localStorage.setItem('ksnap.tutorialDone.u', '1')
    expect(await tutorialSeen('u')).toBe(true)
  })
  it('is false when getDoc rejects and localStorage throws', async () => {
    fs.getDoc.mockRejectedValue(new Error('offline'))
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
    expect(await tutorialSeen('u')).toBe(false)
  })
})

describe('tutorialSeen timeout', () => {
  it('returns the local flag when getDoc never settles', async () => {
    vi.useFakeTimers()
    fs.getDoc.mockReturnValue(new Promise(() => {}))
    localStorage.setItem('ksnap.tutorialDone.u', '1')
    const p = tutorialSeen('u')
    await vi.advanceTimersByTimeAsync(3000)
    expect(await p).toBe(true)
  })
})

describe('markTutorialSeen', () => {
  it('resolves after 1500 ms when setDoc never settles', async () => {
    vi.useFakeTimers()
    fs.setDoc.mockReturnValue(new Promise(() => {}))
    const p = markTutorialSeen('u')
    await vi.advanceTimersByTimeAsync(1500)
    await expect(p).resolves.toBeUndefined()
  })
  it('sets the local key and resolves when setDoc rejects', async () => {
    fs.setDoc.mockRejectedValue(new Error('offline'))
    await expect(markTutorialSeen('u')).resolves.toBeUndefined()
    expect(localStorage.getItem('ksnap.tutorialDone.u')).toBe('1')
  })
})
