import { doc, getDoc, setDoc } from 'firebase/firestore'
import { db } from '@/firebase'

const key = (uid: string) => `ksnap.tutorialDone.${uid}`

export const seenFrom = (remote: boolean | undefined, local: boolean) => remote === true || local

const readLocal = (uid: string) => {
  try { return localStorage.getItem(key(uid)) === '1' } catch { return false }
}

export async function tutorialSeen(uid: string): Promise<boolean> {
  const local = readLocal(uid)
  try {
    const snap = await getDoc(doc(db, 'users', uid))
    return seenFrom(snap.data()?.tutorialDone, local)
  } catch {
    return local
  }
}

export async function markTutorialSeen(uid: string): Promise<void> {
  try { localStorage.setItem(key(uid), '1') } catch { /* storage blocked: remote flag only */ }
  try { await setDoc(doc(db, 'users', uid), { tutorialDone: true }, { merge: true }) } catch { /* offline: local flag holds */ }
}
