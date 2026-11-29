import FloatingLines from '@/components/ui/floating-lines'

const LINES = ['#000000']

/** Calm black strands behind the Library. Decoration only: no pointer input, still under reduced motion. */
export default function LibraryBackground() {
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 print:hidden">
      <FloatingLines
        lightMode
        linesGradient={LINES}
        lineCount={5}
        lineWidth={2}
        animationSpeed={0.25}
        opacity={0.17}
        glow={0.4}
        depthOfField={0.1}
        edgeFade={0.3}
        interactive={false}
        clickSwirl={false}
        parallax={false}
        intro={!still}
        dpr={Math.min(window.devicePixelRatio || 1, 1.5)}
      />
    </div>
  )
}
