import { ChevronLeft, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PaginationMeta } from '@/lib/types'

// Pagination chips (CLAUDE.md §7.6 + §14.4): square chips, active page
// reads as "stamped in" (Primary fill + pressed shadow), meta comes
// straight from the API response — no client-side re-derivation.
export interface PaginationProps {
  meta: PaginationMeta
  onPageChange: (page: number) => void
  className?: string
}

function pageWindow(current: number, totalPages: number): number[] {
  const pages = new Set<number>([1, totalPages, current - 1, current, current + 1])
  return [...pages].filter((p) => p >= 1 && p <= totalPages).sort((a, z) => a - z)
}

const chipBase =
  'inline-flex size-9 cursor-pointer items-center justify-center rounded-control border-2 border-ink font-mono text-sm font-medium ' +
  'transition-[transform,box-shadow,background-color] duration-150 motion-reduce:transform-none disabled:pointer-events-none disabled:opacity-40'

function Pagination({ meta, onPageChange, className }: PaginationProps) {
  if (meta.totalPages <= 1) return null
  const pages = pageWindow(meta.page, meta.totalPages)

  return (
    <nav aria-label="Navigasi halaman" className={cn('flex items-center gap-2', className)}>
      <button
        type="button"
        aria-label="Halaman sebelumnya"
        disabled={meta.page <= 1}
        onClick={() => onPageChange(meta.page - 1)}
        className={cn(chipBase, 'bg-canvas shadow-rest hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hover')}
      >
        <ChevronLeft className="size-4" />
      </button>
      {pages.map((p, i) => (
        <span key={p} className="flex items-center gap-2">
          {i > 0 && pages[i - 1] !== p - 1 && <span className="font-mono text-ink/50">…</span>}
          <button
            type="button"
            aria-current={p === meta.page ? 'page' : undefined}
            onClick={() => onPageChange(p)}
            className={cn(
              chipBase,
              p === meta.page
                ? 'translate-x-[1px] translate-y-[1px] bg-primary text-paper shadow-pressed'
                : 'bg-canvas shadow-rest hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hover',
            )}
          >
            {p}
          </button>
        </span>
      ))}
      <button
        type="button"
        aria-label="Halaman berikutnya"
        disabled={meta.page >= meta.totalPages}
        onClick={() => onPageChange(meta.page + 1)}
        className={cn(chipBase, 'bg-canvas shadow-rest hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hover')}
      >
        <ChevronRight className="size-4" />
      </button>
    </nav>
  )
}

export { Pagination }
