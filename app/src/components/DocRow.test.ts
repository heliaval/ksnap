import { describe, expect, it } from 'vitest'
import { relativeTime } from './DocRow'

const now = new Date('2026-11-26T12:00:00Z')
const at = (ms: number) => new Date(now.getTime() - ms)

describe('relativeTime', () => {
  it('says just now under a minute', () => expect(relativeTime(at(30_000), now)).toBe('just now'))
  it('uses minutes under an hour', () => expect(relativeTime(at(5 * 60_000), now)).toBe('5 minutes ago'))
  it('uses hours under a day', () => expect(relativeTime(at(3 * 3600_000), now)).toBe('3 hours ago'))
  it('uses days after that', () => expect(relativeTime(at(2 * 86400_000), now)).toBe('2 days ago'))
})
