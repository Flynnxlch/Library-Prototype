import { useState } from 'react'
import { Check, Undo2, X } from 'lucide-react'
import { LoanStamp } from '@/components/status-stamps'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import { useBook } from '@/features/books/api'
import {
  useApproveLoanRequest,
  useConfirmReturn,
  useDeclineReturn,
  useRejectLoanRequest,
} from '@/features/loans/api'
import { formatDateTime } from '@/lib/utils'
import type { Peminjaman } from '@/lib/types'

export interface CirculationDetailDialogProps {
  loan: Peminjaman | null
  onOpenChange: (open: boolean) => void
}

// Replaces the old inline Setujui/Tolak (pinjam request) and Terima/Tolak
// (pengembalian) row buttons: clicking the row opens this overlay with the
// borrower, the loan period, the photo proof, and the exact time the request
// was filed — then the same decision buttons live inside it.
export function CirculationDetailDialog({ loan, onOpenChange }: CirculationDetailDialogProps) {
  const { toast } = useToast()
  const isReturn = loan?.status === 'pengembalian'

  const { data: book } = useBook(loan && !isReturn ? loan.bukuId : null)
  const approve = useApproveLoanRequest()
  const reject = useRejectLoanRequest()
  const confirmReturn = useConfirmReturn()
  const declineReturn = useDeclineReturn()

  const [declining, setDeclining] = useState(false)
  const [catatan, setCatatan] = useState('')

  // Reset the decline-note sub-state whenever a different loan opens.
  const [prevId, setPrevId] = useState<number | null>(null)
  if (loan && loan.id !== prevId) {
    setPrevId(loan.id)
    setDeclining(false)
    setCatatan('')
  }

  function onError(err: unknown) {
    const { title, message } = describeError(err)
    toast({ tone: 'error', title, message })
  }

  function onAccept() {
    if (!loan) return
    if (isReturn) {
      confirmReturn.mutate(loan.id, {
        onSuccess: () => {
          onOpenChange(false)
          toast({ tone: 'success', title: 'Dikembalikan', message: `"${loan.bukuJudul}" diterima kembali.` })
        },
        onError,
      })
    } else {
      approve.mutate(loan.id, {
        onSuccess: () => {
          onOpenChange(false)
          toast({ tone: 'success', title: 'Disetujui', message: `"${loan.bukuJudul}" dipinjamkan ke ${loan.anggotaNama}.` })
        },
        onError,
      })
    }
  }

  function onDecline() {
    if (!loan) return
    if (isReturn) {
      if (!declining) {
        setDeclining(true)
        return
      }
      declineReturn.mutate(
        { loanId: loan.id, catatan },
        {
          onSuccess: () => {
            onOpenChange(false)
            toast({ tone: 'success', title: 'Pengembalian ditolak', message: 'Anggota diberi tahu untuk mengembalikan buku dengan benar.' })
          },
          onError,
        },
      )
    } else {
      reject.mutate(loan.id, {
        onSuccess: () => {
          onOpenChange(false)
          toast({ tone: 'success', title: 'Ditolak', message: `Pengajuan ${loan.anggotaNama} ditolak.` })
        },
        onError,
      })
    }
  }

  const pending = approve.isPending || reject.isPending || confirmReturn.isPending || declineReturn.isPending
  const proofUrl = isReturn ? loan?.buktiKembaliUrl : loan?.buktiPinjamUrl
  const submittedAt = isReturn ? loan?.pengembalianDiajukanPada : loan?.diajukanPada

  return (
    <Dialog
      open={loan !== null}
      onOpenChange={onOpenChange}
      title={isReturn ? 'Detail Pengembalian' : 'Detail Pengajuan Pinjam'}
      description={loan ? `"${loan.bukuJudul}" — ${loan.anggotaNama}` : undefined}
      className="max-w-lg"
    >
      {loan && (
        <div className="flex max-h-[65svh] flex-col gap-4 overflow-y-auto pr-1">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink/60">Peminjam</span>
            <span className="font-display text-sm font-bold">{loan.anggotaNama}</span>
          </div>

          <div className="rounded-control border-2 border-line bg-canvas p-3 font-mono text-xs">
            {isReturn ? (
              <>
                <p>Dipinjam: {loan.tanggalPinjam ? formatDateTime(loan.tanggalPinjam) : '—'}</p>
                <p className="mt-1">Jatuh tempo: {loan.jatuhTempo ? formatDateTime(loan.jatuhTempo) : '—'}</p>
              </>
            ) : book ? (
              <>
                <p>Durasi pinjam: {book.durasiPinjamHari} hari sejak disetujui</p>
                <p className="mt-1">Denda keterlambatan: Rp{book.dendaPerHari.toLocaleString('id-ID')}/hari</p>
              </>
            ) : (
              <Skeleton className="h-10" />
            )}
            <p className="mt-1">
              {isReturn ? 'Notice diajukan' : 'Diajukan'}: {submittedAt ? formatDateTime(submittedAt) : '—'}
            </p>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink/60">Bukti Foto</span>
            {proofUrl ? (
              <img src={proofUrl} alt="Bukti" className="max-h-56 w-full rounded-control border-2 border-ink bg-canvas object-contain" />
            ) : (
              <p className="text-sm text-ink/50">Tidak ada bukti terlampir.</p>
            )}
          </div>

          <div className="flex items-center justify-between border-t-2 border-line pt-3">
            <span className="font-mono text-[11px] uppercase tracking-wider text-ink/60">Status saat ini</span>
            <LoanStamp status={loan.status} />
          </div>

          {declining && (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="catatan-tolak">Catatan penolakan</Label>
              <textarea
                id="catatan-tolak"
                rows={3}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="Mis. buku belum diserahkan ke meja sirkulasi."
                className="rounded-control border-2 border-ink bg-canvas px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              />
            </div>
          )}

          <div className="mt-2 flex justify-end gap-3">
            {declining ? (
              <>
                <Button variant="secondary" onClick={() => setDeclining(false)}>Batal</Button>
                <Button variant="destructive" onClick={onDecline} disabled={pending || !catatan.trim()}>
                  <X /> {declineReturn.isPending ? 'Memproses…' : 'Konfirmasi Tolak'}
                </Button>
              </>
            ) : (
              <>
                <Button variant="secondary" onClick={() => onOpenChange(false)}>Tutup</Button>
                <Button variant="destructive" onClick={onDecline} disabled={pending}>
                  <X /> Tolak
                </Button>
                <Button variant="success" onClick={onAccept} disabled={pending}>
                  {isReturn ? <><Undo2 /> Terima</> : <><Check /> Setujui</>}
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </Dialog>
  )
}
