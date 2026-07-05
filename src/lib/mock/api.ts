// Mock API — same contract the Go backend will expose (CLAUDE.md §5.5, §14).
// Each function simulates one REST endpoint: latency, pagination envelope,
// stable business-rule error codes. Swap `lib/api-client.ts` to real fetch
// calls once the backend exists; the feature hooks won't change.

import * as db from '@/lib/mock/db'
import type {
  ActivityLog,
  Anggota,
  AnggotaStatus,
  Buku,
  Denda,
  MemberDetail,
  Paginated,
  Peminjaman,
  PlatformStats,
  RatingBuku,
  Role,
  SystemSettings,
  Tipe,
} from '@/lib/types'

// Business-rule config (BR-01..06) — reads the mutable system settings so
// the System Admin "Kontrol Sistem" page can tune them at runtime.
export const RULES = {
  // Mahasiswa & Mahasiswi share the same loan window; only Dosen differs.
  get loanDays(): Record<Tipe, number> {
    return {
      mahasiswa: db.settings.loanDaysMahasiswa,
      mahasiswi: db.settings.loanDaysMahasiswa,
      dosen: db.settings.loanDaysDosen,
    }
  },
  get loanQuota() {
    return db.settings.loanQuota
  },
  get finePerDay() {
    return db.settings.finePerDay
  },
  get renewalLimit() {
    return db.settings.renewalLimit
  },
}

export class ApiClientError extends Error {
  code: string
  constructor(code: string, message: string) {
    super(message)
    this.code = code
  }
}

const delay = (ms = 350) => new Promise((r) => setTimeout(r, ms + Math.random() * 250))

function paginate<T>(rows: T[], page: number, limit: number): Paginated<T> {
  const capped = Math.min(limit, 100)
  const total = rows.length
  const totalPages = Math.max(1, Math.ceil(total / capped))
  const safePage = Math.min(Math.max(1, page), totalPages)
  return {
    items: rows.slice((safePage - 1) * capped, safePage * capped),
    meta: { page: safePage, limit: capped, total, totalPages },
  }
}

export interface ListBooksParams {
  page?: number
  limit?: number
  q?: string
  kategori?: string
  sort?: 'judul' | 'terbaru' | 'rating' | 'terpopuler'
}

export async function listBooks(params: ListBooksParams = {}): Promise<Paginated<Buku>> {
  await delay()
  const { page = 1, limit = 12, q, kategori, sort = 'judul' } = params
  let rows = db.buku.filter((x) => x.status === 'aktif')
  if (q) {
    const term = q.toLowerCase()
    rows = rows.filter((x) => x.judul.toLowerCase().includes(term) || x.penulis.toLowerCase().includes(term) || x.isbn.includes(term))
  }
  if (kategori) rows = rows.filter((x) => x.kategori === kategori)
  const borrowCount = (id: number) => db.peminjaman.filter((p) => p.bukuId === id).length
  rows = [...rows].sort((a, z) => {
    switch (sort) {
      case 'terbaru': return z.tahunTerbit - a.tahunTerbit
      case 'rating': return z.averageRating - a.averageRating || z.ratingCount - a.ratingCount
      case 'terpopuler': return borrowCount(z.id) - borrowCount(a.id)
      default: return a.judul.localeCompare(z.judul)
    }
  })
  return paginate(rows, page, limit)
}

export async function getBook(id: number): Promise<Buku> {
  await delay(200)
  const found = db.buku.find((x) => x.id === id && x.status === 'aktif')
  if (!found) throw new ApiClientError('BOOK_NOT_FOUND', 'Buku tidak ditemukan.')
  return { ...found }
}

// ---- Circulation (request → approval workflow) ---------------------------
// 'menunggu' and 'pengembalian' rows are requests awaiting a decision by
// Admin Perpustakaan; stock only moves when a request is APPROVED, and only
// returns when the admin CONFIRMS the pengembalian.

const OPEN_STATUSES: Peminjaman['status'][] = ['menunggu', 'dipinjam', 'terlambat', 'pengembalian']

function openLoans(anggotaId: string): Peminjaman[] {
  return db.peminjaman.filter((p) => p.anggotaId === anggotaId && OPEN_STATUSES.includes(p.status))
}

function assertCanBorrow(member: Anggota, book: Buku): void {
  if (book.stokTersedia <= 0)
    throw new ApiClientError('OUT_OF_STOCK', 'Stok buku sedang habis — coba lagi setelah ada yang dikembalikan.')
  if (openLoans(member.id).length >= RULES.loanQuota)
    throw new ApiClientError('LOAN_QUOTA_EXCEEDED', `Kuota peminjaman aktif maksimal ${RULES.loanQuota} buku (BR-02).`)
  if (db.denda.some((d) => d.status === 'belum_dibayar' && d.anggotaId === member.id))
    throw new ApiClientError('UNPAID_FINE_BLOCKS_LOAN', 'Ada denda yang belum dibayar — lunasi dulu sebelum meminjam (BR-04).')
  if (db.peminjaman.some((p) => p.bukuId === book.id && p.anggotaId === member.id && p.status === 'menunggu'))
    throw new ApiClientError('DUPLICATE_LOAN_REQUEST', 'Anda sudah punya pengajuan yang menunggu persetujuan untuk buku ini.')
}

