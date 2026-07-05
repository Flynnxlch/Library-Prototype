import { ApiClientError } from '@/lib/mock/api'

// Frontend branches on the stable `code`, not the message (CLAUDE.md §5.5).
const CODE_TITLES: Record<string, string> = {
  LOAN_QUOTA_EXCEEDED: 'Kuota peminjaman penuh',
  UNPAID_FINE_BLOCKS_LOAN: 'Denda belum lunas',
  OUT_OF_STOCK: 'Stok habis',
  RENEWAL_LIMIT_REACHED: 'Batas perpanjangan tercapai',
  RENEWAL_ALREADY_REQUESTED: 'Perpanjangan sedang diproses',
  INVALID_RENEWAL_DAYS: 'Durasi tidak valid',
  RENEWAL_NOT_PENDING: 'Tidak ada pengajuan perpanjangan',
  REASON_REQUIRED: 'Alasan wajib diisi',
  RATING_REQUIRES_LOAN_HISTORY: 'Belum pernah meminjam',
  DUPLICATE_LOAN_REQUEST: 'Pengajuan ganda',
  REQUEST_NOT_PENDING: 'Pengajuan tidak menunggu',
  LOAN_NOT_ACTIVE: 'Peminjaman tidak aktif',
  PROOF_REQUIRED: 'Bukti wajib dilampirkan',
  RETURN_NOT_PENDING: 'Tidak ada pengajuan pengembalian',
  NO_PAYABLE_FINE: 'Tidak ada denda yang bisa dibayar',
  FINE_NOT_PENDING: 'Tidak ada pengajuan pembayaran',
  FINE_ALREADY_PAID: 'Denda sudah lunas',
  INVALID_CREDENTIALS: 'Gagal masuk',
  ACCOUNT_DISABLED: 'Akun dinonaktifkan',
  REGISTRATION_CLOSED: 'Pendaftaran ditutup',
  EMAIL_TAKEN: 'Email sudah terdaftar',
  WEAK_PASSWORD: 'Kata sandi lemah',
  STOCK_BELOW_BORROWED: 'Stok di bawah pinjaman aktif',
  BOOK_HAS_ACTIVE_LOANS: 'Masih ada peminjaman aktif',
  FORBIDDEN_TARGET: 'Akun tidak dapat dikelola',
}

export function describeError(err: unknown): { title: string; message: string } {
  if (err instanceof ApiClientError) {
    return { title: CODE_TITLES[err.code] ?? 'Permintaan ditolak', message: err.message }
  }
  return { title: 'Terjadi kesalahan', message: err instanceof Error ? err.message : 'Kesalahan tidak dikenal.' }
}
