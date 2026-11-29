import FloatingLines from '@/components/ui/floating-lines'

const LINES = ['#000000']

/** Faint black strands behind the Library. Decoration only: no pointer input, still under reduced motion. */
export default function LibraryBackground() {
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 print:hidden">
      <FloatingLines
        lightMode
        linesGradient={LINES}
        lineCount={5}
        animationSpeed={0.25}
        opacity={0.08}
        glow={0}
        edgeFade={0.9}
        interactive={false}
        clickSwirl={false}
        parallax={false}
        intro={!still}
        dpr={Math.min(window.devicePixelRatio || 1, 1.5)}
      />
    </div>
  )
}