// FR: user files a request with a photo proof; the loan starts only after
// admin approval.
export async function createLoanRequest(input: { bukuId: number; anggotaId: string; buktiUrl: string }): Promise<Peminjaman> {
  await delay()
  const book = db.buku.find((x) => x.id === input.bukuId)
  const member = db.anggota.find((x) => x.id === input.anggotaId)
  if (!book || !member) throw new ApiClientError('NOT_FOUND', 'Buku atau anggota tidak ditemukan.')
  assertCanBorrow(member, book)
  if (!input.buktiUrl) throw new ApiClientError('PROOF_REQUIRED', 'Lampirkan foto bukti terlebih dahulu.')

  db.seq.peminjaman += 1
  const loan: Peminjaman = {
    id: db.seq.peminjaman,
    bukuId: book.id,
    bukuJudul: book.judul,
    anggotaId: member.id,
    anggotaNama: member.nama,
    diajukanPada: new Date().toISOString(),
    tanggalPinjam: null,
    jatuhTempo: null,
    tanggalKembali: null,
    status: 'menunggu',
    perpanjangan: 0,
    buktiPinjamUrl: input.buktiUrl,
    pengembalianDiajukanPada: null,
    buktiKembaliUrl: null,
    catatanKembali: null,
    perpanjanganRequest: null,
  }
  db.peminjaman.unshift(loan)
  db.writeLog({ aksi: 'CREATE_LOAN_REQUEST', entitas: 'peminjaman', detail: `Pengajuan pinjam "${book.judul}" oleh ${member.nama}`, aktor: member.nama, role: member.role })
  return { ...loan }
}

export async function approveLoanRequest(loanId: number, aktor: string): Promise<Peminjaman> {
  await delay()
  const loan = db.peminjaman.find((p) => p.id === loanId)
  if (!loan || loan.status !== 'menunggu') throw new ApiClientError('REQUEST_NOT_PENDING', 'Pengajuan tidak dalam status menunggu.')
  const book = db.buku.find((x) => x.id === loan.bukuId)
  const member = db.anggota.find((x) => x.id === loan.anggotaId)
  if (!book || !member) throw new ApiClientError('NOT_FOUND', 'Buku atau anggota tidak ditemukan.')
  if (book.stokTersedia <= 0) throw new ApiClientError('OUT_OF_STOCK', 'Stok sudah habis — tolak pengajuan ini.')

  // Loan duration is set per book (Kelola Buku), not by member type.
  loan.status = 'dipinjam'
  loan.tanggalPinjam = new Date().toISOString()
  loan.jatuhTempo = new Date(Date.now() + book.durasiPinjamHari * 86400000).toISOString()
  book.stokTersedia -= 1
  db.writeLog({ aksi: 'APPROVE_LOAN', entitas: 'peminjaman', detail: `Persetujuan pinjam "${loan.bukuJudul}" untuk ${loan.anggotaNama}`, aktor, role: 'admin_perpustakaan' })
  return { ...loan }
}

export async function rejectLoanRequest(loanId: number, aktor: string): Promise<Peminjaman> {
  await delay()
  const loan = db.peminjaman.find((p) => p.id === loanId)
  if (!loan || loan.status !== 'menunggu') throw new ApiClientError('REQUEST_NOT_PENDING', 'Pengajuan tidak dalam status menunggu.')
  loan.status = 'ditolak'
  db.writeLog({ aksi: 'REJECT_LOAN', entitas: 'peminjaman', detail: `Penolakan pinjam "${loan.bukuJudul}" untuk ${loan.anggotaNama}`, aktor, role: 'admin_perpustakaan' })
  return { ...loan }
}

// User files a return notice with a photo proof; the book stays "out" until
// the admin reviews the proof and confirms receipt (or declines it).
export async function requestReturn(loanId: number, buktiUrl: string): Promise<Peminjaman> {
  await delay()
  const loan = db.peminjaman.find((p) => p.id === loanId)
  if (!loan || (loan.status !== 'dipinjam' && loan.status !== 'terlambat'))
    throw new ApiClientError('LOAN_NOT_ACTIVE', 'Peminjaman tidak aktif.')
  if (!buktiUrl) throw new ApiClientError('PROOF_REQUIRED', 'Lampirkan foto bukti pengembalian terlebih dahulu.')
  loan.status = 'pengembalian'
  loan.pengembalianDiajukanPada = new Date().toISOString()
  loan.buktiKembaliUrl = buktiUrl
  loan.catatanKembali = null
  db.writeLog({ aksi: 'REQUEST_RETURN', entitas: 'peminjaman', detail: `Pengajuan pengembalian "${loan.bukuJudul}" oleh ${loan.anggotaNama}`, aktor: loan.anggotaNama, role: 'user' })
  return { ...loan }
}

