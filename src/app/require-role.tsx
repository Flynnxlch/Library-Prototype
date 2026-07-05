import type { ReactNode } from 'react'
import { ShieldAlert } from 'lucide-react'
import { PageTransition } from '@/components/ui/page-transition'
import { useSession } from '@/lib/session'
import { ROLE_LABEL, type Role } from '@/lib/types'

// Frontend mirror of middleware/rbac.go: role rank check, not set membership.
// The real authority is always the Go API — this only shapes the UI.
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { can } = useSession()
  if (can(role)) return <>{children}</>
  return (
    <PageTransition>
      <div className="mx-auto mt-16 max-w-md rounded-card border-2 border-ink bg-paper p-8 text-center shadow-rest">
        <ShieldAlert className="mx-auto size-10 text-alert" />
        <h1 className="mt-4 font-display text-xl font-extrabold uppercase">403 — Akses Ditolak</h1>
        <p className="mt-2 text-sm text-ink/70">
          Halaman ini membutuhkan role <span className="font-mono">{ROLE_LABEL[role]}</span> ke atas.
        </p>
      </div>
    </PageTransition>
  )
}
