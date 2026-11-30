import { tutorialAsset } from '@/components/tutorial/assets'
import type { Doc, Quad } from '@/lib/types'

/** The lines written on sticky-note.jpg, as the Library tour "reads" them. */
export const READ_LINES = [
  'Nov 30, 2026',
  'Solve: y(x) = 1 + ∫₀ˣ y(t) dt',
  'y′(x) = y(x)',
  'dy/y = dx ⇒ ln|y| = x + c',
  'y(x) = Aeˣ',
  'y(0) = 1 + 0 ⇒ A = 1',
  'y(x) = eˣ',
]

/** TL, TR, BR, BL of the note on sticky-note-original.jpg, 0..1000 (measured on the 800x1067 asset). */
export const NOTE_QUAD: Quad = [118, 210, 883, 207, 910, 797, 83, 794]

// Device-only: the sample never reaches Firestore. Private mode may throw; then there is simply no sample.
const key = (scope: string) => `ksnap.sample.${scope}`

/** When the tour formed the sample on this device, or null. */
export function readSample(scope: string): Date | null {
  try {
    const v = localStorage.getItem(key(scope))
    const at = v ? new Date(v) : null
    return at && !isNaN(at.getTime()) ? at : null
  } catch { return null }
}

/** Records that the tour formed the sample now; the returned time holds for this visit even if storage fails. */
export function formSample(scope: string): Date {
  const at = new Date()
  try { localStorage.setItem(key(scope), at.toISOString()) } catch { /* this visit still shows it */ }
  return at
}

export const sampleDoc = (at: Date): Doc => ({
  id: 'tutorial-sample',
  title: 'Integral equation',
  subject: 'Sticky note',
  titleUserSet: false,
  titleSource: 'device',
  docTypeUser: 'sticky_note',
  pageCount: 1,
  tags: ['math', 'calculus'],
  paper: { color: 'green', ruling: 'lined' },
  thumb: tutorialAsset('sticky-note.jpg'),
  updatedAt: at,
})
