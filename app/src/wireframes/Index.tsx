import { Link } from 'react-router'

interface Group { title: string; links: { to: string; label: string; note: string }[] }

export const groups: Group[] = [
  { title: 'Home', links: [{ to: '/wireframes/home', label: 'Home', note: 'Home. Open at 375 px and 1280 px.' }, { to: '/wireframes/home?dialog=open', label: 'Sign-in card', note: 'Sign-in card open.' }] },
  {
    title: 'Library',
    links: [
      { to: '/wireframes/library?state=empty', label: 'Empty', note: 'No documents yet, with a way to start the first one.' },
      { to: '/wireframes/library', label: 'With documents', note: 'Three documents with tags, newest first.' },
      { to: '/wireframes/library?search=idle', label: 'Search, idle', note: 'Plain-language search field with an example question.' },
      { to: '/wireframes/library?search=searching', label: 'Search, searching', note: 'Row-shaped skeleton while Gemini Nano on the laptop looks.' },
      { to: '/wireframes/library?search=results', label: 'Search, results', note: 'Matching row with why it matched, Searched on device.' },
      { to: '/wireframes/library?search=none', label: 'Search, no matches', note: 'One sentence and a way to clear.' },
      { to: '/wireframes/library?state=grouping', label: 'Page grouping suggestion', note: 'A new single-page document with Suggested on device, Add to that document or Keep separate.' },
    ],
  },
  {
    title: 'Document, desktop',
    links: [
      { to: '/wireframes/document?state=done', label: 'All pages done', note: 'Photo on the left, lines on the right, Read in cloud, Filed on device with tags.' },
      { to: '/wireframes/document?state=states', label: 'Reading and error', note: 'One page reading as a skeleton, one failed with Retry. Simulate arrival fills it in.' },
      { to: '/wireframes/document?state=math', label: 'LaTeX problems', note: 'A line that will not render with Fix LaTeX, one fixed on device, one in edit mode, a table.' },
      { to: '/wireframes/document?state=sticky', label: 'Sticky note', note: 'Two notes in a row on a mint card with a khaki border, tags under them, the photos and lines below.' },
      { to: '/wireframes/document?state=homework', label: 'Homework', note: 'A ruled strip with subject, assignment and questions answered above the lines. The fields are editable.' },
      { to: '/wireframes/document?state=giftcard', label: 'Gift card', note: 'The photo cropped to the card at 1.586 to 1, fields beside it.' },
      { to: '/wireframes/document?state=pass', label: 'Pass or ticket', note: 'The photo cropped to a long strip, event, date, time and seat beside it.' },
      { to: '/wireframes/document?state=receipt', label: 'Receipt', note: 'Item rows as aligned columns, no photo.' },
    ],
  },
  { title: 'Document, phone', links: [{ to: '/wireframes/document?state=group', label: 'Page grouping suggestion', note: 'After Reading finishes, a strip suggests adding the page to an existing document. Open at 390 px.' }, { to: '/wireframes/document?state=capture', label: 'Just captured', note: 'Thumbnail strip, Add page with the camera, a page reading. Open at 390 px.' }] },
  {
    title: 'On-device control',
    links: [
      { to: '/wireframes/document?state=done&device=unavailable', label: 'Unavailable', note: 'Cloud only.' },
      { to: '/wireframes/document?state=done&device=ready', label: 'Ready to turn on', note: 'Turn on starts a simulated download.' },
      { to: '/wireframes/document?state=done&device=downloading', label: 'Downloading at 42%', note: 'Progress bar held at 42%.' },
      { to: '/wireframes/document?state=done&device=on', label: 'On', note: 'Slate label, on-device fixes available.' },
    ],
  },
  { title: 'File rejected', links: [{ to: '/wireframes/document?state=done&toast=heic', label: 'HEIC file', note: 'A toast explains why the laptop file picker refused the file.' }] },
  { title: 'Print preview', links: [{ to: '/wireframes/document?state=receipt&print=1', label: 'Receipt on paper', note: 'The print layout on screen. Chem and math open the same way from the Preview print button.' }] },
  { title: 'Setup message', links: [{ to: '/wireframes/setup', label: 'Missing Firebase config', note: 'What a build without Firebase settings shows.' }] },
]

export default function Index() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 md:px-6 md:py-14">
      <h1 className="text-[1.5rem] font-semibold tracking-tight">Wireframes</h1>
      <p className="mt-2 text-muted-foreground">Every screen and state, built from the real components with sample data.</p>
      <Link to="/wireframes/board" className="mt-4 inline-block font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring">Board: every screen side by side</Link>
      <div className="mt-10 space-y-8">
        {groups.map((g, n) => (
          <section key={g.title} aria-labelledby={`g${n}`} className="grid gap-x-8 md:grid-cols-[11rem_1fr]">
            <h2 id={`g${n}`} className="pt-3 text-[1.125rem] font-medium">{g.title}</h2>
            <ul className="border-t border-border">
              {g.links.map((l) => (
                <li key={l.to} className="border-b border-border">
                  <Link to={l.to} className="block px-2 py-3 outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
                    <span className="font-medium">{l.label}</span>
                    <span className="block text-[0.8125rem] text-muted-foreground">{l.note}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  )
}