// Admin rejects a return notice (e.g. book not actually handed in, wrong
// photo) with a note; the loan returns to its active state.
export async function declineReturn(loanId: number, catatan: string, aktor: string): Promise<Peminjaman> {
  await delay()
  const loan = db.peminjaman.find((p) => p.id === loanId)
  if (!loan || loan.status !== 'pengembalian')
    throw new ApiClientError('RETURN_NOT_PENDING', 'Tidak ada pengajuan pengembalian untuk ditinjau.')
  const due = loan.jatuhTempo ? new Date(loan.jatuhTempo).getTime() : Date.now()
  loan.status = due < Date.now() ? 'terlambat' : 'dipinjam'
  loan.pengembalianDiajukanPada = null
  loan.buktiKembaliUrl = null
  loan.catatanKembali = catatan || 'Pengajuan pengembalian ditolak.'
  db.writeLog({ aksi: 'DECLINE_RETURN', entitas: 'peminjaman', detail: `Penolakan pengembalian "${loan.bukuJudul}" (${loan.anggotaNama})`, aktor, role: 'admin_perpustakaan' })
  return { ...loan }
}

export async function confirmReturn(loanId: number, aktor: string): Promise<Peminjaman> {
  await delay()
  const loan = db.peminjaman.find((p) => p.id === loanId)
  if (!loan || !['pengembalian', 'dipinjam', 'terlambat'].includes(loan.status))
    throw new ApiClientError('LOAN_NOT_ACTIVE', 'Peminjaman tidak aktif.')
  loan.tanggalKembali = new Date().toISOString()
  const due = loan.jatuhTempo ? new Date(loan.jatuhTempo).getTime() : Date.now()
  const lateDays = Math.max(0, Math.floor((Date.now() - due) / 86400000))
  loan.status = 'dikembalikan'
  const book = db.buku.find((x) => x.id === loan.bukuId)
  if (book) book.stokTersedia = Math.min(book.stokTotal, book.stokTersedia + 1)
  if (lateDays > 0) {
    // Fine rate is set per book (Kelola Buku), not a single library-wide rate.
    const dendaPerHari = book?.dendaPerHari ?? RULES.finePerDay
    db.seq.denda += 1
    db.denda.unshift({ id: db.seq.denda, peminjamanId: loan.id, bukuJudul: loan.bukuJudul, anggotaId: loan.anggotaId, anggotaNama: loan.anggotaNama, hariTerlambat: lateDays, jumlah: lateDays * dendaPerHari, status: 'belum_dibayar', buktiUrl: null })
  }
  db.writeLog({ aksi: 'RETURN_LOAN', entitas: 'peminjaman', detail: `Pengembalian "${loan.bukuJudul}" oleh ${loan.anggotaNama}${lateDays > 0 ? ` (terlambat ${lateDays} hari)` : ''}`, aktor, role: 'admin_perpustakaan' })
  return { ...loan }
}

// User files a renewal request (choose 3/5/7 extra days + a reason); it waits
// on the Sirkulasi "Perpanjangan" tab for an admin decision (BR-06).
export const RENEWAL_DAY_OPTIONS = [3, 5, 7] as const

export async function requestRenewal(loanId: number, input: { hari: number; alasan: string }): Promise<Peminjaman> {
  await delay()
  const loan = db.peminjaman.find((p) => p.id === loanId)
  if (!loan || loan.status !== 'dipinjam' || loan.jatuhTempo === null)
    throw new ApiClientError('LOAN_NOT_ACTIVE', 'Peminjaman tidak aktif.')
  if (loan.perpanjanganRequest)
    throw new ApiClientError('RENEWAL_ALREADY_REQUESTED', 'Sudah ada pengajuan perpanjangan yang menunggu keputusan admin.')
  if (loan.perpanjangan >= RULES.renewalLimit)
    throw new ApiClientError('RENEWAL_LIMIT_REACHED', `Perpanjangan maksimal ${RULES.renewalLimit}x (BR-06).`)
  if (!RENEWAL_DAY_OPTIONS.includes(input.hari as (typeof RENEWAL_DAY_OPTIONS)[number]))
    throw new ApiClientError('INVALID_RENEWAL_DAYS', 'Pilih durasi perpanjangan 3, 5, atau 7 hari.')
  if (!input.alasan.trim())
    throw new ApiClientError('REASON_REQUIRED', 'Sertakan alasan perpanjangan.')
  loan.perpanjanganRequest = { hari: input.hari, alasan: input.alasan.trim(), diajukanPada: new Date().toISOString() }
  db.writeLog({ aksi: 'REQUEST_RENEWAL', entitas: 'peminjaman', detail: `Pengajuan perpanjangan "${loan.bukuJudul}" (${input.hari} hari) oleh ${loan.anggotaNama}`, aktor: loan.anggotaNama, role: 'user' })
  return { ...loan }
}

