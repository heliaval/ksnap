import { describe, expect, it } from 'vitest'
import { APP_CHECK_HINT, appCheckMessage, deviceDebugToken } from '@/lib/appCheck'

const store = () => {
  const m = new Map<string, string>()
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }
}

describe('deviceDebugToken', () => {
  it('returns null with no param and nothing stored', () => expect(deviceDebugToken('', store())).toBeNull())
  it('creates a token on ?debug=1 and persists it', () => {
    const s = store()
    const t = deviceDebugToken('?debug=1', s)
    expect(t).toMatch(/[0-9a-f-]{36}/)
    expect(deviceDebugToken('', s)).toBe(t)
  })
  it('keeps the same token on a second ?debug=1', () => {
    const s = store()
    expect(deviceDebugToken('?debug=1', s)).toBe(deviceDebugToken('?debug=1', s))
  })
  it('clears on ?debug=0', () => {
    const s = store()
    deviceDebugToken('?debug=1', s)
    expect(deviceDebugToken('?debug=0', s)).toBeNull()
    expect(deviceDebugToken('', s)).toBeNull()
  })
  it('returns null when storage throws', () => expect(deviceDebugToken('?debug=1', { getItem: () => { throw new Error('x') }, setItem: () => {}, removeItem: () => {} })).toBeNull())
})

describe('appCheckMessage', () => {
  it('maps an app-check code', () => expect(appCheckMessage({ code: 'appCheck/fetch-status-error', message: 'x' }, 'f')).toBe(APP_CHECK_HINT))
  it('maps an app-check message', () => expect(appCheckMessage(new Error('AppCheck: 403 error'), 'f')).toBe(APP_CHECK_HINT))
  it('maps a 403 from AI Logic', () => expect(appCheckMessage({ code: 'AI/fetch-error', message: 'Error 403 Forbidden' }, 'f')).toBe(APP_CHECK_HINT))
  it('passes other errors through', () => expect(appCheckMessage(new Error('boom'), 'f')).toBe('boom'))
  it('uses the fallback for empty errors', () => expect(appCheckMessage(null, 'f')).toBe('f'))
})
