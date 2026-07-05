import { Link } from '@tanstack/react-router'
import { BookMarked, HandCoins, Library, PackageCheck } from 'lucide-react'
import { LoanStamp } from '@/components/status-stamps'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageTransition } from '@/components/ui/page-transition'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthenticatedSession } from '@/lib/session'
import { cn, formatDate, formatRupiah } from '@/lib/utils'
import { useMemberDetail } from '@/features/members/api'

function StatCard({ label, value, alert = false }: { label: string; value: string | number; alert?: boolean }) {
  return (
    <div className={cn('rounded-card border-2 bg-paper p-4 shadow-rest', alert ? 'border-alert' : 'border-ink')}>
      <p className={cn('font-display text-2xl font-extrabold', alert && 'text-alert')}>{value}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink/60">{label}</p>
    </div>
  )
}

// Personal dashboard for the `user` role: circulation status at a glance.
export function UserDashboardPage() {
  const { user } = useAuthenticatedSession()
  const { data: detail, isLoading } = useMemberDetail(user.id)

  const openLoans = detail?.loans.filter((l) => ['menunggu', 'dipinjam', 'terlambat', 'pengembalian'].includes(l.status)) ?? []

  return (
    <PageTransition>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Dashboard</h1>
        <p className="mt-1 text-sm text-ink/70">Halo, {user.nama} — ringkasan aktivitas perpustakaan Anda.</p>
      </header>

      {isLoading || !detail ? (
        <Skeleton className="h-24" />
      ) : (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Pinjaman Aktif" value={detail.activeLoanCount} />
          <StatCard label="Terlambat" value={detail.lateCount} alert={detail.lateCount > 0} />
          <StatCard label="Akumulasi Denda" value={formatRupiah(detail.unpaidFineTotal)} alert={detail.unpaidFineTotal > 0} />
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardHeader>
            <CardTitle className="text-base uppercase">Peminjaman Berjalan</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-40" />
            ) : openLoans.length > 0 ? (
              <ul className="space-y-2">
                {openLoans.map((loan) => (
                  <li key={loan.id} className="flex items-center justify-between gap-3 rounded-control border-2 border-line bg-canvas px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold">{loan.bukuJudul}</p>
                      <p className="font-mono text-[10px] text-ink/60">
                        {loan.jatuhTempo ? `jatuh tempo ${formatDate(loan.jatuhTempo)}` : `diajukan ${formatDate(loan.diajukanPada)}`}
                      </p>
                    </div>
                    <LoanStamp status={loan.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink/60">
                Tidak ada peminjaman berjalan. Ajukan lewat Katalog — pengajuan Anda menunggu persetujuan Admin
                Perpustakaan.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-canvas">
          <CardHeader>
            <CardTitle className="text-base uppercase">Akses Cepat</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button asChild variant="secondary" className="justify-start">
              <Link to="/"><Library /> Jelajahi Katalog</Link>
            </Button>
            <Button asChild variant="secondary" className="justify-start">
              <Link to="/loans"><BookMarked /> Peminjaman Saya</Link>
            </Button>
            <Button asChild variant="secondary" className="justify-start">
              <Link to="/returns"><PackageCheck /> Pengembalian</Link>
            </Button>
            <Button asChild variant="secondary" className="justify-start">
              <Link to="/fines"><HandCoins /> Denda Saya</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  )
}