export async function approveRenewal(loanId: number, aktor: string): Promise<Peminjaman> {
  await delay()
  const loan = db.peminjaman.find((p) => p.id === loanId)
  if (!loan || !loan.perpanjanganRequest || loan.jatuhTempo === null)
    throw new ApiClientError('RENEWAL_NOT_PENDING', 'Tidak ada pengajuan perpanjangan untuk ditinjau.')
  const { hari } = loan.perpanjanganRequest
  loan.perpanjangan += 1
  loan.jatuhTempo = new Date(new Date(loan.jatuhTempo).getTime() + hari * 86400000).toISOString()
  loan.perpanjanganRequest = null
  db.writeLog({ aksi: 'APPROVE_RENEWAL', entitas: 'peminjaman', detail: `Persetujuan perpanjangan "${loan.bukuJudul}" (+${hari} hari) untuk ${loan.anggotaNama}`, aktor, role: 'admin_perpustakaan' })
  return { ...loan }
}

export async function rejectRenewal(loanId: number, aktor: string): Promise<Peminjaman> {
  await delay()
  const loan = db.peminjaman.find((p) => p.id === loanId)
  if (!loan || !loan.perpanjanganRequest)
    throw new ApiClientError('RENEWAL_NOT_PENDING', 'Tidak ada pengajuan perpanjangan untuk ditinjau.')
  loan.perpanjanganRequest = null
  db.writeLog({ aksi: 'REJECT_RENEWAL', entitas: 'peminjaman', detail: `Penolakan perpanjangan "${loan.bukuJudul}" untuk ${loan.anggotaNama}`, aktor, role: 'admin_perpustakaan' })
  return { ...loan }
}

export interface ListLoansParams {
  page?: number
  limit?: number
  anggotaId?: string
  status?: Peminjaman['status'] | Peminjaman['status'][]
  hasRenewalRequest?: boolean
}

export async function listLoans(params: ListLoansParams = {}): Promise<Paginated<Peminjaman>> {
  await delay()
  const { page = 1, limit = 5, anggotaId, status, hasRenewalRequest } = params
  let rows = db.peminjaman
  if (anggotaId) rows = rows.filter((p) => p.anggotaId === anggotaId)
  if (status) {
    const wanted = Array.isArray(status) ? status : [status]
    rows = rows.filter((p) => wanted.includes(p.status))
  }
  if (hasRenewalRequest) rows = rows.filter((p) => p.perpanjanganRequest !== null)
  return paginate(rows.map((p) => ({ ...p })), page, limit)
}

// ---- Fines --------------------------------------------------------------

export async function listFines(params: { page?: number; limit?: number; anggotaId?: string } = {}): Promise<Paginated<Denda>> {
  await delay()
  const { page = 1, limit = 5, anggotaId } = params
  let rows = db.denda
  if (anggotaId) rows = rows.filter((d) => d.anggotaId === anggotaId)
  return paginate(rows.map((d) => ({ ...d })), page, limit)
}

// User submits payment for one or more fines with a photo proof of the
// transfer; they move to 'menunggu_verifikasi' until the admin verifies.
export async function submitFinePayment(ids: number[], buktiUrl: string, aktor: string): Promise<Denda[]> {
  await delay()
  if (!buktiUrl) throw new ApiClientError('PROOF_REQUIRED', 'Lampirkan foto bukti pembayaran terlebih dahulu.')
  const rows = db.denda.filter((d) => ids.includes(d.id) && d.status === 'belum_dibayar')
  if (rows.length === 0) throw new ApiClientError('NO_PAYABLE_FINE', 'Tidak ada denda yang bisa dibayar dari pilihan ini.')
  const total = rows.reduce((s, d) => s + d.jumlah, 0)
  for (const row of rows) {
    row.status = 'menunggu_verifikasi'
    row.buktiUrl = buktiUrl
  }
  db.writeLog({ aksi: 'SUBMIT_FINE_PAYMENT', entitas: 'denda', detail: `Pengajuan pembayaran ${rows.length} denda (Rp${total.toLocaleString('id-ID')}) oleh ${aktor}`, aktor, role: 'user' })
  return rows.map((d) => ({ ...d }))
}

// Admin verifies the proof against money received and marks the fine paid.
export async function confirmFinePayment(id: number, aktor: string): Promise<Denda> {
  await delay()
  const row = db.denda.find((d) => d.id === id)
  if (!row || row.status === 'lunas') throw new ApiClientError('FINE_ALREADY_PAID', 'Denda sudah lunas.')
  row.status = 'lunas'
  db.writeLog({ aksi: 'CONFIRM_FINE_PAYMENT', entitas: 'denda', detail: `Verifikasi pembayaran denda Rp${row.jumlah.toLocaleString('id-ID')} (${row.anggotaNama})`, aktor, role: 'admin_perpustakaan' })
  return { ...row }
}

