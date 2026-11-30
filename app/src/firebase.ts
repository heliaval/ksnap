import { initializeApp } from 'firebase/app'
import { CustomProvider, initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'
import { getAI, GoogleAIBackend } from 'firebase/ai'
import { fetchAndActivate, getRemoteConfig, getString } from 'firebase/remote-config'
import { deviceDebugToken } from '@/lib/appCheck'
import { DEFAULT_CLOUD_MODEL, READ_PROMPT, REPAIR_PROMPT, TITLE_PROMPT } from '@/ai/prompts'

const REQUIRED = ['VITE_FB_API_KEY', 'VITE_FB_AUTH_DOMAIN', 'VITE_FB_PROJECT_ID', 'VITE_FB_APP_ID', 'VITE_FB_MESSAGING_SENDER_ID']

export function missingConfig(env: Record<string, string | undefined>): string[] {
  return REQUIRED.filter((k) => !env[k])
}

export function shouldInitAppCheck(env: Record<string, string | undefined>, hostname: string, deviceToken: string | null = null): boolean {
  return !!env.VITE_RECAPTCHA_V3_SITE_KEY || !!deviceToken || (hostname === 'localhost' && !!env.VITE_APPCHECK_DEBUG_TOKEN)
}

/** Without a site key (localhost debug only) reCAPTCHA would log a sitekey error, so a debug-only provider stands in. */
export const appCheckProviderKind = (env: Record<string, string | undefined>): 'recaptcha' | 'debug' => (env.VITE_RECAPTCHA_V3_SITE_KEY ? 'recaptcha' : 'debug')

const env = import.meta.env as Record<string, string | undefined>
// The debug token exists only in dev (app/.env.development.local); `import.meta.env.DEV` is false in a build, so the read is dead code there.
const debugToken = import.meta.env.DEV ? env.VITE_APPCHECK_DEBUG_TOKEN : undefined
const deviceToken = location.hostname === 'localhost' ? null : deviceDebugToken(location.search, localStorage)
const configured = missingConfig(env).length === 0

// With no config, nothing initializes and these exports stay undefined; App renders SetupMessage and never touches them.
// ponytail: cast instead of lazy getters; revisit if a non-App module needs to run before the guard.
export const app = configured
  ? initializeApp({
      apiKey: env.VITE_FB_API_KEY,
      authDomain: env.VITE_FB_AUTH_DOMAIN,
      projectId: env.VITE_FB_PROJECT_ID,
      appId: env.VITE_FB_APP_ID,
      messagingSenderId: env.VITE_FB_MESSAGING_SENDER_ID,
    })
  : (undefined as never)

if (configured && shouldInitAppCheck({ ...env, VITE_APPCHECK_DEBUG_TOKEN: debugToken }, location.hostname, deviceToken)) {
  const token = deviceToken ?? (location.hostname === 'localhost' ? debugToken : undefined)
  if (token) (self as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN: string }).FIREBASE_APPCHECK_DEBUG_TOKEN = token
  initializeAppCheck(app, { provider: appCheckProviderKind(env) === 'recaptcha' ? new ReCaptchaEnterpriseProvider(env.VITE_RECAPTCHA_V3_SITE_KEY!) : new CustomProvider({ getToken: () => Promise.reject(new Error('App Check debug mode only')) }), isTokenAutoRefreshEnabled: true })
}

export const auth = configured ? getAuth(app) : (undefined as never)
export const db = configured ? initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) }) : (undefined as never)
export const ai = configured ? getAI(app, { backend: new GoogleAIBackend() }) : (undefined as never)

const defaults = {
  cloud_model: DEFAULT_CLOUD_MODEL,
  read_prompt: READ_PROMPT,
  repair_prompt: REPAIR_PROMPT,
  title_prompt: TITLE_PROMPT,
}

export const rc = configured ? getRemoteConfig(app) : (undefined as never)
if (configured) {
  rc.settings.minimumFetchIntervalMillis = 60 * 60 * 1000
  rc.defaultConfig = defaults
  fetchAndActivate(rc).catch(() => {}) // failures ignored: defaults stay
}

export function getSetting(key: keyof typeof defaults): string {
  return configured ? getString(rc, key) : defaults[key]
}
