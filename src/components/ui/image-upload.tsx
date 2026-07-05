import { useRef } from 'react'
import { ImagePlus, X } from 'lucide-react'
import { cn } from '@/lib/utils'

// Photo-proof picker for return notices and fine payments. In production the
// bytes go to Supabase Storage (CLAUDE.md §5.4); the mock just reads the file
// to a data URL so the admin can view it inline.
function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export interface ImageUploadProps {
  value: string | null
  onChange: (dataUrl: string | null) => void
  disabled?: boolean
  className?: string
}

function ImageUpload({ value, onChange, disabled, className }: ImageUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)

  async function pick(file: File | undefined) {
    if (!file) return
    onChange(await fileToDataUrl(file))
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void pick(e.target.files?.[0])}
      />
      {value ? (
        <div className="relative">
          <img
            src={value}
            alt="Pratinjau bukti"
            className="max-h-52 w-full rounded-control border-2 border-ink bg-canvas object-contain"
          />
          <button
            type="button"
            onClick={() => onChange(null)}
            disabled={disabled}
            aria-label="Hapus foto"
            className="absolute right-2 top-2 rounded-control border-2 border-ink bg-canvas p-1 transition-colors hover:bg-alert hover:text-paper"
          >
            <X className="size-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-control border-2 border-dashed border-ink bg-canvas text-ink/60 transition-colors hover:bg-canvas/60 disabled:opacity-50"
        >
          <ImagePlus className="size-6" />
          <span className="font-mono text-xs uppercase tracking-wider">Unggah foto bukti</span>
        </button>
      )}
    </div>
  )
}

export { ImageUpload }
