import { useEffect, useRef, useState } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from 'react-router'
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
import TutorialScreen from '@/screens/TutorialScreen'
import mark from '@/assets/brand/ksnap-mark.svg'
import wordmark from '@/assets/brand/ksnap-wordmark.svg'
import Index from '@/wireframes/Index'
import Board from '@/wireframes/Board'
import WireframeDocument from '@/wireframes/WireframeDocument'

function Library() {
  const [q] = useSearchParams()
  const search = q.get('search')
  const phase = search === 'searching' || search === 'results' || search === 'none' ? search : 'idle'
  const grouping = q.get('state') === 'grouping'
  return <LibraryScreen key={q.toString()} docs={q.get('state') === 'empty' ? [] : grouping ? [newDoc, ...docs] : docs} account={stubAccount} initialSearch={phase} status={{ model: MODEL_NAME, where: q.get('where') === 'cloud' ? 'cloud' : 'device', detail: 'Model not downloaded', online: true }} onAddFiles={() => {}} suggestFor={grouping ? newDoc.id : undefined} />
}

const wait = () => new Promise<void>((r) => setTimeout(r, 600))

function WireHome() {
  const [q] = useSearchParams()
  return <HomeScreen defaultOpen={q.get('dialog') === 'open'} actions={{ google: wait, signIn: wait, signUp: wait, reset: wait }} />
}

function TutorialPage({ onDone }: { onDone: () => void }) {
  return (
    <>
      <header className="mx-auto flex h-14 max-w-6xl items-center px-4 md:px-6">
        <Link to="/" aria-label="kSnap, home" className="flex items-center gap-2 pointer-coarse:min-h-11">
          <img src={mark} alt="" className="h-5 w-auto" />
          <img src={wordmark} alt="" className="h-3 w-auto" />
        </Link>
      </header>
      <TutorialScreen onDone={onDone} />
    </>
  )
}

function LiveDocs() {
  const user = useUser()
  const uid = user?.uid
  const [seen, setSeen] = useState<boolean>()
  useEffect(() => {
    if (!uid) return
    let live = true
    void tutorialSeen(uid).then((v) => live && setSeen(v))
    return () => { live = false }
  }, [uid])
  if (user === undefined) return null
  if (!user) return <Navigate to="/" replace />
  if (seen === undefined) return null
  return seen ? <LiveLibrary uid={user.uid} /> : <Navigate to="/tutorial" replace />
}

function LiveTutorial() {
  const user = useUser()
  const navigate = useNavigate()
  const leaving = useRef(false)
  if (user === undefined) return null
  if (!user) return <Navigate to="/" replace />
  const onDone = async () => {
    if (leaving.current) return
    leaving.current = true
    await markTutorialSeen(user.uid)
    navigate('/docs')
  }
  return <TutorialPage onDone={() => { void onDone() }} />
}

function WireTutorial() {
  const navigate = useNavigate()
  return <TutorialPage onDone={() => navigate('/wireframes')} />
}

function LiveDoc() {
  const { id = '' } = useParams()
  const user = useUser()
  if (user === undefined) return null
  return user ? <Document key={id} uid={user.uid} docId={id} /> : <Navigate to="/" replace />
}

// / , /docs and /docs/:id are live; /wireframes/* stay on sample data.
export default function App() {
  if (missingConfig(import.meta.env).length) return <SetupMessage />
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SignIn />} />
        <Route path="/tutorial" element={<LiveTutorial />} />
        <Route path="/docs" element={<LiveDocs />} />
        <Route path="/docs/:id" element={<LiveDoc />} />
        <Route path="/wireframes" element={<Index />} />
        <Route path="/wireframes/board" element={<Board />} />
        <Route path="/wireframes/home" element={<WireHome />} />
        <Route path="/wireframes/library" element={<Library />} />
        <Route path="/wireframes/document" element={<WireframeDocument />} />
        <Route path="/wireframes/tutorial" element={<WireTutorial />} />
        <Route path="/wireframes/setup" element={<SetupMessage />} />
      </Routes>
      <Toaster position="bottom-center" />
    </BrowserRouter>
  )
}
