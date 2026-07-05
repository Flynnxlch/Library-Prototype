import { cn } from '@/lib/utils'

// Cover placeholder rendered when `buku.cover_url` is null (the mock has
// no Supabase Storage). Deterministic fill per book keeps the shelf varied.
const FILLS = ['bg-primary', 'bg-success', 'bg-secondary', 'bg-alert'] as const

export interface BookCoverProps {
  judul: string
  penulis: string
  coverUrl: string | null
  seed: number
  className?: string
}

function BookCover({ judul, penulis, coverUrl, seed, className }: BookCoverProps) {
  if (coverUrl) {
    return (
      <img
        src={coverUrl}
        alt={`Sampul ${judul}`}
        className={cn('aspect-[3/4] w-full rounded-[6px] border-2 border-ink object-cover', className)}
      />
    )
  }
  const fill = FILLS[seed % FILLS.length]
  const onBrass = fill === 'bg-secondary'
  return (
    <div
      aria-hidden="true"
      className={cn(
        'flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-[6px] border-2 border-ink p-3',
        fill,
        onBrass ? 'text-ink' : 'text-paper',
        className,
      )}
    >
      <div className={cn('h-1.5 w-8 rounded-full', onBrass ? 'bg-ink/60' : 'bg-paper/60')} />
      <p className="font-display text-sm font-extrabold leading-tight [display:-webkit-box] [-webkit-box-orient:vertical] [-webkit-line-clamp:4] overflow-hidden">
        {judul}
      </p>
      <p className="font-mono text-[10px] uppercase tracking-widest opacity-80 truncate">{penulis}</p>
    </div>
  )
}

export { BookCover }
