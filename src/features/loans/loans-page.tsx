import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { CalendarPlus } from 'lucide-react'
import { LoanStamp } from '@/components/status-stamps'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { Label } from '@/components/ui/label'
import { PageTransition } from '@/components/ui/page-transition'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableFillerRows, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import { RENEWAL_DAY_OPTIONS } from '@/lib/mock/api'
import { useAuthenticatedSession } from '@/lib/session'
import { cn, formatDate } from '@/lib/utils'
import type { Peminjaman, PeminjamanStatus } from '@/lib/types'
import { useLoans, useRequestRenewal } from '@/features/loans/api'

// The status-check tabs map onto real statuses; 'Proses' = awaiting loan
// approval, 'Telat' = overdue.
const FILTERS: { value: string; label: string; status?: PeminjamanStatus }[] = [
  { value: 'semua', label: 'Semua' },
  { value: 'proses', label: 'Proses', status: 'menunggu' },
  { value: 'dipinjam', label: 'Dipinjam', status: 'dipinjam' },
  { value: 'dikembalikan', label: 'Dikembalikan', status: 'dikembalikan' },
  { value: 'telat', label: 'Telat', status: 'terlambat' },
]

function RenewalDialog({
  loan,
  onOpenChange,
}: {
  loan: Peminjaman | null
  onOpenChange: (open: boolean) => void
}) {
  const { toast } = useToast()
  const requestRenewal = useRequestRenewal()
  const [hari, setHari] = useState<number>(RENEWAL_DAY_OPTIONS[0])
  const [alasan, setAlasan] = useState('')

  // Reset the form each time a different loan opens the dialog.
  const [prevId, setPrevId] = useState<number | null>(null)
  if (loan && loan.id !== prevId) {
    setPrevId(loan.id)
    setHari(RENEWAL_DAY_OPTIONS[0])
    setAlasan('')
  }

  function submit() {
    if (!loan) return
    requestRenewal.mutate(
      { loanId: loan.id, hari, alasan },
      {
        onSuccess: () => {
          onOpenChange(false)
          toast({ tone: 'success', title: 'Pengajuan terkirim', message: 'Menunggu persetujuan Admin Perpustakaan.' })
        },
        onError: (err) => {
          const { title, message } = describeError(err)
          toast({ tone: 'error', title, message })
        },
      },
    )
  }

  return (
    <Dialog
      open={loan !== null}
      onOpenChange={onOpenChange}
      title="Ajukan Perpanjangan"
      description={loan ? `Perpanjang masa pinjam "${loan.bukuJudul}".` : undefined}
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label>Durasi tambahan</Label>
          <div className="flex gap-2">
            {RENEWAL_DAY_OPTIONS.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setHari(d)}
                className={cn(
                  'flex-1 rounded-control border-2 border-ink py-2 font-display text-sm font-bold uppercase tracking-wide transition-[transform,box-shadow,background-color] duration-150 motion-reduce:transform-none',
                  hari === d
                    ? 'translate-x-px translate-y-px bg-primary text-paper shadow-pressed'
                    : 'bg-canvas shadow-rest hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hover',
                )}
              >
                {d} Hari
              </button>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="alasan">Alasan</Label>
          <textarea
            id="alasan"
            rows={3}
            required
            value={alasan}
            onChange={(e) => setAlasan(e.target.value)}
            placeholder="Kenapa Anda perlu perpanjangan?"
            className="rounded-control border-2 border-ink bg-canvas px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          />
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button onClick={submit} disabled={requestRenewal.isPending || !alasan.trim()}>
            {requestRenewal.isPending ? 'Mengirim…' : 'Kirim'}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

// Personal circulation view — a read-only status check. Returning a book is
// done on the Pengembalian page; the only inline action is filing a renewal
// request for an active ('dipinjam') loan.
export function LoansPage() {
  const { user } = useAuthenticatedSession()
  const [filter, setFilter] = useState('semua')
  const [page, setPage] = useState(1)
  const [renewLoan, setRenewLoan] = useState<Peminjaman | null>(null)

  const status = FILTERS.find((f) => f.value === filter)?.status
  const { data, isLoading } = useLoans({ page, anggotaId: user.id, status })

  return (
    <PageTransition>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Peminjaman</h1>
        <p className="mt-1 text-sm text-ink/70">
          Pantau status pengajuan dan pinjaman Anda. Untuk pinjaman berjalan, Anda dapat mengajukan perpanjangan.
        </p>
      </header>

      <Tabs value={filter} onValueChange={(v) => { setFilter(v); setPage(1) }}>
        <TabsList>
          {FILTERS.map((f) => (
            <TabsTrigger key={f.value} value={f.value}>{f.label}</TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="mt-5">
        {isLoading ? (
          <Skeleton className="h-72" />
        ) : data && data.items.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Buku</TableHead>
                <TableHead>Diajukan</TableHead>
                <TableHead>Jatuh Tempo</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence mode="popLayout" initial={false}>
                {data.items.map((loan) => (
                  <motion.tr
                    key={loan.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.18 }}
                    className="border-b border-line transition-colors hover:bg-canvas/60"
                  >
                    <TableCell className="font-display text-sm font-bold">
                      {loan.bukuJudul}
                      {loan.catatanKembali && (
                        <span className="mt-0.5 block font-body text-[11px] font-normal text-alert">
                          Pengembalian ditolak: {loan.catatanKembali}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="font-mono text-xs">{formatDate(loan.diajukanPada)}</TableCell>
                    <TableCell className="font-mono text-xs">{loan.jatuhTempo ? formatDate(loan.jatuhTempo) : '—'}</TableCell>
                    <TableCell><LoanStamp status={loan.status} /></TableCell>
                    <TableCell className="text-right">
                      {loan.status === 'dipinjam' &&
                        (loan.perpanjanganRequest ? (
                          <span className="font-mono text-[11px] uppercase tracking-wider text-secondary">
                            Perpanjangan diproses
                          </span>
                        ) : (
                          <Button variant="secondary" size="sm" onClick={() => setRenewLoan(loan)}>
                            <CalendarPlus /> Ajukan Perpanjangan
                          </Button>
                        ))}
                    </TableCell>
                  </motion.tr>
                ))}
              </AnimatePresence>
              <TableFillerRows count={data.meta.limit - data.items.length} colSpan={5} />
            </TableBody>
          </Table>
        ) : (
          <EmptyState title="Tidak ada peminjaman" message="Belum ada data peminjaman untuk filter ini." />
        )}
      </div>

      {data && (
        <div className="mt-6 flex justify-center">
          <Pagination meta={data.meta} onPageChange={setPage} />
        </div>
      )}

      <RenewalDialog loan={renewLoan} onOpenChange={(open) => { if (!open) setRenewLoan(null) }} />
    </PageTransition>
  )
}
