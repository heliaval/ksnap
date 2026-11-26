import { useRef } from 'react'
import { CameraIcon, ImageIcon } from '@phosphor-icons/react'
import { Button } from '@/components/ui/button'

/** `camera` opens the phone camera; `file` opens the laptop file picker. */
export default function AddPage({ mode, onFile, onReject, className }: { mode: 'camera' | 'file'; onFile?: (f: File) => void; onReject?: (reason: string) => void; className?: string }) {
  const input = useRef<HTMLInputElement>(null)
  function pick(f?: File) {
    if (!f) return
    // ponytail: wireframe-only type check; Task 2's acceptsFile replaces it.
    if (!/^image\/(jpeg|png)$/.test(f.type)) onReject?.('That file is a ' + (f.type.split('/')[1] || 'unknown').toUpperCase() + ' image. Choose a JPEG or PNG photo.')
    else onFile?.(f)
  }
  return (
    <>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png"
        capture={mode === 'camera' ? 'environment' : undefined}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }}
      />
      <Button variant="outline" onClick={() => input.current?.click()} className={className}>
        {mode === 'camera' ? <CameraIcon data-icon="inline-start" /> : <ImageIcon data-icon="inline-start" />}
        {mode === 'camera' ? 'Add page' : 'Add page from file'}
      </Button>
    </>
  )
}
