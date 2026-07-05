import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { PackageCheck } from 'lucide-react'
import { LoanStamp } from '@/components/status-stamps'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { ImageUpload } from '@/components/ui/image-upload'
import { PageTransition } from '@/components/ui/page-transition'
import { Pagination } from '@/components/ui/pagination'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import { useAuthenticatedSession } from '@/lib/session'
import { formatDate } from '@/lib/utils'
import type { Peminjaman } from '@/lib/types'
import { useLoans, useRequestReturn } from '@/features/loans/api'

function ReturnDialog({ loan, onOpenChange }: { loan: Peminjaman | null; onOpenChange: (open: boolean) => void }) {
  const { toast } = useToast()
  const requestReturn = useRequestReturn()
  const [bukti, setBukti] = useState<string | null>(null)

  // Reset the uploaded proof whenever a different loan opens the dialog.
  const [prevId, setPrevId] = useState<number | null>(null)
  if (loan && loan.id !== prevId) {
    setPrevId(loan.id)
    setBukti(null)
  }

  function submit() {
    if (!loan || !bukti) return
    requestReturn.mutate(
      { loanId: loan.id, buktiUrl: bukti },
      {
        onSuccess: () => {
          onOpenChange(false)
          toast({ tone: 'success', title: 'Notice pengembalian terkirim', message: 'Menunggu konfirmasi Admin Perpustakaan.' })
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
      title="Kirim Notice Pengembalian"
      description={loan ? `Lampirkan foto bukti pengembalian "${loan.bukuJudul}".` : undefined}
    >
      <div className="flex flex-col gap-4">
        <ImageUpload value={bukti} onChange={setBukti} disabled={requestReturn.isPending} />
        <p className="font-mono text-[11px] text-ink/60">
          Admin Perpustakaan akan memeriksa bukti ini, lalu menerima atau menolak pengembalian.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button onClick={submit} disabled={requestReturn.isPending || !bukti}>
            {requestReturn.isPending ? 'Mengirim…' : 'Kirim Notice'}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

// Pengembalian — the member's active loans. Tap a book to file a return
// notice with a photo proof; the loan then waits for admin confirmation.
export function ReturnsPage() {
  const { user } = useAuthenticatedSession()
  const [page, setPage] = useState(1)
  const [target, setTarget] = useState<Peminjaman | null>(null)

  const { data, isLoading } = useLoans({
    page,
    anggotaId: user.id,
    status: ['dipinjam', 'terlambat', 'pengembalian'],
  })

  return (
    <PageTransition>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Pengembalian</h1>
        <p className="mt-1 text-sm text-ink/70">
          Pilih buku yang ingin Anda kembalikan, lampirkan foto bukti, lalu kirim ke Admin Perpustakaan.
        </p>
      </header>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-40" />)}
        </div>
      ) : data && data.items.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <AnimatePresence mode="popLayout">
            {data.items.map((loan) => {
              const pending = loan.status === 'pengembalian'
              return (
                <motion.div
                  key={loan.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="flex flex-col justify-between gap-4 rounded-card border-2 border-ink bg-paper p-4 shadow-rest"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-sm font-extrabold leading-snug">{loan.bukuJudul}</h3>
                      <LoanStamp status={loan.status} />
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-ink/60">
                      {loan.jatuhTempo ? `Jatuh tempo ${formatDate(loan.jatuhTempo)}` : '—'}
                    </p>
                  </div>
                  {pending ? (
                    <p className="font-mono text-[11px] uppercase tracking-wider text-secondary">
                      Menunggu konfirmasi admin
                    </p>
                  ) : (
                    <Button size="sm" className="w-full" onClick={() => setTarget(loan)}>
                      <PackageCheck /> Ajukan Pengembalian
                    </Button>
                  )}
                </motion.div>
              )
            })}
          </AnimatePresence>
        </div>
      ) : (
        <EmptyState title="Tidak ada buku dipinjam" message="Anda belum memiliki buku yang perlu dikembalikan." />
      )}

      {data && (
        <div className="mt-6 flex justify-center">
          <Pagination meta={data.meta} onPageChange={setPage} />
        </div>
      )}

      <ReturnDialog loan={target} onOpenChange={(open) => { if (!open) setTarget(null) }} />
    </PageTransition>
  )
}