// Admin rejects the submitted proof; the fine goes back to unpaid.
export async function rejectFinePayment(id: number, aktor: string): Promise<Denda> {
  await delay()
  const row = db.denda.find((d) => d.id === id)
  if (!row || row.status !== 'menunggu_verifikasi') throw new ApiClientError('FINE_NOT_PENDING', 'Tidak ada pengajuan pembayaran untuk ditinjau.')
  row.status = 'belum_dibayar'
  row.buktiUrl = null
  db.writeLog({ aksi: 'REJECT_FINE_PAYMENT', entitas: 'denda', detail: `Penolakan bukti pembayaran denda Rp${row.jumlah.toLocaleString('id-ID')} (${row.anggotaNama})`, aktor, role: 'admin_perpustakaan' })
  return { ...row }
}

// ---- Ratings (BR-08/09, FR-32..35) --------------------------------------

export async function getMyRating(bukuId: number, anggotaId: string): Promise<RatingBuku | null> {
  await delay(150)
  const row = db.ratingBuku.find((r) => r.bukuId === bukuId && r.anggotaId === anggotaId)
  return row ? { ...row } : null
}

export async function listRatings(bukuId: number, params: { page?: number; limit?: number } = {}): Promise<Paginated<RatingBuku>> {
  await delay(250)
  const { page = 1, limit = 5 } = params
  const rows = db.ratingBuku.filter((r) => r.bukuId === bukuId).sort((a, z) => z.updatedAt.localeCompare(a.updatedAt))
  return paginate(rows.map((r) => ({ ...r })), page, limit)
}

export async function upsertRating(input: { bukuId: number; anggotaId: string; rating: number }): Promise<RatingBuku> {
  await delay()
  const member = db.anggota.find((x) => x.id === input.anggotaId)
  if (!member) throw new ApiClientError('NOT_FOUND', 'Anggota tidak ditemukan.')
  const hasHistory = db.peminjaman.some((p) => p.bukuId === input.bukuId && p.anggotaId === input.anggotaId)
  if (!hasHistory)
    throw new ApiClientError('RATING_REQUIRES_LOAN_HISTORY', 'Hanya peminjam buku ini yang dapat memberi rating (BR-08).')
  if (input.rating < 0.5 || input.rating > 5)
    throw new ApiClientError('RATING_OUT_OF_RANGE', 'Rating harus antara 0.5 dan 5.0.')

  let row = db.ratingBuku.find((r) => r.bukuId === input.bukuId && r.anggotaId === input.anggotaId)
  if (row) {
    row.rating = input.rating
    row.updatedAt = new Date().toISOString()
  } else {
    db.seq.rating += 1
    row = { id: db.seq.rating, bukuId: input.bukuId, anggotaId: input.anggotaId, anggotaNama: member.nama, rating: input.rating, updatedAt: new Date().toISOString() }
    db.ratingBuku.push(row)
  }
  db.recomputeRating(input.bukuId)
  const book = db.buku.find((x) => x.id === input.bukuId)
  db.writeLog({ aksi: 'UPSERT_RATING', entitas: 'rating_buku', detail: `Rating ${input.rating.toFixed(1)} untuk "${book?.judul ?? '?'}"`, aktor: member.nama, role: member.role })
  return { ...row }
}

export async function deleteRating(bukuId: number, anggotaId: string): Promise<void> {
  await delay()
  const idx = db.ratingBuku.findIndex((r) => r.bukuId === bukuId && r.anggotaId === anggotaId)
  if (idx === -1) throw new ApiClientError('RATING_NOT_FOUND', 'Rating tidak ditemukan.')
  const [removed] = db.ratingBuku.splice(idx, 1)
  db.recomputeRating(bukuId)
  db.writeLog({ aksi: 'DELETE_RATING', entitas: 'rating_buku', detail: `Hapus rating pada buku #${bukuId}`, aktor: removed!.anggotaNama, role: 'user' })
}

// ---- Members ------------------------------------------------------------

export interface ListMembersParams {
  page?: number
  limit?: number
  q?: string
  role?: Role
  excludeRole?: Role
}

export async function listMembers(params: ListMembersParams = {}): Promise<Paginated<Anggota>> {
  await delay()
  const { page = 1, limit = 5, q, role, excludeRole } = params
  let rows = db.anggota
  if (role) rows = rows.filter((m) => m.role === role)
  if (excludeRole) rows = rows.filter((m) => m.role !== excludeRole)
  if (q) {
    const term = q.toLowerCase()
    rows = rows.filter((m) => m.nama.toLowerCase().includes(term) || m.nim.toLowerCase().includes(term))
  }
  return paginate(rows.map((m) => ({ ...m })), page, limit)
}

// ---- Logs (FR-28..31) ----------------------------------------------------

