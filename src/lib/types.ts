// Domain types mirroring the Go API DTOs (CLAUDE.md §5.5, §13–15).
// Domain nouns stay in Indonesian — they are the actual entity names.

export type Role = 'user' | 'admin_perpustakaan' | 'system_admin'

export const ROLE_RANK: Record<Role, number> = {
  user: 0,
  admin_perpustakaan: 1,
  system_admin: 2,
}

export function hasRole(current: Role, required: Role): boolean {
  return ROLE_RANK[current] >= ROLE_RANK[required]
}

export const ROLE_LABEL: Record<Role, string> = {
  user: 'User',
  admin_perpustakaan: 'Admin Perpustakaan',
  system_admin: 'System Admin',
}

// A `user` account is one of three member types; the UI shows the member
// type rather than the generic "User" role label.
export type Tipe = 'mahasiswa' | 'mahasiswi' | 'dosen'

export const TIPE_LABEL: Record<Tipe, string> = {
  mahasiswa: 'Mahasiswa',
  mahasiswi: 'Mahasiswi',
  dosen: 'Dosen',
}

// What to show next to a person's name: member type for a `user`, otherwise
// the staff role label.
export function accountLabel(role: Role, tipe: Tipe): string {
  return role === 'user' ? TIPE_LABEL[tipe] : ROLE_LABEL[role]
}

export type BukuStatus = 'aktif' | 'diarsipkan'

export interface Buku {
  id: number
  judul: string
  penulis: string
  penerbit: string
  tahunTerbit: number
  isbn: string
  kategori: string
  deskripsi: string
  stokTotal: number
  stokTersedia: number
  coverUrl: string | null
  averageRating: number
  ratingCount: number
  status: BukuStatus
  // Per-book circulation terms (set by Admin Perpustakaan in Kelola Buku),
  // used directly for due-date and fine calculation instead of a single
  // library-wide rule — some titles (e.g. reference books) warrant a
  // shorter loan window or a steeper fine than the rest of the catalog.
  durasiPinjamHari: number
  dendaPerHari: number
}

export type AnggotaStatus = 'aktif' | 'nonaktif'

export interface Anggota {
  id: string
  nama: string
  email: string
  nim: string
  tipe: Tipe
  role: Role
  status: AnggotaStatus
  bergabungPada: string
}

// Circulation goes through an approval workflow: a user files a request
// ('menunggu'), Admin Perpustakaan approves ('dipinjam') or rejects
// ('ditolak'); returning is requested from the Pengembalian page with a
// photo proof ('pengembalian') and confirmed by the admin ('dikembalikan',
// with a fine if late) or declined back to 'dipinjam'/'terlambat'.
export type PeminjamanStatus =
  | 'menunggu'
  | 'ditolak'
  | 'dipinjam'
  | 'pengembalian'
  | 'dikembalikan'
  | 'terlambat'

// A pending renewal request the user files from the Peminjaman page; the
// admin approves it on the Sirkulasi "Perpanjangan" tab.
export interface PerpanjanganRequest {
  hari: number
  alasan: string
  diajukanPada: string
}

export interface Peminjaman {
  id: number
  bukuId: number
  bukuJudul: string
  anggotaId: string
  anggotaNama: string
  diajukanPada: string
  tanggalPinjam: string | null
  jatuhTempo: string | null
  tanggalKembali: string | null
  status: PeminjamanStatus
  perpanjangan: number
  // Loan-request proof (e.g. a photo of the member's card) the user attaches
  // when filing the request; reviewed by the admin before approval.
  buktiPinjamUrl: string | null
  // Return workflow: when the notice was filed, the photo proof the user
  // uploads, and an optional note the admin leaves when declining it.
  pengembalianDiajukanPada: string | null
  buktiKembaliUrl: string | null
  catatanKembali: string | null
  perpanjanganRequest: PerpanjanganRequest | null
}

// 'menunggu_verifikasi' = the user submitted a payment with photo proof and
// is waiting for the admin to verify it against the actual money received.
export type DendaStatus = 'belum_dibayar' | 'menunggu_verifikasi' | 'lunas'

export interface Denda {
  id: number
  peminjamanId: number
  bukuJudul: string
  anggotaId: string
  anggotaNama: string
  hariTerlambat: number
  jumlah: number
  status: DendaStatus
  buktiUrl: string | null
}

export interface RatingBuku {
  id: number
  bukuId: number
  anggotaId: string
  anggotaNama: string
  rating: number
  updatedAt: string
}

export interface ActivityLog {
  id: number
  aksi: string
  entitas: string
  detail: string
  aktor: string
  role: Role
  timestamp: string
}

export interface PaginationMeta {
  page: number
  limit: number
  total: number
  totalPages: number
}

export interface Paginated<T> {
  items: T[]
  meta: PaginationMeta
}

// Aggregate view of one member, shown when an admin clicks a user in any
// circulation table before approving/rejecting their request.
export interface MemberDetail {
  member: Anggota
  loans: Peminjaman[]
  fines: Denda[]
  unpaidFineTotal: number
  activeLoanCount: number
  lateCount: number
}

export interface SystemSettings {
  maintenanceMode: boolean
  registrationOpen: boolean
  loanDaysMahasiswa: number
  loanDaysDosen: number
  loanQuota: number
  finePerDay: number
  renewalLimit: number
}

export interface PlatformStats {
  totalBuku: number
  totalAnggota: number
  totalPeminjaman: number
  averageRating: number
}

export interface ApiError {
  code: string
  message: string
}
