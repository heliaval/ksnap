import { useEffect, useRef, useState } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useParams, useSearchParams } from 'react-router'
import { MODEL_NAME } from '@/ai/status'
import { docs, newDoc, stubAccount } from '@/fixtures'
import { Toaster } from '@/components/ui/sonner'
import SetupMessage from '@/components/SetupMessage'
import { missingConfig } from '@/firebase'
import LibraryScreen from '@/screens/LibraryScreen'
import HomeScreen from '@/screens/HomeScreen'
import SignIn from '@/pages/SignIn'
import LiveLibrary from '@/pages/Library'
import Document from '@/pages/Document'
import { useUser } from '@/auth'
import { markTutorialSeen, tutorialSeen } from '@/data/profile'
import Index from '@/wireframes/Index'
import Board from '@/wireframes/Board'
import WireframeDocument from '@/wireframes/WireframeDocument'

function Library() {
  const [q] = useSearchParams()
  const search = q.get('search')
  const phase = search === 'searching' || search === 'results' || search === 'none' ? search : 'idle'
  const grouping = q.get('state') === 'grouping'
  return <LibraryScreen key={q.toString()} walkthrough={q.get('tour') === '1'} docs={q.get('state') === 'empty' ? [] : grouping ? [newDoc, ...docs] : docs} account={stubAccount} initialSearch={phase} status={{ model: MODEL_NAME, where: q.get('where') === 'cloud' ? 'cloud' : 'device', detail: 'Model not downloaded', online: true }} onAddFiles={() => {}} suggestFor={grouping ? newDoc.id : undefined} />
}

const wait = () => new Promise<void>((r) => setTimeout(r, 600))

function WireHome() {
  const [q] = useSearchParams()
  return <HomeScreen defaultOpen={q.get('dialog') === 'open'} actions={{ google: wait, signIn: wait, signUp: wait, reset: wait }} />
}

function LiveDocs() {
  const user = useUser()
  const uid = user?.uid
  const [params, setParams] = useSearchParams()
  const [seen, setSeen] = useState<{ uid: string; value: boolean }>()
  const marked = useRef(false)
  // The library shows at once; the walkthrough starts when the flag resolves to unseen.
  useEffect(() => {
    if (!uid) return
    let live = true
    void tutorialSeen(uid).then((value) => {
      if (live) setSeen((current) => current?.uid === uid ? current : { uid, value })
    })
    return () => { live = false }
  }, [uid])
  if (user === undefined) return null
  if (!user) return <Navigate to="/" replace />
  const done = async () => {
    if (marked.current) return
    marked.current = true
    setSeen({ uid: user.uid, value: true })
    setParams({}, { replace: true })
    await markTutorialSeen(user.uid)
    marked.current = false
  }
  return <LiveLibrary uid={user.uid} walkthrough={params.get('tour') === '1' || (seen?.uid === user.uid && !seen.value)} onWalkthroughDone={() => void done()} />
}

function LiveDoc() {
  const { id = '' } = useParams()
  const user = useUser()
  if (user === undefined) return null
  return user ? <Document key={id} uid={user.uid} docId={id} /> : <Navigate to="/" replace />
}

// / , /docs and /docs/:id are live; /wireframes/* stay on sample data.
export default function App() {
  // Both flags survive route changes and reset when the page reloads.
  const homeWalkthroughSeen = useRef(false)
  const libraryOpened = useRef(false)
  if (missingConfig(import.meta.env).length) return <SetupMessage />
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SignIn homeWalkthroughSeen={homeWalkthroughSeen} libraryOpened={libraryOpened} />} />
        <Route path="/tutorial" element={<Navigate to="/docs?tour=1" replace />} />
        <Route path="/docs" element={<LiveDocs />} />
        <Route path="/docs/:id" element={<LiveDoc />} />
        <Route path="/wireframes" element={<Index />} />
        <Route path="/wireframes/board" element={<Board />} />
        <Route path="/wireframes/home" element={<WireHome />} />
        <Route path="/wireframes/library" element={<Library />} />
        <Route path="/wireframes/document" element={<WireframeDocument />} />
        <Route path="/wireframes/setup" element={<SetupMessage />} />
      </Routes>
      <Toaster position="bottom-center" />
    </BrowserRouter>
  )
}
