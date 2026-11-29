import firebase from '@/assets/brand/firebase-logomark.svg'

// Inline brand marks for running text. Firebase keeps its official colours (unaltered file);
// Gemini is the single-colour Simple Icons mark in the foreground ink.
const cls = 'mr-[0.2em] inline-block h-[1.1em] w-[1.1em] align-[-0.2em]'

export type Mark = 'firebase' | 'gemini'

export default function BrandMark({ name }: { name: Mark }) {
  return name === 'firebase' ? (
    <img data-mark={name} aria-hidden="true" alt="" src={firebase} className={cls} />
  ) : (
    <svg data-mark={name} aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" className={cls}>
      <path d="M11.04 19.32Q12 21.51 12 24q0-2.49.93-4.68.96-2.19 2.58-3.81t3.81-2.55Q21.51 12 24 12q-2.49 0-4.68-.93a12.3 12.3 0 0 1-3.81-2.58 12.3 12.3 0 0 1-2.58-3.81Q12 2.49 12 0q0 2.49-.96 4.68-.93 2.19-2.55 3.81a12.3 12.3 0 0 1-3.81 2.58Q2.49 12 0 12q2.49 0 4.68.96 2.19.93 3.81 2.55t2.55 3.81" />
    </svg>
  )
}
