import { useState } from 'react'
import { Link, useNavigate } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { LogOut } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAuthenticatedSession } from '@/lib/session'
import { NAV_BY_ROLE } from '@/app/nav-items'

const COLLAPSED_WIDTH = 72
const EXPANDED_WIDTH = 240

export interface SidebarProps {
  pathname: string
}

// Self-contained nav rail. It always sits minimized as an icon strip;
// hovering peeks the full-width panel as an overlay so it never shifts the
// main content underneath. The bottom slot is the Keluar (logout) action —
// the previous manual expand/collapse toggle is gone.
export function Sidebar({ pathname }: SidebarProps) {
  const { role, logout } = useAuthenticatedSession()
  const navigate = useNavigate()
  const [hovered, setHovered] = useState(false)

  return (
    <div
      className="relative hidden h-full shrink-0 md:block"
      style={{ width: COLLAPSED_WIDTH }}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      <motion.aside
        animate={{ width: hovered ? EXPANDED_WIDTH : COLLAPSED_WIDTH }}
        transition={{ type: 'spring', stiffness: 340, damping: 32 }}
        className={cn(
          'absolute inset-y-0 left-0 z-30 flex flex-col overflow-hidden border-r-2 border-ink bg-paper',
          hovered && 'shadow-hover',
        )}
      >
        <nav className="flex flex-1 flex-col gap-2 overflow-y-auto p-3">
          {NAV_BY_ROLE[role].map((item) => {
            // Every nav target is a leaf page; Katalog also owns /books/:id.
            const active =
              item.to === '/' ? pathname === '/' || pathname.startsWith('/books') : pathname === item.to
            return (
              <Link
                key={item.to}
                to={item.to}
                title={item.label}
                className={cn(
                  'flex items-center gap-3 rounded-control border-2 px-3 py-2 font-display text-sm font-bold uppercase tracking-wide',
                  'transition-[transform,box-shadow,background-color] duration-150 motion-reduce:transform-none',
                  active
                    ? 'translate-x-[2px] translate-y-[2px] border-ink bg-primary text-paper shadow-pressed'
                    : 'border-transparent text-ink/80 hover:border-ink hover:bg-canvas hover:shadow-rest hover:-translate-x-0.5 hover:-translate-y-0.5',
                )}
              >
                {item.icon}
                {hovered && <span className="truncate">{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        <button
          type="button"
          onClick={() => {
            logout()
            void navigate({ to: '/login' })
          }}
          title="Keluar"
          className={cn(
            'flex items-center gap-3 border-t-2 border-line px-4 py-4 font-display text-sm font-bold uppercase tracking-wide text-ink/70',
            'transition-colors hover:bg-alert hover:text-paper',
          )}
        >
          <LogOut className="size-4 shrink-0" />
          {hovered && <span className="truncate">Keluar</span>}
        </button>
      </motion.aside>
    </div>
  )
}
