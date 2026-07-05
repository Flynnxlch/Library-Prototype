import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowUpRight, Crown, Medal, Trophy, X } from 'lucide-react'
import { RatingStars } from '@/components/ui/rating-stars'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useLeaderboardBooks } from '@/features/leaderboard/api'

const ROW_HEIGHT = 56

// Symbol-only ranking: crown for #1, medals for #2–3, numbers after.
function RankSymbol({ rank }: { rank: number }) {
  return (
    <span
      className={cn(
        'flex size-6 shrink-0 items-center justify-center rounded-full border-2 border-ink font-mono text-[10px] font-medium',
        rank === 1 ? 'bg-secondary' : rank <= 3 ? 'bg-canvas' : 'bg-paper',
      )}
      aria-label={`Peringkat ${rank}`}
    >
      {rank === 1 ? (
        <Crown className="size-3.5" aria-hidden="true" />
      ) : rank <= 3 ? (
        <Medal className="size-3.5" aria-hidden="true" />
      ) : (
        rank
      )}
    </span>
  )
}

export interface LeaderboardPanelProps {
  onClose: () => void
}

// Independent right-rail companion to the Katalog page — the top-rated books
// only (no member ranking). Fixed at the pagination limit of 5 (CLAUDE.md
// §14) with fixed-height rows so the panel never resizes as data loads.
export function LeaderboardPanel({ onClose }: LeaderboardPanelProps) {
  const { data: books, isLoading } = useLeaderboardBooks('rating', 1)

  const rowCount = books?.items.length ?? 0
  const fillerCount = Math.max(0, 5 - rowCount)

  return (
    <motion.aside
      initial={{ opacity: 0, x: 32 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 32 }}
      transition={{ type: 'spring', stiffness: 340, damping: 32 }}
      className="hidden h-full w-72 shrink-0 flex-col border-l-2 border-ink bg-paper lg:flex"
    >
      <div className="flex items-center justify-between gap-2 border-b-2 border-ink p-4">
        <span className="flex items-center gap-2 font-display text-sm font-extrabold uppercase tracking-wide">
          <Trophy className="size-4" aria-hidden="true" /> Leaderboard
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup leaderboard"
          className="rounded-control border-2 border-ink bg-canvas p-1 transition-colors hover:bg-alert hover:text-paper"
        >
          <X className="size-3.5" />
        </button>
      </div>

      <p className="px-4 pt-4 font-mono text-[10px] uppercase tracking-widest text-ink/50">
        Buku rating tertinggi
      </p>

      <div className="min-h-0 flex-1 overflow-y-auto p-4 pt-2">
        {isLoading ? (
          <div className="flex flex-col gap-2">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} style={{ height: ROW_HEIGHT }} />
            ))}
          </div>
        ) : (
          <ul className="flex flex-col">
            <AnimatePresence mode="popLayout" initial={false}>
              {books?.items.map((b, i) => (
                <motion.li
                  key={b.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  style={{ height: ROW_HEIGHT }}
                  className="flex items-center gap-3 border-b border-line"
                >
                  <RankSymbol rank={i + 1} />
                  <Link to="/books/$bookId" params={{ bookId: String(b.id) }} className="min-w-0 flex-1 hover:text-primary">
                    <p className="truncate font-display text-xs font-bold">{b.judul}</p>
                    <span className="flex items-center gap-1.5">
                      <RatingStars value={b.averageRating} size={11} />
                      <span className="font-mono text-[10px] text-ink/60">{b.averageRating.toFixed(1)}</span>
                    </span>
                  </Link>
                </motion.li>
              ))}
            </AnimatePresence>
            {Array.from({ length: fillerCount }, (_, i) => (
              <li key={`filler-${i}`} aria-hidden="true" style={{ height: ROW_HEIGHT }} className="border-b border-line last:border-0" />
            ))}
          </ul>
        )}
      </div>

      <div className="border-t-2 border-line p-4">
        <Link
          to="/leaderboard"
          aria-label="Lihat leaderboard selengkapnya"
          title="Lihat selengkapnya"
          className="flex items-center justify-center rounded-control border-2 border-ink bg-canvas py-2 shadow-rest transition-[transform,box-shadow] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hover motion-reduce:transform-none"
        >
          <ArrowUpRight className="size-4" />
        </Link>
      </div>
    </motion.aside>
  )
}
