import type { Page } from './types'

export const STALE_READ_MS = 90_000

/** A read that has been going on this long was probably lost (phone tab slept), so Retry is offered. */
export const readIsStale = (p: Pick<Page, 'status' | 'createdAt'>, now: number): boolean =>
  p.status === 'reading' && !!p.createdAt && now - p.createdAt.getTime() > STALE_READ_MS
