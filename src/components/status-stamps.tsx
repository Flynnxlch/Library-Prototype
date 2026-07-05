import { StampBadge } from '@/components/ui/stamp-badge'
import type { DendaStatus, PeminjamanStatus } from '@/lib/types'

export function AvailabilityStamp({ stokTersedia }: { stokTersedia: number }) {
  return stokTersedia > 0 ? (
    <StampBadge tone="success">Tersedia</StampBadge>
  ) : (
    <StampBadge tone="alert">Tidak Tersedia</StampBadge>
  )
}

// 'menunggu' (awaiting loan approval) reads as "Proses" to the member; the
// return-in-progress state reads as "Pengembalian".
const LOAN_TONE: Record<PeminjamanStatus, { tone: 'primary' | 'success' | 'alert' | 'secondary' | 'neutral'; label: string }> = {
  menunggu: { tone: 'secondary', label: 'Proses' },
  ditolak: { tone: 'neutral', label: 'Ditolak' },
  dipinjam: { tone: 'primary', label: 'Dipinjam' },
  pengembalian: { tone: 'secondary', label: 'Pengembalian' },
  dikembalikan: { tone: 'success', label: 'Dikembalikan' },
  terlambat: { tone: 'alert', label: 'Telat' },
}

export function LoanStamp({ status }: { status: PeminjamanStatus }) {
  const { tone, label } = LOAN_TONE[status]
  return <StampBadge tone={tone}>{label}</StampBadge>
}

const FINE_TONE: Record<DendaStatus, { tone: 'success' | 'alert' | 'secondary'; label: string }> = {
  lunas: { tone: 'success', label: 'Lunas' },
  menunggu_verifikasi: { tone: 'secondary', label: 'Verifikasi' },
  belum_dibayar: { tone: 'alert', label: 'Belum Dibayar' },
}

export function FineStamp({ status }: { status: DendaStatus }) {
  const { tone, label } = FINE_TONE[status]
  return <StampBadge tone={tone}>{label}</StampBadge>
}
