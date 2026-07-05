import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Search } from 'lucide-react'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { PageTransition } from '@/components/ui/page-transition'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { StampBadge } from '@/components/ui/stamp-badge'
import { Table, TableBody, TableCell, TableFillerRows, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import * as api from '@/lib/mock/api'
import { TIPE_LABEL, type Tipe } from '@/lib/types'
import { cn, formatRupiah } from '@/lib/utils'
import { useUpdateMemberTipe } from '@/features/members/api'
import { MemberDetailDialog, MemberNameButton } from '@/features/members/member-detail-dialog'

// Kelola User — Admin Perpustakaan monitor over the `user` role: who is
// borrowing which titles, who is late, who owes denda. Click a name for
// the full history.
export function UserManagementPage() {
  const { toast } = useToast()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [detailMemberId, setDetailMemberId] = useState<string | null>(null)
  const updateTipe = useUpdateMemberTipe()

  const { data, isLoading } = useQuery({
    queryKey: ['members', 'stats', { page, q }],
    queryFn: () => api.listMemberStats({ page, q: q || undefined }),
    placeholderData: (prev) => prev,
  })

  return (
    <PageTransition>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Kelola User</h1>
        <p className="mt-1 text-sm text-ink/70">
          Pemantauan anggota role User — pinjaman berjalan, keterlambatan, dan denda. Klik nama untuk riwayat lengkap.
        </p>
      </header>

      <div className="relative mb-5 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/50" />
        <Input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1) }}
          placeholder="Cari nama atau NIM…"
          className="pl-9"
          aria-label="Cari user"
        />
      </div>

      {isLoading ? (
        <Skeleton className="h-64" />
      ) : data && data.items.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama</TableHead>
              <TableHead>NIM / NIP</TableHead>
              <TableHead>Tipe</TableHead>
              <TableHead>Sedang Dipinjam</TableHead>
              <TableHead>Terlambat</TableHead>
              <TableHead>Denda</TableHead>
              <TableHead>Status Akun</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((m) => (
              <TableRow key={m.id}>
                <TableCell>
                  <MemberNameButton nama={m.nama} onClick={() => setDetailMemberId(m.id)} />
                </TableCell>
                <TableCell className="font-mono text-xs">{m.nim}</TableCell>
                <TableCell>
                  <Select
                    value={m.tipe}
                    onValueChange={(v) =>
                      updateTipe.mutate(
                        { id: m.id, tipe: v as Tipe },
                        {
                          onSuccess: () => toast({ tone: 'success', title: 'Tipe diperbarui', message: `${m.nama} kini ${TIPE_LABEL[v as Tipe]}.` }),
                          onError: (err) => {
                            const { title, message } = describeError(err)
                            toast({ tone: 'error', title, message })
                          },
                        },
                      )
                    }
                  >
                    <SelectTrigger className="h-8 w-36" aria-label={`Tipe ${m.nama}`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mahasiswa">{TIPE_LABEL.mahasiswa}</SelectItem>
                      <SelectItem value="mahasiswi">{TIPE_LABEL.mahasiswi}</SelectItem>
                      <SelectItem value="dosen">{TIPE_LABEL.dosen}</SelectItem>
                    </SelectContent>
                  </Select>
                </TableCell>
                <TableCell className="max-w-64">
                  {m.activeTitles.length > 0 ? (
                    <span className="block truncate text-sm" title={m.activeTitles.join(', ')}>
                      {m.activeTitles.join(', ')}
                    </span>
                  ) : (
                    <span className="text-sm text-ink/50">—</span>
                  )}
                </TableCell>
                <TableCell>
                  {m.lateCount > 0 ? (
                    <StampBadge tone="alert">{m.lateCount} buku</StampBadge>
                  ) : (
                    <span className="font-mono text-xs text-ink/50">—</span>
                  )}
                </TableCell>
                <TableCell className={cn('font-mono text-xs', m.unpaidFineTotal > 0 && 'font-bold text-alert')}>
                  {m.unpaidFineTotal > 0 ? formatRupiah(m.unpaidFineTotal) : '—'}
                </TableCell>
                <TableCell>
                  <StampBadge tone={m.status === 'aktif' ? 'success' : 'neutral'}>{m.status}</StampBadge>
                </TableCell>
              </TableRow>
            ))}
            <TableFillerRows count={data.meta.limit - data.items.length} colSpan={7} />
          </TableBody>
        </Table>
      ) : (
        <EmptyState title="Tidak ditemukan" message="Tidak ada user yang cocok dengan pencarian." />
      )}

      {data && (
        <div className="mt-6 flex justify-center">
          <Pagination meta={data.meta} onPageChange={setPage} />
        </div>
      )}

      <MemberDetailDialog anggotaId={detailMemberId} onOpenChange={(open) => { if (!open) setDetailMemberId(null) }} />
    </PageTransition>
  )
}