export async function listLogs(params: { page?: number; limit?: number } = {}): Promise<Paginated<ActivityLog>> {
  await delay()
  const { page = 1, limit = 5 } = params
  return paginate(db.activityLog.map((l) => ({ ...l })), page, limit)
}

// ---- Leaderboard (FR-36..39) ----------------------------------------------

export async function leaderboardBooks(by: 'rating' | 'borrowed', params: { page?: number; limit?: number } = {}): Promise<Paginated<Buku & { borrowCount: number }>> {
  await delay()
  const { page = 1, limit = 5 } = params
  const withCount = db.buku
    .filter((x) => x.status === 'aktif')
    .map((x) => ({ ...x, borrowCount: db.peminjaman.filter((p) => p.bukuId === x.id).length }))
  const sorted = by === 'rating'
    ? withCount.filter((x) => x.ratingCount > 0).sort((a, z) => z.averageRating - a.averageRating || z.ratingCount - a.ratingCount)
    : withCount.filter((x) => x.borrowCount > 0).sort((a, z) => z.borrowCount - a.borrowCount)
  return paginate(sorted, page, limit)
}

// ---- Auth (mock GoTrue) ---------------------------------------------------
// In production the frontend talks to Supabase Auth; here any seeded email
// with the shared demo password signs in. Register creates a `user` account.

export async function login(email: string, password: string): Promise<Anggota> {
  await delay()
  const member = db.anggota.find((m) => m.email.toLowerCase() === email.trim().toLowerCase())
  if (!member || password !== db.DEMO_PASSWORD)
    throw new ApiClientError('INVALID_CREDENTIALS', 'Email atau kata sandi salah.')
  if (member.status === 'nonaktif')
    throw new ApiClientError('ACCOUNT_DISABLED', 'Akun Anda dinonaktifkan — hubungi Admin Perpustakaan.')
  db.writeLog({ aksi: 'LOGIN', entitas: 'auth', detail: `${member.nama} masuk ke sistem`, aktor: member.nama, role: member.role })
  return { ...member }
}

export async function register(input: { nama: string; email: string; nim: string; password: string }): Promise<Anggota> {
  await delay()
  if (!db.settings.registrationOpen)
    throw new ApiClientError('REGISTRATION_CLOSED', 'Pendaftaran sedang ditutup oleh System Admin.')
  if (db.anggota.some((m) => m.email.toLowerCase() === input.email.trim().toLowerCase()))
    throw new ApiClientError('EMAIL_TAKEN', 'Email sudah terdaftar — silakan masuk.')
  if (input.password.length < 6)
    throw new ApiClientError('WEAK_PASSWORD', 'Kata sandi minimal 6 karakter.')
  const member: Anggota = {
    id: `u-${String(db.anggota.length + 1).padStart(2, '0')}`,
    nama: input.nama.trim(),
    email: input.email.trim(),
    nim: input.nim.trim(),
    tipe: 'mahasiswa',
    role: 'user',
    status: 'aktif',
    bergabungPada: new Date().toISOString(),
  }
  db.anggota.push(member)
  db.writeLog({ aksi: 'REGISTER', entitas: 'anggota', detail: `Pendaftaran anggota baru ${member.nama}`, aktor: member.nama, role: 'user' })
  return { ...member }
}

export async function forgotPassword(email: string): Promise<void> {
  await delay()
  // Always succeeds — a real endpoint must not leak which emails exist.
  db.writeLog({ aksi: 'FORGOT_PASSWORD', entitas: 'auth', detail: `Permintaan reset kata sandi (${email})`, aktor: email, role: 'user' })
}

// ---- Member detail (admin clicks a user in any table) ---------------------

export async function getMemberDetail(anggotaId: string): Promise<MemberDetail> {
  await delay(250)
  const member = db.anggota.find((m) => m.id === anggotaId)
  if (!member) throw new ApiClientError('NOT_FOUND', 'Anggota tidak ditemukan.')
  const loans = db.peminjaman.filter((p) => p.anggotaId === anggotaId).map((p) => ({ ...p }))
  const fines = db.denda.filter((d) => d.anggotaId === anggotaId).map((d) => ({ ...d }))
  return {
    member: { ...member },
    loans,
    fines,
    unpaidFineTotal: fines.filter((d) => d.status !== 'lunas').reduce((s, d) => s + d.jumlah, 0),
    activeLoanCount: loans.filter((p) => OPEN_STATUSES.includes(p.status)).length,
    lateCount: loans.filter((p) => p.status === 'terlambat').length,
  }
}

// ---- Book management (Admin Perpustakaan, FR-05..07) ----------------------

export interface BookInput {
  judul: string
  penulis: string
  penerbit: string
  tahunTerbit: number
  isbn: string
  kategori: string
  deskripsi: string
  stokTotal: number
  coverUrl: string | null
  durasiPinjamHari: number
  dendaPerHari: number
}

