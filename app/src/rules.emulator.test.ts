// @vitest-environment node
// Runs only inside the Firestore emulator (needs Java):
//   npx --yes firebase-tools emulators:exec --only firestore --project demo-ksnap "cd app && npx vitest run src/rules.emulator.test.ts"
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectFirestoreEmulator, doc, getDoc, getFirestore, setDoc, deleteDoc } from 'firebase/firestore'
import { afterAll, describe, expect, it } from 'vitest'

const emu = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env.FIRESTORE_EMULATOR_HOST
const apps: FirebaseApp[] = []
function as(uid: string) {
  const app = initializeApp({ projectId: 'demo-ksnap' }, `${uid}-${apps.length}`)
  apps.push(app)
  const db = getFirestore(app)
  const [host, port] = emu!.split(':')
  connectFirestoreEmulator(db, host, Number(port), { mockUserToken: { user_id: uid } })
  return db
}
type Db = ReturnType<typeof as>
const docRef = (db: Db, id: string) => doc(db, 'users', 'alice', 'docs', id)
const pageRef = (db: Db, id: string) => doc(db, 'users', 'alice', 'docs', 'd1', 'pages', id)
const page = (o: object) => ({ lines: [], ...o })

describe.skipIf(!emu)('firestore.rules for document types', () => {
  afterAll(() => Promise.all(apps.map(deleteApp)))

  it('allows a valid docTypeUser', async () => {
    await expect(setDoc(docRef(as('alice'), 'a'), { title: 't', docTypeUser: 'receipt' })).resolves.toBeUndefined()
  })
  it('denies an unknown docTypeUser', async () => {
    await expect(setDoc(docRef(as('alice'), 'b'), { docTypeUser: 'passport' })).rejects.toThrow()
  })
  it('denies fields with 13 keys', async () => {
    const fields = Object.fromEntries(Array.from({ length: 13 }, (_, i) => [`k${i}`, 'v']))
    await expect(setDoc(docRef(as('alice'), 'c'), { fields })).rejects.toThrow()
  })
  it('allows fields with 12 keys and a boolean fieldsUserSet', async () => {
    const fields = Object.fromEntries(Array.from({ length: 12 }, (_, i) => [`k${i}`, 'v']))
    await expect(setDoc(docRef(as('alice'), 'd'), { fields, fieldsUserSet: true })).resolves.toBeUndefined()
  })
  it('allows fieldsUserKeys of known keys, denies unknown keys or 13 entries', async () => {
    await expect(setDoc(docRef(as('alice'), 'uk1'), { fieldsUserKeys: ['Event', 'Seat'] })).resolves.toBeUndefined()
    await expect(setDoc(docRef(as('alice'), 'uk2'), { fieldsUserKeys: ['Bogus'] })).rejects.toThrow()
    await expect(setDoc(docRef(as('alice'), 'uk3'), { fieldsUserKeys: Array.from({ length: 13 }, () => 'Event') })).rejects.toThrow()
    await expect(setDoc(docRef(as('alice'), 'uk4'), { fieldsUserKeys: 'Event' })).rejects.toThrow()
  })
  it('allows a page fieldsFor of doc types, denies an unknown type or 7 entries', async () => {
    await expect(setDoc(pageRef(as('alice'), 'ff1'), page({ fieldsFor: ['homework', 'ticket_or_pass'] }))).resolves.toBeUndefined()
    await expect(setDoc(pageRef(as('alice'), 'ff2'), page({ fieldsFor: ['invoice'] }))).rejects.toThrow()
    await expect(setDoc(pageRef(as('alice'), 'ff3'), page({ fieldsFor: Array.from({ length: 7 }, () => 'other') }))).rejects.toThrow()
  })
  it('denies a non-boolean fieldsUserSet', async () => {
    await expect(setDoc(docRef(as('alice'), 'e'), { fieldsUserSet: 'yes' })).rejects.toThrow()
  })
  it('denies a page box that is not four numbers', async () => {
    await expect(setDoc(pageRef(as('alice'), 'p1'), page({ box: [1, 2, 3] }))).rejects.toThrow()
  })
  it('denies an unknown page docType', async () => {
    await expect(setDoc(pageRef(as('alice'), 'p2'), page({ docType: 'invoice' }))).rejects.toThrow()
  })
  it('allows a page with docType and box, and a page with neither', async () => {
    await expect(setDoc(pageRef(as('alice'), 'p3'), page({ docType: 'gift_card', box: [0, 0, 10, 10] }))).resolves.toBeUndefined()
    await expect(setDoc(pageRef(as('alice'), 'p4'), page({}))).resolves.toBeUndefined()
  })
  it('denies a page quad that is not eight numbers or is null', async () => {
    await expect(setDoc(pageRef(as('alice'), 'p5'), page({ quad: [1, 2, 3] }))).rejects.toThrow()
    await expect(setDoc(pageRef(as('alice'), 'p6'), page({ quad: null }))).rejects.toThrow()
  })
  it('allows a page with an eight-number quad', async () => {
    await expect(setDoc(pageRef(as('alice'), 'p7'), page({ quad: [100, 100, 900, 120, 880, 900, 120, 880] }))).resolves.toBeUndefined()
  })
  it('allows a page with valid paperColor and ruling, denies unknown or null ones', async () => {
    await expect(setDoc(pageRef(as('alice'), 'p8'), page({ paperColor: 'kraft', ruling: 'grid' }))).resolves.toBeUndefined()
    await expect(setDoc(pageRef(as('alice'), 'p9'), page({ paperColor: 'purple' }))).rejects.toThrow()
    await expect(setDoc(pageRef(as('alice'), 'p10'), page({ ruling: 'wavy' }))).rejects.toThrow()
    await expect(setDoc(pageRef(as('alice'), 'p11'), page({ paperColor: null }))).rejects.toThrow()
  })
  it('allows a doc paper map with known keys and values, denies the rest', async () => {
    await expect(setDoc(docRef(as('alice'), 'g'), { paper: { color: 'cream', ruling: 'lined' } })).resolves.toBeUndefined()
    await expect(setDoc(docRef(as('alice'), 'h'), { paper: { color: 'cream' } })).resolves.toBeUndefined()
    await expect(setDoc(docRef(as('alice'), 'i'), { paper: { color: 'purple' } })).rejects.toThrow()
    await expect(setDoc(docRef(as('alice'), 'j'), { paper: { extra: 'x' } })).rejects.toThrow()
    await expect(setDoc(docRef(as('alice'), 'k'), { paper: 'cream' })).rejects.toThrow()
  })
  it('allows a doc thumb under 40000 characters, denies one at or over', async () => {
    await expect(setDoc(docRef(as('alice'), 'l'), { thumb: 'x'.repeat(39999) })).resolves.toBeUndefined()
    await expect(setDoc(docRef(as('alice'), 'm'), { thumb: 'x'.repeat(40000) })).rejects.toThrow()
    await expect(setDoc(docRef(as('alice'), 'n'), { thumb: 5 })).rejects.toThrow()
  })
  it('allows a detected doc docType, denies an unknown one', async () => {
    await expect(setDoc(docRef(as('alice'), 'o'), { docType: 'ticket_or_pass' })).resolves.toBeUndefined()
    await expect(setDoc(docRef(as('alice'), 'p'), { docType: 'passport' })).rejects.toThrow()
  })
  it('allows a numeric thumbV, denies other types', async () => {
    await expect(setDoc(docRef(as('alice'), 'q'), { thumbV: 2 })).resolves.toBeUndefined()
    await expect(setDoc(docRef(as('alice'), 'r'), { thumbV: '2' })).rejects.toThrow()
  })
  const list = (n: number) => Array.from({ length: n }, (_, i) => 'l' + i)
  it('allows a doc with 150 labels, denies 151', async () => {
    await expect(setDoc(docRef(as('alice'), 's'), { labels: list(150) })).resolves.toBeUndefined()
    await expect(setDoc(docRef(as('alice'), 't'), { labels: list(151) })).rejects.toThrow()
  })
  it('allows 20 fileLabels, denies 21 or a non-list', async () => {
    await expect(setDoc(docRef(as('alice'), 'u'), { fileLabels: list(20) })).resolves.toBeUndefined()
    await expect(setDoc(docRef(as('alice'), 'v'), { fileLabels: list(21) })).rejects.toThrow()
    await expect(setDoc(docRef(as('alice'), 'w'), { fileLabels: 'a' })).rejects.toThrow()
  })
  it('allows a page with 50 labels, denies 51', async () => {
    await expect(setDoc(pageRef(as('alice'), 'pl50'), page({ labels: list(50) }))).resolves.toBeUndefined()
    await expect(setDoc(pageRef(as('alice'), 'pl51'), page({ labels: list(51) }))).rejects.toThrow()
  })
  it('denies another user reading the doc', async () => {
    await setDoc(docRef(as('alice'), 'f'), { title: 't' })
    await expect(getDoc(docRef(as('bob'), 'f'))).rejects.toThrow()
  })
  it('lets the owner delete a doc, its page and its image, and denies another user', async () => {
    const img = (db: Db) => doc(db, 'users', 'alice', 'docs', 'del', 'images', 'p')
    const pg = (db: Db) => doc(db, 'users', 'alice', 'docs', 'del', 'pages', 'p')
    await setDoc(docRef(as('alice'), 'del'), { title: 't' })
    await setDoc(pg(as('alice')), page({}))
    await setDoc(img(as('alice')), { jpeg: 'x' })
    const bob = as('bob')
    await expect(deleteDoc(pg(bob))).rejects.toThrow()
    await expect(deleteDoc(img(bob))).rejects.toThrow()
    await expect(deleteDoc(docRef(bob, 'del'))).rejects.toThrow()
    const alice = as('alice')
    await expect(deleteDoc(pg(alice))).resolves.toBeUndefined()
    await expect(deleteDoc(img(alice))).resolves.toBeUndefined()
    await expect(deleteDoc(docRef(alice, 'del'))).resolves.toBeUndefined()
  })
})
