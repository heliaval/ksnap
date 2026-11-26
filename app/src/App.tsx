import { BrowserRouter, Route, Routes, useParams, useSearchParams } from 'react-router'
import { docs, scenarioForDoc } from '@/fixtures'
import { Toaster } from '@/components/ui/sonner'
import SetupMessage from '@/components/SetupMessage'
import LibraryScreen from '@/screens/LibraryScreen'
import SignInScreen from '@/screens/SignInScreen'
import Index from '@/wireframes/Index'
import WireframeDocument from '@/wireframes/WireframeDocument'

function Library() {
  const [q] = useSearchParams()
  return <LibraryScreen docs={q.get('state') === 'empty' ? [] : docs} />
}

function DocById() {
  const { id = '' } = useParams()
  return <WireframeDocument scenario={scenarioForDoc(id)} />
}

// The live routes (/, /docs, /docs/:id) render sample data until Tasks 6 to 8 wire them to Firebase.
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<SignInScreen />} />
        <Route path="/docs" element={<Library />} />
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
