import { Link } from '@tanstack/react-router'
import { BookOpen, CircleUserRound, Trophy } from 'lucide-react'
import { useAuthenticatedSession } from '@/lib/session'
import { accountLabel } from '@/lib/types'
import { cn } from '@/lib/utils'
import { NAV_BY_ROLE } from '@/app/nav-items'

export interface NavbarProps {
  leaderboardEnabled: boolean
  leaderboardOpen: boolean
  onToggleLeaderboard: () => void
  profileOpen: boolean
  onToggleProfile: () => void
}

// Full-width top bar sitting ABOVE the sidebar, main page and leaderboard.
// Owns no layout state itself — everything is passed in from AppLayout.
export function Navbar({
  leaderboardEnabled,
  leaderboardOpen,
  onToggleLeaderboard,
  profileOpen,
  onToggleProfile,
}: NavbarProps) {
  const { user, role } = useAuthenticatedSession()

  return (
    <header className="z-40 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b-2 border-ink bg-paper px-5 py-3">
      <Link to="/" className="flex min-w-0 items-center gap-2">
        <BookOpen className="size-5 shrink-0" />
        <span className="min-w-0">
          <span className="block truncate font-display text-lg font-extrabold uppercase leading-tight tracking-tight">
            Lana-Boken
          </span>
          <span className="hidden truncate font-mono text-[9px] uppercase tracking-widest text-ink/60 sm:block">
            SIP-FST · Perpustakaan
          </span>
        </span>
      </Link>

      {/* Mobile nav — the sidebar is desktop-only */}
      <nav className="flex w-full gap-1 overflow-x-auto md:hidden">
        {NAV_BY_ROLE[role].map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className="shrink-0 rounded-control px-2 py-1 font-mono text-[11px] uppercase hover:bg-canvas"
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-3">
        {leaderboardEnabled && (
          <button
            type="button"
            onClick={onToggleLeaderboard}
            aria-pressed={leaderboardOpen}
            aria-label={leaderboardOpen ? 'Sembunyikan leaderboard' : 'Tampilkan leaderboard'}
            title={leaderboardOpen ? 'Sembunyikan leaderboard' : 'Tampilkan leaderboard'}
            className={cn(
              'hidden items-center justify-center rounded-control border-2 border-ink p-2 transition-[transform,box-shadow,background-color] duration-150 lg:flex',
              'motion-reduce:transform-none',
              leaderboardOpen
                ? 'translate-x-px translate-y-px bg-secondary text-ink shadow-pressed'
                : 'bg-canvas text-ink shadow-rest hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hover',
            )}
          >
            <Trophy className="size-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleProfile}
          aria-pressed={profileOpen}
          title="Profil"
          className={cn(
            'flex items-center gap-2 rounded-control border-2 border-ink px-2 py-1.5 transition-[transform,box-shadow,background-color] duration-150 motion-reduce:transform-none',
            profileOpen
              ? 'translate-x-[1px] translate-y-[1px] bg-primary text-paper shadow-pressed'
              : 'bg-canvas shadow-rest hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hover',
          )}
        >
          <CircleUserRound className="size-4" />
          <span className="hidden text-left sm:block">
            <span className="block font-display text-xs font-bold leading-tight">{user.nama}</span>
            <span
              className={cn(
                'block font-mono text-[9px] uppercase tracking-widest',
                profileOpen ? 'text-paper/70' : 'text-ink/60',
              )}
            >
              {accountLabel(role, user.tipe)}
            </span>
          </span>
        </button>
      </div>
    </header>
  )
}
