import { describe, expect, it } from 'vitest'
import { missingConfig } from '@/firebase'

const keys = ['VITE_FB_API_KEY', 'VITE_FB_AUTH_DOMAIN', 'VITE_FB_PROJECT_ID', 'VITE_FB_APP_ID', 'VITE_FB_MESSAGING_SENDER_ID']

describe('missingConfig', () => {
  it('lists all five keys when empty', () => expect(missingConfig({})).toEqual(keys))
  it('treats blank values as missing', () => expect(missingConfig(Object.fromEntries(keys.map((k) => [k, '']))).length).toBe(5))
  it('is empty when all set', () => expect(missingConfig(Object.fromEntries(keys.map((k) => [k, 'x'])))).toEqual([]))
})