export async function createBook(input: BookInput, aktor: string): Promise<Buku> {
  await delay()
  db.seq.buku += 1
  const book: Buku = {
    id: db.seq.buku,
    ...input,
    stokTersedia: input.stokTotal,
    averageRating: 0,
    ratingCount: 0,
    status: 'aktif',
  }
  db.buku.push(book)
  db.writeLog({ aksi: 'CREATE_BOOK', entitas: 'buku', detail: `Tambah buku "${book.judul}"`, aktor, role: 'admin_perpustakaan' })
  return { ...book }
}

export async function updateBook(id: number, input: BookInput, aktor: string): Promise<Buku> {
  await delay()
  const book = db.buku.find((x) => x.id === id)
  if (!book) throw new ApiClientError('BOOK_NOT_FOUND', 'Buku tidak ditemukan.')
  const borrowed = book.stokTotal - book.stokTersedia
  if (input.stokTotal < borrowed)
    throw new ApiClientError('STOCK_BELOW_BORROWED', `Stok total tidak boleh di bawah ${borrowed} — sebanyak itu sedang dipinjam.`)
  Object.assign(book, input, { stokTersedia: input.stokTotal - borrowed })
  db.writeLog({ aksi: 'UPDATE_BOOK', entitas: 'buku', detail: `Ubah buku "${book.judul}" (stok total ${book.stokTotal})`, aktor, role: 'admin_perpustakaan' })
  return { ...book }
}

// Soft delete (CLAUDE.md §16): archive, never a hard delete.
export async function archiveBook(id: number, aktor: string): Promise<void> {
  await delay()
  const book = db.buku.find((x) => x.id === id)
  if (!book) throw new ApiClientError('BOOK_NOT_FOUND', 'Buku tidak ditemukan.')
  if (db.peminjaman.some((p) => p.bukuId === id && OPEN_STATUSES.includes(p.status)))
    throw new ApiClientError('BOOK_HAS_ACTIVE_LOANS', 'Masih ada peminjaman aktif untuk buku ini.')
  book.status = 'diarsipkan'
  db.writeLog({ aksi: 'ARCHIVE_BOOK', entitas: 'buku', detail: `Arsipkan buku "${book.judul}"`, aktor, role: 'admin_perpustakaan' })
}

export async function restoreBook(id: number, aktor: string): Promise<void> {
  await delay()
  const book = db.buku.find((x) => x.id === id)
  if (!book) throw new ApiClientError('BOOK_NOT_FOUND', 'Buku tidak ditemukan.')
  book.status = 'aktif'
  db.writeLog({ aksi: 'RESTORE_BOOK', entitas: 'buku', detail: `Pulihkan buku "${book.judul}"`, aktor, role: 'admin_perpustakaan' })
}

export async function listAllBooks(params: { page?: number; limit?: number; q?: string } = {}): Promise<Paginated<Buku>> {
  await delay()
  const { page = 1, limit = 8, q } = params
  let rows = db.buku
  if (q) {
    const term = q.toLowerCase()
    rows = rows.filter((x) => x.judul.toLowerCase().includes(term) || x.penulis.toLowerCase().includes(term) || x.isbn.includes(term))
  }
  return paginate(rows.map((x) => ({ ...x })), page, limit)
}

// Row shape for Admin Perpustakaan's "Kelola User" monitor: who is borrowing
// what, who is late, who owes denda — at a glance.
export interface MemberStats extends Anggota {
  activeLoanCount: number
  lateCount: number
  unpaidFineTotal: number
  activeTitles: string[]
}

export async function listMemberStats(params: { page?: number; limit?: number; q?: string } = {}): Promise<Paginated<MemberStats>> {
  await delay()
  const { page = 1, limit = 5, q } = params
  let rows = db.anggota.filter((m) => m.role === 'user')
  if (q) {
    const term = q.toLowerCase()
    rows = rows.filter((m) => m.nama.toLowerCase().includes(term) || m.nim.toLowerCase().includes(term))
  }
  const withStats: MemberStats[] = rows.map((m) => {
    const open = db.peminjaman.filter((p) => p.anggotaId === m.id && OPEN_STATUSES.includes(p.status))
    return {
      ...m,
      activeLoanCount: open.length,
      lateCount: open.filter((p) => p.status === 'terlambat').length,
      unpaidFineTotal: db.denda
        .filter((d) => d.anggotaId === m.id && d.status === 'belum_dibayar')
        .reduce((s, d) => s + d.jumlah, 0),
      activeTitles: open.map((p) => p.bukuJudul),
    }
  })
  return paginate(withStats, page, limit)
}

// ---- Member management (System Admin, all roles below system_admin) -------

