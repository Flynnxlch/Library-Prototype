import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, HandCoins, ImageIcon, X } from 'lucide-react'
import { FineStamp } from '@/components/status-stamps'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { ImageUpload } from '@/components/ui/image-upload'
import { PageTransition } from '@/components/ui/page-transition'
import { Pagination } from '@/components/ui/pagination'
import { ProofDialog } from '@/components/ui/proof-dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableFillerRows, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import { useAuthenticatedSession } from '@/lib/session'
import { cn, formatRupiah } from '@/lib/utils'
import type { Denda } from '@/lib/types'
import {
  useConfirmFinePayment,
  useFines,
  useRejectFinePayment,
  useSubmitFinePayment,
} from '@/features/fines/api'
import { MemberDetailDialog, MemberNameButton } from '@/features/members/member-detail-dialog'

// ---- User: select fines → upload proof → submit -------------------------

function PaymentDialog({
  fines,
  onOpenChange,
  onPaid,
}: {
  fines: Denda[] | null
  onOpenChange: (open: boolean) => void
  onPaid: () => void
}) {
  const { toast } = useToast()
  const submit = useSubmitFinePayment()
  const [bukti, setBukti] = useState<string | null>(null)

  const total = fines?.reduce((s, d) => s + d.jumlah, 0) ?? 0

  function send() {
    if (!fines || !bukti) return
    submit.mutate(
      { ids: fines.map((d) => d.id), buktiUrl: bukti },
      {
        onSuccess: () => {
          setBukti(null)
          onOpenChange(false)
          onPaid()
          toast({ tone: 'success', title: 'Pembayaran dikirim', message: 'Bukti Anda menunggu verifikasi Admin Perpustakaan.' })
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
      open={fines !== null}
      onOpenChange={(open) => { if (!open) setBukti(null); onOpenChange(open) }}
      title="Bayar Denda"
      description={fines ? `${fines.length} denda dipilih — total ${formatRupiah(total)}.` : undefined}
    >
      <div className="flex flex-col gap-4">
        <ImageUpload value={bukti} onChange={setBukti} disabled={submit.isPending} />
        <p className="font-mono text-[11px] text-ink/60">
          Unggah foto bukti transfer/pembayaran. Denda menjadi lunas setelah admin memverifikasi.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button onClick={send} disabled={submit.isPending || !bukti}>
            {submit.isPending ? 'Mengirim…' : 'Kirim Pembayaran'}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

export function FinesPage() {
  const { user, can } = useAuthenticatedSession()
  const { toast } = useToast()
  const isAdmin = can('admin_perpustakaan')
  const [page, setPage] = useState(1)
  const [detailMemberId, setDetailMemberId] = useState<string | null>(null)
  const [selected, setSelected] = useState<Set<number>>(new Set())
  const [payFines, setPayFines] = useState<Denda[] | null>(null)
  const [proofUrl, setProofUrl] = useState<string | null>(null)

  const { data, isLoading } = useFines({ page, anggotaId: isAdmin ? undefined : user.id })
  const confirmPayment = useConfirmFinePayment()
  const rejectPayment = useRejectFinePayment()

  function onError(err: unknown) {
    const { title, message } = describeError(err)
    toast({ tone: 'error', title, message })
  }

  const payable = (data?.items ?? []).filter((d) => d.status === 'belum_dibayar')
  const selectedFines = (data?.items ?? []).filter((d) => selected.has(d.id))
  const selectedTotal = selectedFines.reduce((s, d) => s + d.jumlah, 0)

  function toggle(id: number) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const colSpan = isAdmin ? 6 : 5

  return (
    <PageTransition>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Denda</h1>
          <p className="mt-1 text-sm text-ink/70">
            {isAdmin
              ? 'Verifikasi bukti pembayaran denda yang diajukan anggota.'
              : 'Denda keterlambatan Rp1.000/hari (BR-03). Pilih denda lalu unggah bukti pembayaran.'}
          </p>
        </div>
        {!isAdmin && payable.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSelected(new Set(payable.map((d) => d.id)))}
            >
              Pilih Semua
            </Button>
            <Button
              size="sm"
              disabled={selectedFines.length === 0}
              onClick={() => setPayFines(selectedFines)}
            >
              <HandCoins /> Bayar {selectedFines.length > 0 ? `(${formatRupiah(selectedTotal)})` : ''}
            </Button>
          </div>
        )}
      </header>

      {isLoading ? (
        <Skeleton className="h-64" />
      ) : data && data.items.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              {!isAdmin && <TableHead className="w-10" />}
              <TableHead>Buku</TableHead>
              {isAdmin && <TableHead>Anggota</TableHead>}
              <TableHead>Terlambat</TableHead>
              <TableHead>Jumlah</TableHead>
              <TableHead>Status</TableHead>
              {isAdmin && <TableHead className="text-right">Aksi</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            <AnimatePresence mode="popLayout" initial={false}>
              {data.items.map((d) => {
                const selectable = !isAdmin && d.status === 'belum_dibayar'
                return (
                  <motion.tr
                    key={d.id}
                    layout
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.18 }}
                    onClick={selectable ? () => toggle(d.id) : undefined}
                    className={cn(
                      'border-b border-line transition-colors hover:bg-canvas/60',
                      selectable && 'cursor-pointer',
                    )}
                  >
                    {!isAdmin && (
                      <TableCell>
                        {selectable && (
                          <Checkbox
                            checked={selected.has(d.id)}
                            onCheckedChange={() => toggle(d.id)}
                            aria-label={`Pilih denda ${d.bukuJudul}`}
                          />
                        )}
                      </TableCell>
                    )}
                    <TableCell className="font-display text-sm font-bold">{d.bukuJudul}</TableCell>
                    {isAdmin && (
                      <TableCell>
                        <MemberNameButton nama={d.anggotaNama} onClick={() => setDetailMemberId(d.anggotaId)} />
                      </TableCell>
                    )}
                    <TableCell className="font-mono text-xs">{d.hariTerlambat} hari</TableCell>
                    <TableCell className="font-mono text-sm font-medium">{formatRupiah(d.jumlah)}</TableCell>
                    <TableCell><FineStamp status={d.status} /></TableCell>
                    {isAdmin && (
                      <TableCell className="text-right">
                        {d.status === 'menunggu_verifikasi' && (
                          <div className="flex justify-end gap-2">
                            <Button variant="secondary" size="sm" onClick={() => setProofUrl(d.buktiUrl)}>
                              <ImageIcon /> Bukti
                            </Button>
                            <Button
                              variant="success"
                              size="sm"
                              disabled={confirmPayment.isPending}
                              onClick={() =>
                                confirmPayment.mutate(d.id, {
                                  onSuccess: () => toast({ tone: 'success', title: 'Denda lunas', message: `${formatRupiah(d.jumlah)} diverifikasi.` }),
                                  onError,
                                })
                              }
                            >
                              <Check /> Terima
                            </Button>
                            <Button
                              variant="destructive"
                              size="sm"
                              disabled={rejectPayment.isPending}
                              onClick={() =>
                                rejectPayment.mutate(d.id, {
                                  onSuccess: () => toast({ tone: 'success', title: 'Bukti ditolak', message: 'Denda dikembalikan ke status belum dibayar.' }),
                                  onError,
                                })
                              }
                            >
                              <X /> Tolak
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    )}
                  </motion.tr>
                )
              })}
            </AnimatePresence>
            <TableFillerRows count={data.meta.limit - data.items.length} colSpan={colSpan} />
          </TableBody>
        </Table>
      ) : (
        <EmptyState title="Tidak ada denda" message={isAdmin ? 'Belum ada pengajuan pembayaran.' : 'Semua peminjaman dikembalikan tepat waktu. Pertahankan!'} />
      )}

      {data && (
        <div className="mt-6 flex justify-center">
          <Pagination meta={data.meta} onPageChange={setPage} />
        </div>
      )}

      <PaymentDialog
        fines={payFines}
        onOpenChange={(open) => { if (!open) setPayFines(null) }}
        onPaid={() => setSelected(new Set())}
      />

      <ProofDialog url={proofUrl} title="Bukti Pembayaran" onOpenChange={(open) => { if (!open) setProofUrl(null) }} />

      <MemberDetailDialog anggotaId={detailMemberId} onOpenChange={(open) => { if (!open) setDetailMemberId(null) }} />
    </PageTransition>
  )
}
