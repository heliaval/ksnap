import { BrowserRouter, Navigate, Route, Routes, useParams, useSearchParams } from 'react-router'
import { docs, newDoc, scenarioForDoc } from '@/fixtures'
import { Toaster } from '@/components/ui/sonner'
import SetupMessage from '@/components/SetupMessage'
import { missingConfig } from '@/firebase'
import LibraryScreen from '@/screens/LibraryScreen'
import SignInScreen from '@/screens/SignInScreen'
import SignIn from '@/pages/SignIn'
import LiveLibrary from '@/pages/Library'
import { useUser } from '@/auth'
import Index from '@/wireframes/Index'
import WireframeDocument from '@/wireframes/WireframeDocument'

function Library() {
  const [q] = useSearchParams()
  const search = q.get('search')
  const phase = search === 'searching' || search === 'results' || search === 'none' ? search : 'idle'
  const grouping = q.get('state') === 'grouping'
  return <LibraryScreen key={q.toString()} docs={q.get('state') === 'empty' ? [] : grouping ? [newDoc, ...docs] : docs} initialSearch={phase} suggestFor={grouping ? newDoc.id : undefined} />
}

function LiveDocs() {
  const user = useUser()
  if (user === undefined) return null
  return user ? <LiveLibrary uid={user.uid} /> : <Navigate to="/" replace />
}

function DocById() {
  const { id = '' } = useParams()
  return <WireframeDocument scenario={scenarioForDoc(id)} />
}

// / and /docs are live; /docs/:id renders sample data until Task 7 wires it.
export default function App() {
  if (missingConfig(import.meta.env).length) return <SetupMessage />
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SignIn />} />
        <Route path="/docs" element={<LiveDocs />} />
        <Route path="/docs/:id" element={<DocById />} />
        <Route path="/wireframes" element={<Index />} />
        <Route path="/wireframes/sign-in" element={<SignInScreen />} />
        <Route path="/wireframes/library" element={<Library />} />
        <Route path="/wireframes/document" element={<WireframeDocument />} />
        <Route path="/wireframes/setup" element={<SetupMessage />} />
      </Routes>
      <Toaster position="bottom-center" />
    </BrowserRouter>
  )
}
