import { useState } from 'react'
import { Info, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { PageTransition } from '@/components/ui/page-transition'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { StampBadge } from '@/components/ui/stamp-badge'
import { Table, TableBody, TableCell, TableFillerRows, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ROLE_LABEL, type Anggota } from '@/lib/types'
import { formatDate } from '@/lib/utils'
import { useMembers } from '@/features/members/api'
import { SystemMemberDialog } from '@/features/system/system-member-dialog'

// Kelola Anggota — System Admin manages every account below system_admin.
// The row's "Info" action opens a detail overlay that owns all the editing
// (identity fields, role, activate/deactivate).
export function SystemMembersPage() {
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<Anggota | null>(null)

  const { data, isLoading } = useMembers({ page, q: q || undefined, excludeRole: 'system_admin' })

  return (
    <PageTransition>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Kelola Anggota</h1>
        <p className="mt-1 text-sm text-ink/70">
          Manajemen akun seluruh role di bawah System Admin. Klik <span className="font-mono">Info</span> untuk mengubah
          data, role, atau menonaktifkan akun.
        </p>
      </header>

      <div className="relative mb-5 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/50" />
        <Input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1) }}
          placeholder="Cari nama atau NIM…"
          className="pl-9"
          aria-label="Cari anggota"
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
              <TableHead>Bergabung</TableHead>
              <TableHead>Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map((m) => (
              <TableRow key={m.id}>
                <TableCell>
                  <span className="font-display text-sm font-bold">{m.nama}</span>
                  <span className="block font-mono text-[10px] text-ink/50">{m.email}</span>
                </TableCell>
                <TableCell className="font-mono text-xs">{m.nim}</TableCell>
                <TableCell className="font-mono text-xs">{formatDate(m.bergabungPada)}</TableCell>
                <TableCell>
                  <StampBadge tone={m.role === 'admin_perpustakaan' ? 'secondary' : 'neutral'}>
                    {ROLE_LABEL[m.role]}
                  </StampBadge>
                </TableCell>
                <TableCell>
                  <StampBadge tone={m.status === 'aktif' ? 'success' : 'alert'}>{m.status}</StampBadge>
                </TableCell>
                <TableCell className="text-right">
                  <Button variant="secondary" size="sm" onClick={() => setSelected(m)}>
                    <Info /> Info
                  </Button>
                </TableCell>
              </TableRow>
            ))}
            <TableFillerRows count={data.meta.limit - data.items.length} colSpan={6} />
          </TableBody>
        </Table>
      ) : (
        <EmptyState title="Tidak ditemukan" message="Tidak ada anggota yang cocok dengan pencarian." />
      )}

      {data && (
        <div className="mt-6 flex justify-center">
          <Pagination meta={data.meta} onPageChange={setPage} />
        </div>
      )}

      <SystemMemberDialog member={selected} onOpenChange={(open) => { if (!open) setSelected(null) }} />
    </PageTransition>
  )
}