export async function updateMemberRole(id: string, role: Exclude<Role, 'system_admin'>, aktor: string): Promise<Anggota> {
  await delay()
  const member = db.anggota.find((m) => m.id === id)
  if (!member) throw new ApiClientError('NOT_FOUND', 'Anggota tidak ditemukan.')
  if (member.role === 'system_admin')
    throw new ApiClientError('FORBIDDEN_TARGET', 'Akun System Admin tidak dapat dikelola dari sini.')
  member.role = role
  db.writeLog({ aksi: 'UPDATE_MEMBER_ROLE', entitas: 'anggota', detail: `Ubah role ${member.nama} menjadi ${role}`, aktor, role: 'system_admin' })
  return { ...member }
}

export async function setMemberStatus(id: string, status: AnggotaStatus, aktor: string): Promise<Anggota> {
  await delay()
  const member = db.anggota.find((m) => m.id === id)
  if (!member) throw new ApiClientError('NOT_FOUND', 'Anggota tidak ditemukan.')
  if (member.role === 'system_admin')
    throw new ApiClientError('FORBIDDEN_TARGET', 'Akun System Admin tidak dapat dikelola dari sini.')
  member.status = status
  db.writeLog({ aksi: status === 'aktif' ? 'ACTIVATE_MEMBER' : 'DEACTIVATE_MEMBER', entitas: 'anggota', detail: `${status === 'aktif' ? 'Aktifkan' : 'Nonaktifkan'} akun ${member.nama}`, aktor, role: 'system_admin' })
  return { ...member }
}

// Admin Perpustakaan reclassifies a `user` between Mahasiswa/Mahasiswi/Dosen
// (this affects the loan-duration rule, BR-01).
export async function updateMemberTipe(id: string, tipe: Tipe, aktor: string): Promise<Anggota> {
  await delay()
  const member = db.anggota.find((m) => m.id === id)
  if (!member) throw new ApiClientError('NOT_FOUND', 'Anggota tidak ditemukan.')
  if (member.role !== 'user')
    throw new ApiClientError('FORBIDDEN_TARGET', 'Hanya anggota role User yang punya tipe.')
  member.tipe = tipe
  db.writeLog({ aksi: 'UPDATE_MEMBER_TIPE', entitas: 'anggota', detail: `Ubah tipe ${member.nama} menjadi ${tipe}`, aktor, role: 'admin_perpustakaan' })
  return { ...member }
}

// System Admin edits a member's identity fields from the detail overlay.
// (The mock shares one demo password, so a password change is logged but not
// actually persisted to the fake auth store.)
export interface MemberProfilePatch {
  nama?: string
  email?: string
  nim?: string
  password?: string
}

export async function updateMemberProfile(id: string, patch: MemberProfilePatch, aktor: string): Promise<Anggota> {
  await delay()
  const member = db.anggota.find((m) => m.id === id)
  if (!member) throw new ApiClientError('NOT_FOUND', 'Anggota tidak ditemukan.')
  if (member.role === 'system_admin')
    throw new ApiClientError('FORBIDDEN_TARGET', 'Akun System Admin tidak dapat dikelola dari sini.')
  const email = patch.email?.trim()
  if (email && db.anggota.some((m) => m.id !== id && m.email.toLowerCase() === email.toLowerCase()))
    throw new ApiClientError('EMAIL_TAKEN', 'Email sudah dipakai anggota lain.')
  if (patch.password !== undefined && patch.password.length > 0 && patch.password.length < 6)
    throw new ApiClientError('WEAK_PASSWORD', 'Kata sandi minimal 6 karakter.')
  if (patch.nama?.trim()) member.nama = patch.nama.trim()
  if (email) member.email = email
  if (patch.nim?.trim()) member.nim = patch.nim.trim()
  const changed = Object.keys(patch).filter((k) => patch[k as keyof MemberProfilePatch]).join(', ')
  db.writeLog({ aksi: 'UPDATE_MEMBER_PROFILE', entitas: 'anggota', detail: `Ubah data ${member.nama} (${changed})`, aktor, role: 'system_admin' })
  return { ...member }
}

// ---- System settings (System Admin) ---------------------------------------

export async function getSettings(): Promise<SystemSettings> {
  await delay(150)
  return { ...db.settings }
}

export async function updateSettings(patch: Partial<SystemSettings>, aktor: string): Promise<SystemSettings> {
  await delay()
  Object.assign(db.settings, patch)
  db.writeLog({ aksi: 'UPDATE_SETTINGS', entitas: 'sistem', detail: `Ubah pengaturan sistem (${Object.keys(patch).join(', ')})`, aktor, role: 'system_admin' })
  return { ...db.settings }
}

export async function leaderboardStats(): Promise<PlatformStats> {
  await delay(250)
  const rated = db.buku.filter((x) => x.ratingCount > 0)
  return {
    totalBuku: db.buku.filter((x) => x.status === 'aktif').length,
    totalAnggota: db.anggota.length,
    totalPeminjaman: db.peminjaman.length,
    averageRating: rated.length === 0 ? 0 : Math.round((rated.reduce((s, x) => s + x.averageRating, 0) / rated.length) * 100) / 100,
  }
}
