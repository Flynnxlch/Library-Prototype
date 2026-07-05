import { FineStamp, LoanStamp } from '@/components/status-stamps'
import { Dialog } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { StampBadge } from '@/components/ui/stamp-badge'
import { accountLabel } from '@/lib/types'
import { cn, formatDate, formatRupiah } from '@/lib/utils'
import { useMemberDetail } from '@/features/members/api'

// Small clickable name used inside admin tables — opens the member's full
// history so the admin can check for denda/terlambat BEFORE deciding on a
// request.
export function MemberNameButton({ nama, onClick }: { nama: string; onClick: (e: React.MouseEvent) => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={`Lihat riwayat ${nama}`}
      className="font-bold text-primary underline decoration-2 underline-offset-2 hover:text-ink"
    >
      {nama}
    </button>
  )
}

export interface MemberDetailDialogProps {
  anggotaId: string | null
  onOpenChange: (open: boolean) => void
}

export function MemberDetailDialog({ anggotaId, onOpenChange }: MemberDetailDialogProps) {
  const { data, isLoading } = useMemberDetail(anggotaId)

  return (
    <Dialog
      open={anggotaId !== null}
      onOpenChange={onOpenChange}
      title={data?.member.nama ?? 'Riwayat Anggota'}
      description={data ? `${data.member.nim} · ${accountLabel(data.member.role, data.member.tipe)} · ${data.member.email}` : undefined}
      className="max-w-2xl"
    >
      {isLoading || !data ? (
        <Skeleton className="h-64" />
      ) : (
        <div className="max-h-[65svh] overflow-y-auto pr-1">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-control border-2 border-line bg-canvas p-2">
              <p className="font-display text-lg font-extrabold">{data.activeLoanCount}</p>
              <p className="font-mono text-[9px] uppercase tracking-wider text-ink/60">Pinjaman Aktif</p>
            </div>
            <div className={cn('rounded-control border-2 border-line bg-canvas p-2', data.lateCount > 0 && 'border-alert')}>
              <p className={cn('font-display text-lg font-extrabold', data.lateCount > 0 && 'text-alert')}>{data.lateCount}</p>
              <p className="font-mono text-[9px] uppercase tracking-wider text-ink/60">Terlambat</p>
            </div>
            <div className={cn('rounded-control border-2 border-line bg-canvas p-2', data.unpaidFineTotal > 0 && 'border-alert')}>
              <p className={cn('font-display text-sm font-extrabold leading-7', data.unpaidFineTotal > 0 && 'text-alert')}>
                {formatRupiah(data.unpaidFineTotal)}
              </p>
              <p className="font-mono text-[9px] uppercase tracking-wider text-ink/60">Akumulasi Denda</p>
            </div>
          </div>

          <section className="mt-5">
            <h3 className="font-display text-sm font-extrabold uppercase tracking-wide">Peminjaman</h3>
            {data.loans.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {data.loans.map((loan) => (
                  <li key={loan.id} className="flex items-center justify-between gap-3 rounded-control border-2 border-line bg-canvas px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-xs font-bold">{loan.bukuJudul}</p>
                      <p className="font-mono text-[10px] text-ink/60">
                        diajukan {formatDate(loan.diajukanPada)}
                        {loan.jatuhTempo && ` · jatuh tempo ${formatDate(loan.jatuhTempo)}`}
                      </p>
                    </div>
                    <LoanStamp status={loan.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ink/60">Belum pernah meminjam.</p>
            )}
          </section>

          <section className="mt-5">
            <h3 className="font-display text-sm font-extrabold uppercase tracking-wide">Denda</h3>
            {data.fines.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {data.fines.map((fine) => (
                  <li key={fine.id} className="flex items-center justify-between gap-3 rounded-control border-2 border-line bg-canvas px-3 py-2">
                    <div className="min-w-0">
                      <p className="truncate font-display text-xs font-bold">{fine.bukuJudul}</p>
                      <p className="font-mono text-[10px] text-ink/60">
                        {fine.hariTerlambat} hari terlambat · {formatRupiah(fine.jumlah)}
                      </p>
                    </div>
                    <FineStamp status={fine.status} />
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-sm text-ink/60">Tidak ada denda.</p>
            )}
          </section>

          <p className="mt-5 border-t-2 border-line pt-3">
            <StampBadge tone={data.member.status === 'aktif' ? 'success' : 'alert'}>
              Akun {data.member.status}
            </StampBadge>
          </p>
        </div>
      )}
    </Dialog>
  )
}
