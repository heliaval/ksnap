import FloatingLines from '@/components/ui/floating-lines'
import { readBgProfile } from '@/lib/bgProfile'

const LINES = ['#000000']

/** Calm black strands behind the Library. Decoration only: no pointer input, still under reduced motion. */
export default function LibraryBackground() {
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  const { dpr, strands } = readBgProfile()
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh print:hidden">
      <FloatingLines
        lightMode
        linesGradient={LINES}
        lineCount={strands.lineCount}
        lineWidth={strands.lineWidth}
        animationSpeed={0.25}
        opacity={strands.opacity}
        glow={0.4}
        depthOfField={0.1}
        edgeFade={0.3}
        interactive={false}
        clickSwirl={false}
        parallax={false}
        intro={!still}
        dpr={dpr}
      />
    </div>
  )
}
