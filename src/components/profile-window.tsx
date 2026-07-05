import { useState, type RefObject } from 'react'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { CircleUserRound, GripHorizontal, Minus, Square, X } from 'lucide-react'
import { StampBadge } from '@/components/ui/stamp-badge'
import { Skeleton } from '@/components/ui/skeleton'
import * as api from '@/lib/mock/api'
import { useAuthenticatedSession } from '@/lib/session'
import { accountLabel } from '@/lib/types'
import { cn, formatDate, formatRupiah } from '@/lib/utils'

export interface ProfileWindowProps {
  constraintsRef: RefObject<HTMLDivElement | null>
  onClose: () => void
}

// Floating profile "window": hovers above the page, draggable anywhere
// inside the main content area (its parent constraint), minimizable to a
// title bar, and closable. Toggled from the Navbar profile button.
export function ProfileWindow({ constraintsRef, onClose }: ProfileWindowProps) {
  const { user, role } = useAuthenticatedSession()
  const [minimized, setMinimized] = useState(false)

  const { data: detail, isLoading } = useQuery({
    queryKey: ['members', 'detail', user.id],
    queryFn: () => api.getMemberDetail(user.id),
  })

  return (
    <motion.section
      role="dialog"
      aria-label="Profil"
      drag
      dragConstraints={constraintsRef}
      dragElastic={0.05}
      dragMomentum={false}
      initial={{ opacity: 0, scale: 0.95, y: 12 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 12 }}
      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
      className="absolute right-6 top-6 z-50 w-80 max-w-[calc(100%-3rem)] rounded-card border-2 border-ink bg-paper shadow-hover"
    >
      <header className="flex cursor-grab items-center justify-between gap-2 rounded-t-[8px] border-b-2 border-ink bg-primary px-3 py-2 text-paper active:cursor-grabbing">
        <span className="flex min-w-0 items-center gap-2 font-display text-xs font-extrabold uppercase tracking-wide">
          <CircleUserRound className="size-4 shrink-0" /> Profil
        </span>
        <span className="flex items-center gap-1.5">
          <GripHorizontal className="size-4 opacity-50" aria-hidden="true" />
          <button
            type="button"
            onClick={() => setMinimized((m) => !m)}
            aria-label={minimized ? 'Pulihkan jendela profil' : 'Minimalkan jendela profil'}
            className="rounded-[4px] border-2 border-paper/70 p-0.5 transition-colors hover:bg-paper hover:text-ink"
          >
            {minimized ? <Square className="size-3" /> : <Minus className="size-3" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela profil"
            className="rounded-[4px] border-2 border-paper/70 p-0.5 transition-colors hover:bg-alert hover:text-paper"
          >
            <X className="size-3" />
          </button>
        </span>
      </header>

      <div className={cn('overflow-hidden transition-all', minimized ? 'max-h-0' : 'max-h-[28rem]')}>
        <div className="p-4">
          <p className="font-display text-lg font-extrabold leading-tight">{user.nama}</p>
          <p className="mt-0.5 font-mono text-[11px] uppercase tracking-widest text-ink/60">{user.nim}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StampBadge tone={role === 'user' ? 'neutral' : role === 'admin_perpustakaan' ? 'secondary' : 'primary'}>
              {accountLabel(role, user.tipe)}
            </StampBadge>
          </div>

          <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 font-mono text-xs">
            <div className="col-span-2">
              <dt className="uppercase tracking-widest text-ink/50">Email</dt>
              <dd className="mt-0.5 truncate">{user.email}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-widest text-ink/50">Bergabung</dt>
              <dd className="mt-0.5">{formatDate(user.bergabungPada)}</dd>
            </div>
            <div>
              <dt className="uppercase tracking-widest text-ink/50">Status</dt>
              <dd className="mt-0.5 capitalize">{user.status}</dd>
            </div>
          </dl>

          {role !== 'system_admin' && (
            <div className="mt-4 border-t-2 border-line pt-3">
              {isLoading || !detail ? (
                <Skeleton className="h-16" />
              ) : (
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="rounded-control border-2 border-line bg-canvas p-2">
                    <p className="font-display text-lg font-extrabold">{detail.activeLoanCount}</p>
                    <p className="font-mono text-[9px] uppercase tracking-wider text-ink/60">Pinjaman</p>
                  </div>
                  <div className="rounded-control border-2 border-line bg-canvas p-2">
                    <p className="font-display text-lg font-extrabold">{detail.lateCount}</p>
                    <p className="font-mono text-[9px] uppercase tracking-wider text-ink/60">Terlambat</p>
                  </div>
                  <div className="rounded-control border-2 border-line bg-canvas p-2">
                    <p className={cn('font-display text-sm font-extrabold leading-6', detail.unpaidFineTotal > 0 && 'text-alert')}>
                      {formatRupiah(detail.unpaidFineTotal)}
                    </p>
                    <p className="font-mono text-[9px] uppercase tracking-wider text-ink/60">Denda</p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </motion.section>
  )
}
