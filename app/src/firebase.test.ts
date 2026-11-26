import { describe, expect, it } from 'vitest'
import { appCheckProviderKind, missingConfig, shouldInitAppCheck } from '@/firebase'

const keys = ['VITE_FB_API_KEY', 'VITE_FB_AUTH_DOMAIN', 'VITE_FB_PROJECT_ID', 'VITE_FB_APP_ID', 'VITE_FB_MESSAGING_SENDER_ID']

describe('missingConfig', () => {
  it('lists all five keys when empty', () => expect(missingConfig({})).toEqual(keys))
  it('treats blank values as missing', () => expect(missingConfig(Object.fromEntries(keys.map((k) => [k, '']))).length).toBe(5))
  it('is empty when all set', () => expect(missingConfig(Object.fromEntries(keys.map((k) => [k, 'x'])))).toEqual([]))
})

describe('shouldInitAppCheck', () => {
  it('runs with a site key', () => expect(shouldInitAppCheck({ VITE_RECAPTCHA_V3_SITE_KEY: 'k' }, 'example.com')).toBe(true))
  it('runs on localhost with only a debug token', () => expect(shouldInitAppCheck({ VITE_APPCHECK_DEBUG_TOKEN: 't' }, 'localhost')).toBe(true))
  it('skips off localhost with only a debug token', () => expect(shouldInitAppCheck({ VITE_APPCHECK_DEBUG_TOKEN: 't' }, 'example.com')).toBe(false))
  it('runs off localhost with a device token', () => expect(shouldInitAppCheck({}, 'example.com', 'tok')).toBe(true))
  it('skips with neither', () => expect(shouldInitAppCheck({}, 'localhost')).toBe(false))
})

describe('appCheckProviderKind', () => {
  it('uses reCAPTCHA with a site key', () => expect(appCheckProviderKind({ VITE_RECAPTCHA_V3_SITE_KEY: 'k' })).toBe('recaptcha'))
  it('uses the debug provider without one', () => expect(appCheckProviderKind({ VITE_APPCHECK_DEBUG_TOKEN: 't' })).toBe('debug'))
  it('treats a blank key as missing', () => expect(appCheckProviderKind({ VITE_RECAPTCHA_V3_SITE_KEY: '' })).toBe('debug'))
})
