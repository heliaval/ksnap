import { collection, doc as fdoc, getDocs, limit, orderBy, query, updateDoc } from 'firebase/firestore'
import { db } from '@/firebase'
import { makeThumb } from '@/lib/thumb'
import type { Doc, Page } from '@/lib/types'
import { getImage } from './docs'

/** A thumbnail for an older document, made from its first page; written back to the document best effort. Null when there is no page image or no small enough thumbnail. */
export async function backfillThumb(uid: string, doc: Doc): Promise<string | null> {
  const ref = fdoc(db, 'users', uid, 'docs', doc.id)
  const first = (await getDocs(query(collection(ref, 'pages'), orderBy('index'), limit(1)))).docs[0]
  if (!first) return null
  const page = first.data() as Partial<Page>
  const jpeg = await getImage(uid, doc.id, first.id)
  if (!jpeg) return null
  const thumb = await makeThumb('data:image/jpeg;base64,' + jpeg, page.box, page.quad)
  if (thumb) await updateDoc(ref, { thumb }).catch(() => {}) // best effort: the card still shows it this session
  return thumb
}
