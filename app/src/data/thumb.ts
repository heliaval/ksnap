import { collection, doc as fdoc, getDocs, limit, orderBy, query, updateDoc } from 'firebase/firestore'
import { readPage } from '@/ai/read'
import { db } from '@/firebase'
import { makeThumb, THUMB_V } from '@/lib/thumb'
import type { Doc, Page } from '@/lib/types'
import { getImage, refreshDoc } from './docs'

/** A thumbnail for an older document, made from its first page; written back to the document best effort. Null when there is no page image or no small enough thumbnail.
 *  A page without quad is read once more in the cloud for its outline, type, paper traits and any missing labels/fields; the lines of that read are ignored. */
export async function backfillThumb(uid: string, doc: Doc): Promise<string | null> {
  if ((doc.docTypeUser ?? doc.docType) === 'gift_card') return null
  const ref = fdoc(db, 'users', uid, 'docs', doc.id)
  const first = (await getDocs(query(collection(ref, 'pages'), orderBy('index'), limit(1)))).docs[0]
  if (!first) return null
  const page = first.data() as Partial<Page>
  const jpeg = await getImage(uid, doc.id, first.id)
  if (!jpeg) return null
  let { box, quad } = page
  let docType: Doc['docType']
  let paper: Doc['paper']
  let done = true // false: the cloud was needed and failed, so thumbV stays unset and the next session retries
  if (!quad) {
    try {
      if (navigator.onLine === false) throw new Error('offline')
      const r = await readPage(jpeg)
      const found = { ...(r.docType ? { docType: r.docType } : {}), ...(r.box ? { box: r.box } : {}), ...(r.quad ? { quad: r.quad } : {}), ...(r.paperColor ? { paperColor: r.paperColor } : {}), ...(r.ruling ? { ruling: r.ruling } : {}), labels: r.labels, fields: r.fields }
      const patch = Object.fromEntries(Object.entries(found).filter(([k]) => page[k as keyof Page] == null))
      if (Object.keys(patch).length) {
        await updateDoc(first.ref, patch).catch(() => {})
        await refreshDoc(uid, doc.id).catch(() => {})
      }
      ;({ box, quad } = { box: page.box ?? r.box, quad: page.quad ?? r.quad ?? undefined })
      docType = r.docType ?? undefined
      const color = page.paperColor ?? r.paperColor
      const ruling = page.ruling ?? r.ruling
      if (color || ruling) paper = { ...(color ? { color } : {}), ...(ruling ? { ruling } : {}) }
    } catch {
      done = false
    }
  }
  // docType is refreshDoc's; here it only skips the picture for a gift card
  const meta = { ...(done ? { thumbV: THUMB_V } : {}), ...(paper && !doc.paper ? { paper } : {}) }
  const thumb = docType === 'gift_card' ? null : await makeThumb('data:image/jpeg;base64,' + jpeg, box, quad)
  // best effort: the card still shows it this session; thumbV without thumb stops a repeat read next session
  if (thumb || Object.keys(meta).length) await updateDoc(ref, { ...(thumb ? { thumb } : {}), ...meta }).catch(() => {})
  return thumb
}
