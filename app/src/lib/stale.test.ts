import { describe, expect, it } from 'vitest'
import { readIsStale } from './stale'

const now = new Date('2026-11-26T12:00:00Z').getTime()
const ago = (s: number) => new Date(now - s * 1000)

describe('readIsStale', () => {
  it('is false for a read under 90 seconds old', () => expect(readIsStale({ status: 'reading', createdAt: ago(60) }, now)).toBe(false))
  it('is true for a read older than 90 seconds', () => expect(readIsStale({ status: 'reading', createdAt: ago(91) }, now)).toBe(true))
  it('is false when the page is not reading', () => expect(readIsStale({ status: 'done', createdAt: ago(900) }, now)).toBe(false))
  it('is false while the server timestamp is still pending', () => expect(readIsStale({ status: 'reading', createdAt: null }, now)).toBe(false))
})
