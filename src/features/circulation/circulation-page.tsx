import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, ChevronRight, X } from 'lucide-react'
import { LoanStamp } from '@/components/status-stamps'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { PageTransition } from '@/components/ui/page-transition'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableFillerRows, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import { cn, formatDate } from '@/lib/utils'
import type { Peminjaman } from '@/lib/types'
import { CirculationDetailDialog } from '@/features/circulation/circulation-detail-dialog'
import { useApproveRenewal, useLoans, useRejectRenewal } from '@/features/loans/api'
import { MemberDetailDialog, MemberNameButton } from '@/features/members/member-detail-dialog'

type QueueTab = 'permintaan' | 'pengembalian' | 'perpanjangan' | 'terlambat' | 'semua'

const TAB_STATUS: Record<Exclude<QueueTab, 'perpanjangan'>, Peminjaman['status'][] | undefined> = {
  permintaan: ['menunggu'],
  pengembalian: ['pengembalian'],
  terlambat: ['terlambat'],
  semua: undefined,
}

const EMPTY_MESSAGE: Record<QueueTab, string> = {
  permintaan: 'Tidak ada pengajuan pinjam yang menunggu persetujuan.',
  pengembalian: 'Tidak ada pengajuan pengembalian yang menunggu konfirmasi.',
  perpanjangan: 'Tidak ada pengajuan perpanjangan yang menunggu keputusan.',
  terlambat: 'Tidak ada peminjaman yang terlambat. Pertahankan!',
  semua: 'Belum ada data sirkulasi.',
}

// Rows in these two statuses open the detail overlay on click instead of
// showing inline decision buttons — the admin reviews borrower, period, and
// photo proof before deciding.
const CLICKABLE_STATUSES: Peminjaman['status'][] = ['menunggu', 'pengembalian']

// Sirkulasi — the Admin Perpustakaan approval desk: loan requests, return
// notices (with photo proof), and renewal requests. Every anggota name is
// clickable to check history (denda? terlambat?) before deciding.
export function CirculationPage() {
  const { toast } = useToast()
  const [tab, setTab] = useState<QueueTab>('permintaan')
  const [page, setPage] = useState(1)
  const [detailMemberId, setDetailMemberId] = useState<string | null>(null)
  const [detailLoan, setDetailLoan] = useState<Peminjaman | null>(null)

  const { data, isLoading } = useLoans(
    tab === 'perpanjangan'
      ? { page, hasRenewalRequest: true }
      : { page, status: TAB_STATUS[tab] },
  )
  const approveRenewal = useApproveRenewal()
  const rejectRenewal = useRejectRenewal()

  function onError(err: unknown) {
    const { title, message } = describeError(err)
    toast({ tone: 'error', title, message })
  }

  return (
    <PageTransition>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Sirkulasi</h1>
        <p className="mt-1 text-sm text-ink/70">
          Persetujuan pinjam, pengembalian &amp; perpanjangan. Klik baris untuk melihat detail sebelum memutuskan.
        </p>
      </header>

      <Tabs value={tab} onValueChange={(v) => { setTab(v as QueueTab); setPage(1) }}>
        <TabsList>
          <TabsTrigger value="permintaan">Pinjam Request</TabsTrigger>
          <TabsTrigger value="pengembalian">Pengembalian</TabsTrigger>
          <TabsTrigger value="perpanjangan">Perpanjangan</TabsTrigger>
          <TabsTrigger value="terlambat">Terlambat</TabsTrigger>
          <TabsTrigger value="semua">Semua</TabsTrigger>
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
                <TableHead>Anggota</TableHead>
                <TableHead>Detail</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Keputusan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              <AnimatePresence mode="popLayout" initial={false}>
                {data.items.map((loan) => {
                  const clickable = !loan.perpanjanganRequest && CLICKABLE_STATUSES.includes(loan.status)
                  return (
                    <motion.tr
                      key={loan.id}
                      layout
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, x: -24 }}
                      transition={{ duration: 0.18 }}
                      onClick={clickable ? () => setDetailLoan(loan) : undefined}
                      className={cn(
                        'border-b border-line align-top transition-colors hover:bg-canvas/60',
                        clickable && 'cursor-pointer',
                      )}
                    >
                      <TableCell className="font-display text-sm font-bold">{loan.bukuJudul}</TableCell>
                      <TableCell>
                        <MemberNameButton
                          nama={loan.anggotaNama}
                          onClick={(e) => { e.stopPropagation(); setDetailMemberId(loan.anggotaId) }}
                        />
                      </TableCell>
                      <TableCell className="font-mono text-xs text-ink/70">
                        {loan.perpanjanganRequest ? (
                          <span className="block max-w-56">
                            <span className="font-bold text-secondary">+{loan.perpanjanganRequest.hari} hari</span>
                            <span className="block truncate" title={loan.perpanjanganRequest.alasan}>
                              {loan.perpanjanganRequest.alasan}
                            </span>
                          </span>
                        ) : (
                          <>
                            <span className="block">diajukan {formatDate(loan.diajukanPada)}</span>
                            {loan.jatuhTempo && <span className="block">tempo {formatDate(loan.jatuhTempo)}</span>}
                          </>
                        )}
                      </TableCell>
                      <TableCell><LoanStamp status={loan.status} /></TableCell>
                      <TableCell className="text-right">
                        {loan.perpanjanganRequest ? (
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="success"
                              size="sm"
                              disabled={approveRenewal.isPending || rejectRenewal.isPending}
                              onClick={() =>
                                approveRenewal.mutate(loan.id, {
                                  onSuccess: () => toast({ tone: 'success', title: 'Perpanjangan disetujui', message: `"${loan.bukuJudul}" diperpanjang ${loan.perpanjanganRequest?.hari} hari.` }),
                                  onError,
                                })
                              }
                            >
                              <Check /> Setujui
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={approveRenewal.isPending || rejectRenewal.isPending}
                              onClick={() =>
                                rejectRenewal.mutate(loan.id, {
                                  onSuccess: () => toast({ tone: 'success', title: 'Perpanjangan ditolak' }),
                                  onError,
                                })
                              }
                            >
                              <X /> Tolak
                            </Button>
                          </div>
                        ) : clickable ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-wider text-ink/60">
                            Lihat Detail <ChevronRight className="size-3.5" />
                          </span>
                        ) : null}
                      </TableCell>
                    </motion.tr>
                  )
                })}
              </AnimatePresence>
              <TableFillerRows count={data.meta.limit - data.items.length} colSpan={5} />
            </TableBody>
          </Table>
        ) : (
          <EmptyState title="Antrean kosong" message={EMPTY_MESSAGE[tab]} />
        )}
      </div>

      {data && (
        <div className="mt-6 flex justify-center">
          <Pagination meta={data.meta} onPageChange={setPage} />
        </div>
      )}

      <CirculationDetailDialog loan={detailLoan} onOpenChange={(open) => { if (!open) setDetailLoan(null) }} />

      <MemberDetailDialog anggotaId={detailMemberId} onOpenChange={(open) => { if (!open) setDetailMemberId(null) }} />
    </PageTransition>
  )
}
