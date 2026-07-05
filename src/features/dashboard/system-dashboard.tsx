import { Link } from '@tanstack/react-router'
import { ArrowRight, MonitorCog, ScrollText, UserCog } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageTransition } from '@/components/ui/page-transition'
import { Skeleton } from '@/components/ui/skeleton'
import { StampBadge } from '@/components/ui/stamp-badge'
import { useAuthenticatedSession } from '@/lib/session'
import { ROLE_LABEL } from '@/lib/types'
import { useLeaderboardStats } from '@/features/leaderboard/api'
import { useLogs } from '@/features/logs/api'
import { useSettings } from '@/features/system/api'

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-card border-2 border-ink bg-paper p-4 shadow-rest">
      <p className="font-display text-2xl font-extrabold">{value}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink/60">{label}</p>
    </div>
  )
}

// System Admin dashboard: platform health, latest audit-log entries, and
// the current system-control state. No katalog/circulation here.
export function SystemDashboardPage() {
  const { user } = useAuthenticatedSession()
  const { data: stats } = useLeaderboardStats()
  const { data: logs, isLoading: logsLoading } = useLogs(1)
  const { data: settings } = useSettings()

  return (
    <PageTransition>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Dashboard Sistem</h1>
        <p className="mt-1 text-sm text-ink/70">Halo, {user.nama} — pemantauan sistem dan jejak audit.</p>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Buku" value={stats?.totalBuku ?? '…'} />
        <StatCard label="Total Anggota" value={stats?.totalAnggota ?? '…'} />
        <StatCard label="Total Peminjaman" value={stats?.totalPeminjaman ?? '…'} />
        <StatCard label="Log Tercatat" value={logs?.meta.total ?? '…'} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base uppercase">Log Terbaru</CardTitle>
            <Button asChild variant="secondary" size="sm">
              <Link to="/logs">Semua Log <ArrowRight /></Link>
            </Button>
          </CardHeader>
          <CardContent>
            {logsLoading || !logs ? (
              <Skeleton className="h-40" />
            ) : (
              <ul className="space-y-2">
                {logs.items.map((log) => (
                  <li key={log.id} className="flex items-center justify-between gap-3 rounded-control border-2 border-line bg-canvas px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm">{log.detail}</p>
                      <p className="font-mono text-[10px] text-ink/60">
                        {log.aktor} · {ROLE_LABEL[log.role]} ·{' '}
                        {new Date(log.timestamp).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}
                      </p>
                    </div>
                    <StampBadge tone="neutral">{log.aksi}</StampBadge>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-6">
          <Card className="bg-canvas">
            <CardHeader>
              <CardTitle className="text-base uppercase">Status Sistem</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-wider text-ink/70">Maintenance</span>
                <StampBadge tone={settings?.maintenanceMode ? 'alert' : 'success'}>
                  {settings?.maintenanceMode ? 'Aktif' : 'Nonaktif'}
                </StampBadge>
              </div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase tracking-wider text-ink/70">Pendaftaran</span>
                <StampBadge tone={settings?.registrationOpen ? 'success' : 'alert'}>
                  {settings?.registrationOpen ? 'Dibuka' : 'Ditutup'}
                </StampBadge>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-canvas">
            <CardHeader>
              <CardTitle className="text-base uppercase">Akses Cepat</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button asChild variant="secondary" className="justify-start">
                <Link to="/logs"><ScrollText /> Log Aktivitas</Link>
              </Button>
              <Button asChild variant="secondary" className="justify-start">
                <Link to="/system/control"><MonitorCog /> Kontrol Sistem</Link>
              </Button>
              <Button asChild variant="secondary" className="justify-start">
                <Link to="/system/members"><UserCog /> Kelola Anggota</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </PageTransition>
  )
}
