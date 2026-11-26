const KEY = 'ksnap-appcheck-debug'
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

/** Per-device App Check debug token: `?debug=1` creates one (once), `?debug=0` removes it, otherwise the stored one. */
export function deviceDebugToken(search: string, storage: Store): string | null {
  try {
    const flag = new URLSearchParams(search).get('debug')
    if (flag === '0') storage.removeItem(KEY)
    else if (flag === '1' && !storage.getItem(KEY)) storage.setItem(KEY, crypto.randomUUID())
    return storage.getItem(KEY)
  } catch {
    return null
  }
}

export const APP_CHECK_HINT = "This device isn't registered for App Check yet. Open the site with ?debug=1 and register the token shown."

/** Error text for toasts: App Check failures get one readable hint, everything else keeps its own message. */
export function appCheckMessage(e: unknown, fallback: string): string {
  const { code = '', message = '' } = (e ?? {}) as { code?: string; message?: string }
  const text = `${code} ${message}`
  if (/app-?check/i.test(text) || (/^ai\//i.test(code) && /\b403\b/.test(text))) return APP_CHECK_HINT
  return message || fallback
}
