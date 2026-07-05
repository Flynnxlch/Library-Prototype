import { Link } from '@tanstack/react-router'
import { ArrowRight, BookCopy, ClipboardCheck, Users } from 'lucide-react'
import { LoanStamp } from '@/components/status-stamps'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageTransition } from '@/components/ui/page-transition'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthenticatedSession } from '@/lib/session'
import { cn, formatDate } from '@/lib/utils'
import { useLoans } from '@/features/loans/api'
import { useFines } from '@/features/fines/api'

function StatCard({ label, value, alert = false }: { label: string; value: string | number; alert?: boolean }) {
  return (
    <div className={cn('rounded-card border-2 bg-paper p-4 shadow-rest', alert ? 'border-alert' : 'border-ink')}>
      <p className={cn('font-display text-2xl font-extrabold', alert && 'text-alert')}>{value}</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-widest text-ink/60">{label}</p>
    </div>
  )
}

// Admin Perpustakaan dashboard: the approval workload at a glance —
// pinjam requests, pengembalian requests, and overdue loans.
export function AdminDashboardPage() {
  const { user } = useAuthenticatedSession()
  const { data: pending, isLoading: pendingLoading } = useLoans({ status: 'menunggu', limit: 5 })
  const { data: returning } = useLoans({ status: 'pengembalian', limit: 5 })
  const { data: late } = useLoans({ status: 'terlambat', limit: 5 })
  const { data: fines } = useFines({ page: 1 })

  const unpaidCount = fines ? fines.items.filter((d) => d.status === 'belum_dibayar').length : 0

  return (
    <PageTransition>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Dashboard Admin</h1>
        <p className="mt-1 text-sm text-ink/70">Halo, {user.nama} — antrean sirkulasi yang menunggu keputusan Anda.</p>
      </header>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Pengajuan Pinjam" value={pending?.meta.total ?? '…'} alert={(pending?.meta.total ?? 0) > 0} />
        <StatCard label="Pengajuan Kembali" value={returning?.meta.total ?? '…'} />
        <StatCard label="Terlambat" value={late?.meta.total ?? '…'} alert={(late?.meta.total ?? 0) > 0} />
        <StatCard label="Denda Belum Lunas" value={unpaidCount} />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="text-base uppercase">Antrean Persetujuan</CardTitle>
            <Button asChild variant="secondary" size="sm">
              <Link to="/admin/circulation">Sirkulasi <ArrowRight /></Link>
            </Button>
          </CardHeader>
          <CardContent>
            {pendingLoading ? (
              <Skeleton className="h-40" />
            ) : pending && pending.items.length > 0 ? (
              <ul className="space-y-2">
                {pending.items.map((loan) => (
                  <li key={loan.id} className="flex items-center justify-between gap-3 rounded-control border-2 border-line bg-canvas px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-bold">{loan.bukuJudul}</p>
                      <p className="font-mono text-[10px] text-ink/60">
                        {loan.anggotaNama} · diajukan {formatDate(loan.diajukanPada)}
                      </p>
                    </div>
                    <LoanStamp status={loan.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink/60">Tidak ada pengajuan pinjam yang menunggu. Kerja bagus!</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-canvas">
          <CardHeader>
            <CardTitle className="text-base uppercase">Akses Cepat</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            <Button asChild variant="secondary" className="justify-start">
              <Link to="/admin/circulation"><ClipboardCheck /> Sirkulasi</Link>
            </Button>
            <Button asChild variant="secondary" className="justify-start">
              <Link to="/admin/books"><BookCopy /> Kelola Buku</Link>
            </Button>
            <Button asChild variant="secondary" className="justify-start">
              <Link to="/admin/users"><Users /> Kelola User</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  )
}
