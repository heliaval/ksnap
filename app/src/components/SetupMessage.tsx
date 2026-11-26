export default function SetupMessage() {
  return (
    <main className="mx-auto max-w-xl px-4 py-16 md:px-6 md:py-24">
      <h1 className="text-[1.5rem] font-semibold tracking-tight">kSnap needs its Firebase settings</h1>
      <p className="mt-3 leading-relaxed text-muted-foreground">
        This build has no Firebase configuration, so sign-in and storage are switched off. Add your project's values to a local
        env file and restart the dev server.
      </p>
      <pre className="mt-6 overflow-x-auto rounded-[6px] border border-border bg-card p-4 font-mono text-[0.8125rem] leading-6">
{`cp .env.example .env.local
# fill in the VITE_FIREBASE_* values
npm run dev`}
      </pre>
      <p className="mt-4 text-[0.8125rem] text-muted-foreground">The values are in the Firebase console under Project settings, then Your apps.</p>
    </main>
  )
}
