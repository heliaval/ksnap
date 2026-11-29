import { useRef } from 'react'
import { CameraIcon, ImageIcon } from '@phosphor-icons/react'
import { acceptsFile } from '@/lib/image'
import { Button } from '@/components/ui/button'

/** `camera` opens the phone camera; `file` opens the laptop file picker. */
export default function AddPage({ mode, onFile, onReject, className, variant = 'outline' }: { mode: 'camera' | 'file'; onFile?: (f: File) => void; onReject?: (reason: string) => void; className?: string; variant?: 'default' | 'outline' }) {
  const input = useRef<HTMLInputElement>(null)
  function pick(f?: File) {
    if (!f) return
    const r = acceptsFile(f)
    if (r.ok) onFile?.(f)
    else onReject?.(r.reason)
  }
  return (
    <>
      <input
        ref={input}
        type="file"
        accept={mode === 'camera' ? 'image/*' : 'image/jpeg,image/png'}
        capture={mode === 'camera' ? 'environment' : undefined}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }}
      />
      <Button variant={variant} onClick={() => input.current?.click()} className={className}>
        {mode === 'camera' ? <CameraIcon data-icon="inline-start" /> : <ImageIcon data-icon="inline-start" />}
        {mode === 'camera' ? 'Add page' : 'Add page from file'}
      </Button>
    </>
  )
}
