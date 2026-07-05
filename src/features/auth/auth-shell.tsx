import type { ReactNode } from 'react'
import { BookOpen } from 'lucide-react'

// Shared centered frame for login/register/forgot-password — the only
// screens rendered outside the authenticated AppLayout shell.
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: string; children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-col items-center justify-center bg-canvas p-6 text-ink">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex size-11 items-center justify-center rounded-card border-2 border-ink bg-primary text-paper shadow-rest">
          <BookOpen className="size-5" />
        </span>
        <span>
          <span className="block font-display text-xl font-extrabold uppercase tracking-tight">Lana-Boken</span>
          <span className="block font-mono text-[10px] uppercase tracking-widest text-ink/60">
            SIP-FST · Perpustakaan
          </span>
        </span>
      </div>

      <div className="w-full max-w-md rounded-card border-2 border-ink bg-paper p-6 shadow-rest sm:p-8">
        <h1 className="font-display text-xl font-extrabold uppercase tracking-tight">{title}</h1>
        <p className="mt-1 text-sm text-ink/70">{subtitle}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  )
}
