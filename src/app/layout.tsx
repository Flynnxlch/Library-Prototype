import { useRef, useState } from 'react'
import { Navigate, useRouterState } from '@tanstack/react-router'
import { AnimatePresence } from 'framer-motion'
import { AnimatedOutlet } from '@/app/animated-outlet'
import { Navbar } from '@/app/navbar'
import { Sidebar } from '@/app/sidebar'
import { ProfileWindow } from '@/components/profile-window'
import { LeaderboardPanel } from '@/features/leaderboard/leaderboard-panel'
import { useSession } from '@/lib/session'

// Authenticated shell. The Navbar spans the FULL top edge; the Sidebar,
// scrolling <main> and the Leaderboard panel sit in a row underneath it,
// all fixed — only <main> scrolls. The sidebar stays minimized and peeks on
// hover. Opening Katalog auto-opens the leaderboard (User only); otherwise
// the leaderboard keeps its own Navbar toggle.
export function AppLayout() {
  const { user } = useSession()
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const isCatalog = pathname === '/'

  const [leaderboardOpen, setLeaderboardOpen] = useState(isCatalog)
  const [profileOpen, setProfileOpen] = useState(false)

  // The floating profile window drags freely but only inside this row.
  const contentRef = useRef<HTMLDivElement>(null)

  // Auto-open the leaderboard when entering Katalog (render-time state
  // adjustment, not an effect).
  const [prevIsCatalog, setPrevIsCatalog] = useState(isCatalog)
  if (isCatalog !== prevIsCatalog) {
    setPrevIsCatalog(isCatalog)
    setLeaderboardOpen(isCatalog)
  }

  if (!user) return <Navigate to="/login" />

  // Only the `user` role gets a leaderboard — staff roles manage the library,
  // they don't compete in it.
  const showLeaderboard = user.role === 'user'

  return (
    <div className="flex h-svh flex-col overflow-hidden bg-canvas text-ink">
      <Navbar
        leaderboardEnabled={showLeaderboard}
        leaderboardOpen={showLeaderboard && leaderboardOpen}
        onToggleLeaderboard={() => setLeaderboardOpen((o) => !o)}
        profileOpen={profileOpen}
        onToggleProfile={() => setProfileOpen((o) => !o)}
      />

      <div ref={contentRef} className="relative mx-auto flex min-h-0 w-full max-w-[1600px] flex-1">
        <Sidebar pathname={pathname} />

        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto p-5 md:p-8">
          <AnimatePresence mode="wait">
            <AnimatedOutlet key={pathname} />
          </AnimatePresence>
        </main>

        <AnimatePresence>
          {showLeaderboard && leaderboardOpen && (
            <LeaderboardPanel key="leaderboard-panel" onClose={() => setLeaderboardOpen(false)} />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {profileOpen && (
            <ProfileWindow key="profile-window" constraintsRef={contentRef} onClose={() => setProfileOpen(false)} />
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
