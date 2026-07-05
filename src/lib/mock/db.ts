// In-memory mock database standing in for the Go API + Postgres.
// Business rules BR-01..09 are simulated here so the UI can exercise the
// same error codes the real backend will return (CLAUDE.md §5.5, §5.6).

import type {
  ActivityLog,
  Anggota,
  Buku,
  Denda,
  Peminjaman,
  RatingBuku,
  Role,
  SystemSettings,
} from '@/lib/types'

const DAY = 24 * 60 * 60 * 1000

function daysFromNow(days: number): string {
  return new Date(Date.now() + days * DAY).toISOString()
}

// A tiny inline SVG used as stand-in photo proof (return receipts, payment
// slips) — the real app uploads to Supabase Storage; the mock just needs a
// renderable image the admin can look at.
export const PLACEHOLDER_PROOF =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="240"><rect width="320" height="240" fill="#EFEDE3"/><rect x="8" y="8" width="304" height="224" fill="none" stroke="#17160F" stroke-width="3"/><text x="160" y="120" font-family="monospace" font-size="18" text-anchor="middle" fill="#17160F">BUKTI FOTO</text><text x="160" y="148" font-family="monospace" font-size="12" text-anchor="middle" fill="#6b675a">contoh unggahan</text></svg>',
  )

export const anggota: Anggota[] = [
  { id: 'u-01', nama: 'Nadia Rahmawati', email: 'nadia@fst.ac.id', nim: '11220910001', tipe: 'mahasiswi', role: 'user', status: 'aktif', bergabungPada: daysFromNow(-320) },
  { id: 'u-02', nama: 'Bima Prasetyo', email: 'bima@fst.ac.id', nim: '11220910044', tipe: 'mahasiswa', role: 'user', status: 'aktif', bergabungPada: daysFromNow(-290) },
  { id: 'u-03', nama: 'Siti Maryam', email: 'maryam@fst.ac.id', nim: '11210910112', tipe: 'mahasiswi', role: 'user', status: 'aktif', bergabungPada: daysFromNow(-410) },
  { id: 'u-04', nama: 'Rafi Hidayat', email: 'rafi@fst.ac.id', nim: '11230910077', tipe: 'mahasiswa', role: 'user', status: 'aktif', bergabungPada: daysFromNow(-150) },
  { id: 'u-05', nama: 'Dr. Andi Wijaya', email: 'andi.wijaya@fst.ac.id', nim: 'D-198802', tipe: 'dosen', role: 'user', status: 'aktif', bergabungPada: daysFromNow(-800) },
  { id: 'u-06', nama: 'Laila Fitriani', email: 'laila@fst.ac.id', nim: '11220910130', tipe: 'mahasiswi', role: 'user', status: 'aktif', bergabungPada: daysFromNow(-260) },
  { id: 'u-07', nama: 'Yusuf Maulana', email: 'yusuf@fst.ac.id', nim: '11210910033', tipe: 'mahasiswa', role: 'user', status: 'nonaktif', bergabungPada: daysFromNow(-500) },
  { id: 'adm-01', nama: 'Ratna Dewi', email: 'ratna@fst.ac.id', nim: 'P-200501', tipe: 'dosen', role: 'admin_perpustakaan', status: 'aktif', bergabungPada: daysFromNow(-900) },
  { id: 'sys-01', nama: 'Gibran Al-Misyal', email: 'gibran@fst.ac.id', nim: 'P-201901', tipe: 'dosen', role: 'system_admin', status: 'aktif', bergabungPada: daysFromNow(-1000) },
]

// Mock credentials — in production this is Supabase Auth (GoTrue).
// Every seeded account shares the same demo password.
export const DEMO_PASSWORD = 'password'

// Demo accounts surfaced on the login page, one per role.
export const DEMO_ACCOUNTS: Record<Role, { email: string; password: string }> = {
  user: { email: 'nadia@fst.ac.id', password: DEMO_PASSWORD },
  admin_perpustakaan: { email: 'ratna@fst.ac.id', password: DEMO_PASSWORD },
  system_admin: { email: 'gibran@fst.ac.id', password: DEMO_PASSWORD },
}

export const settings: SystemSettings = {
  maintenanceMode: false,
  registrationOpen: true,
  loanDaysMahasiswa: 7,
  loanDaysDosen: 14,
  loanQuota: 3,
  finePerDay: 1000,
  renewalLimit: 1,
}

let bukuSeq = 0
type BookSeed = Omit<Buku, 'id' | 'coverUrl' | 'status' | 'averageRating' | 'ratingCount' | 'durasiPinjamHari' | 'dendaPerHari'> & {
  durasiPinjamHari?: number
  dendaPerHari?: number
}

function b(partial: BookSeed): Buku {
  bukuSeq += 1
  return {
    id: bukuSeq,
    coverUrl: null,
    status: 'aktif',
    averageRating: 0,
    ratingCount: 0,
    durasiPinjamHari: 7,
    dendaPerHari: 1000,
    ...partial,
  }
}

export const buku: Buku[] = [
  b({ judul: 'Struktur Data dan Algoritma', penulis: 'Rinaldi Munir', penerbit: 'Informatika', tahunTerbit: 2020, isbn: '978-602-6232-91-1', kategori: 'Informatika', deskripsi: 'Pembahasan lengkap struktur data klasik — list, tree, graph — dengan analisis kompleksitas dan implementasi.', stokTotal: 5, stokTersedia: 3 }),
  b({ judul: 'Matematika Diskrit', penulis: 'Rinaldi Munir', penerbit: 'Informatika', tahunTerbit: 2016, isbn: '978-602-6232-12-6', kategori: 'Matematika', deskripsi: 'Logika, himpunan, relasi, teori graf, dan kombinatorika untuk mahasiswa ilmu komputer.', stokTotal: 4, stokTersedia: 0 }),
  b({ judul: 'Clean Code', penulis: 'Robert C. Martin', penerbit: 'Prentice Hall', tahunTerbit: 2008, isbn: '978-0-13-235088-4', kategori: 'Rekayasa Perangkat Lunak', deskripsi: 'A handbook of agile software craftsmanship — menulis kode yang mudah dibaca dan dirawat.', stokTotal: 3, stokTersedia: 1 }),
  b({ judul: 'The Pragmatic Programmer', penulis: 'Andrew Hunt & David Thomas', penerbit: 'Addison-Wesley', tahunTerbit: 2019, isbn: '978-0-13-595705-9', kategori: 'Rekayasa Perangkat Lunak', deskripsi: 'Edisi ulang tahun ke-20: perjalanan dari journeyman menuju master.', stokTotal: 3, stokTersedia: 2 }),
  b({ judul: 'Kalkulus dan Geometri Analitis Jilid 1', penulis: 'Edwin J. Purcell', penerbit: 'Erlangga', tahunTerbit: 2010, isbn: '978-979-033-102-3', kategori: 'Matematika', deskripsi: 'Limit, turunan, integral, dan aplikasinya — buku wajib kalkulus tingkat pertama.', stokTotal: 8, stokTersedia: 6 }),
  b({ judul: 'Fisika Dasar Universitas', penulis: 'Halliday, Resnick & Walker', penerbit: 'Erlangga', tahunTerbit: 2014, isbn: '978-979-099-101-2', kategori: 'Fisika', deskripsi: 'Mekanika, termodinamika, dan gelombang dengan pendekatan problem-solving.', stokTotal: 6, stokTersedia: 4 }),
  b({ judul: 'Basis Data: Konsep dan Implementasi', penulis: 'Fathansyah', penerbit: 'Informatika', tahunTerbit: 2018, isbn: '978-602-6232-55-3', kategori: 'Informatika', deskripsi: 'Model relasional, normalisasi, SQL, dan perancangan basis data.', stokTotal: 5, stokTersedia: 0 }),
  b({ judul: 'Jaringan Komputer', penulis: 'Andrew S. Tanenbaum', penerbit: 'Pearson', tahunTerbit: 2011, isbn: '978-0-13-212695-3', kategori: 'Informatika', deskripsi: 'Arsitektur jaringan dari lapisan fisik sampai aplikasi.', stokTotal: 4, stokTersedia: 2 }),
  b({ judul: 'Sistem Operasi', penulis: 'Abraham Silberschatz', penerbit: 'Wiley', tahunTerbit: 2018, isbn: '978-1-119-32091-3', kategori: 'Informatika', deskripsi: 'Proses, penjadwalan, memori virtual, dan sistem berkas — the dinosaur book.', stokTotal: 4, stokTersedia: 3 }),
  b({ judul: 'Kimia Dasar: Prinsip dan Terapan Modern', penulis: 'Ralph H. Petrucci', penerbit: 'Erlangga', tahunTerbit: 2011, isbn: '978-979-099-045-9', kategori: 'Kimia', deskripsi: 'Stoikiometri, struktur atom, dan kesetimbangan kimia.', stokTotal: 5, stokTersedia: 5 }),
  b({ judul: 'Biologi Molekuler Sel', penulis: 'Bruce Alberts', penerbit: 'Garland Science', tahunTerbit: 2015, isbn: '978-0-8153-4432-2', kategori: 'Biologi', deskripsi: 'Referensi utama biologi sel dan molekuler.', stokTotal: 3, stokTersedia: 2 }),
  b({ judul: 'Statistika untuk Penelitian', penulis: 'Sugiyono', penerbit: 'Alfabeta', tahunTerbit: 2017, isbn: '978-979-8433-10-8', kategori: 'Matematika', deskripsi: 'Statistika deskriptif dan inferensial dengan contoh penelitian.', stokTotal: 7, stokTersedia: 5 }),
  b({ judul: 'Kecerdasan Buatan', penulis: 'Stuart Russell & Peter Norvig', penerbit: 'Pearson', tahunTerbit: 2021, isbn: '978-0-13-461099-3', kategori: 'Informatika', deskripsi: 'Artificial Intelligence: A Modern Approach, edisi ke-4.', stokTotal: 3, stokTersedia: 1 }),
  b({ judul: 'Pemrograman Web dengan React', penulis: 'Budi Raharjo', penerbit: 'Informatika', tahunTerbit: 2022, isbn: '978-602-6232-99-7', kategori: 'Informatika', deskripsi: 'Membangun antarmuka modern dengan komponen, state, dan hooks.', stokTotal: 4, stokTersedia: 4 }),
  b({ judul: 'Aljabar Linear Elementer', penulis: 'Howard Anton', penerbit: 'Erlangga', tahunTerbit: 2013, isbn: '978-979-099-201-9', kategori: 'Matematika', deskripsi: 'Matriks, ruang vektor, dan transformasi linear.', stokTotal: 6, stokTersedia: 6 }),
  b({ judul: 'Metodologi Penelitian Kuantitatif', penulis: 'Prof. Dr. Suharsimi Arikunto', penerbit: 'Rineka Cipta', tahunTerbit: 2019, isbn: '978-979-518-998-2', kategori: 'Umum', deskripsi: 'Prosedur penelitian: suatu pendekatan praktik.', stokTotal: 5, stokTersedia: 3 }),
  b({ judul: 'Ekologi: Suatu Pendekatan', penulis: 'Odum & Barrett', penerbit: 'Gadjah Mada University Press', tahunTerbit: 2010, isbn: '978-979-420-745-8', kategori: 'Biologi', deskripsi: 'Dasar-dasar ekologi ekosistem dan populasi.', stokTotal: 3, stokTersedia: 3 }),
  b({ judul: 'Design Patterns', penulis: 'Gang of Four', penerbit: 'Addison-Wesley', tahunTerbit: 1994, isbn: '978-0-201-63361-0', kategori: 'Rekayasa Perangkat Lunak', deskripsi: 'Elements of reusable object-oriented software — 23 pola desain klasik.', stokTotal: 2, stokTersedia: 0 }),
  b({ judul: 'Fisika Kuantum', penulis: 'David J. Griffiths', penerbit: 'Cambridge University Press', tahunTerbit: 2018, isbn: '978-1-107-18963-8', kategori: 'Fisika', deskripsi: 'Introduction to Quantum Mechanics, edisi ke-3.', stokTotal: 3, stokTersedia: 2 }),
  b({ judul: 'Machine Learning dengan Python', penulis: 'Aurélien Géron', penerbit: "O'Reilly", tahunTerbit: 2022, isbn: '978-1-098-12597-4', kategori: 'Informatika', deskripsi: 'Hands-on machine learning dengan Scikit-Learn, Keras & TensorFlow.', stokTotal: 4, stokTersedia: 2 }),
]

export const KATEGORI = ['Informatika', 'Matematika', 'Fisika', 'Kimia', 'Biologi', 'Rekayasa Perangkat Lunak', 'Umum'] as const

// Seed rows carry only the "interesting" fields; the return/renewal columns
// default via `withLoanDefaults` below so we don't repeat them 16×. Every
// seeded request already has its loan-request proof attached (as a real
// request always would going forward), unless a row overrides it.
type LoanSeed = Omit<Peminjaman, 'buktiPinjamUrl' | 'pengembalianDiajukanPada' | 'buktiKembaliUrl' | 'catatanKembali' | 'perpanjanganRequest'> & {
  buktiPinjamUrl?: string | null
  pengembalianDiajukanPada?: string | null
  buktiKembaliUrl?: string | null
  perpanjanganRequest?: Peminjaman['perpanjanganRequest']
}

function withLoanDefaults(seed: LoanSeed): Peminjaman {
  return {
    buktiPinjamUrl: PLACEHOLDER_PROOF,
    pengembalianDiajukanPada: null,
    buktiKembaliUrl: null,
    catatanKembali: null,
    perpanjanganRequest: null,
    ...seed,
  }
}

const LOAN_SEEDS: LoanSeed[] = [
  { id: 1, bukuId: 1, bukuJudul: buku[0]!.judul, anggotaId: 'u-01', anggotaNama: 'Nadia Rahmawati', diajukanPada: daysFromNow(-5), tanggalPinjam: daysFromNow(-5), jatuhTempo: daysFromNow(2), tanggalKembali: null, status: 'dipinjam', perpanjangan: 0 },
  { id: 2, bukuId: 3, bukuJudul: buku[2]!.judul, anggotaId: 'u-01', anggotaNama: 'Nadia Rahmawati', diajukanPada: daysFromNow(-40), tanggalPinjam: daysFromNow(-40), jatuhTempo: daysFromNow(-33), tanggalKembali: daysFromNow(-34), status: 'dikembalikan', perpanjangan: 0 },
  { id: 3, bukuId: 2, bukuJudul: buku[1]!.judul, anggotaId: 'u-02', anggotaNama: 'Bima Prasetyo', diajukanPada: daysFromNow(-12), tanggalPinjam: daysFromNow(-12), jatuhTempo: daysFromNow(-5), tanggalKembali: null, status: 'terlambat', perpanjangan: 1 },
  // Nadia has a pending renewal request awaiting admin decision (Perpanjangan tab)
  { id: 4, bukuId: 7, bukuJudul: buku[6]!.judul, anggotaId: 'u-03', anggotaNama: 'Siti Maryam', diajukanPada: daysFromNow(-3), tanggalPinjam: daysFromNow(-3), jatuhTempo: daysFromNow(4), tanggalKembali: null, status: 'dipinjam', perpanjangan: 0, perpanjanganRequest: { hari: 5, alasan: 'Masih dipakai untuk revisi laporan praktikum.', diajukanPada: daysFromNow(-1) } },
  { id: 5, bukuId: 13, bukuJudul: buku[12]!.judul, anggotaId: 'u-05', anggotaNama: 'Dr. Andi Wijaya', diajukanPada: daysFromNow(-6), tanggalPinjam: daysFromNow(-6), jatuhTempo: daysFromNow(8), tanggalKembali: null, status: 'dipinjam', perpanjangan: 0 },
  { id: 6, bukuId: 18, bukuJudul: buku[17]!.judul, anggotaId: 'u-04', anggotaNama: 'Rafi Hidayat', diajukanPada: daysFromNow(-9), tanggalPinjam: daysFromNow(-9), jatuhTempo: daysFromNow(-2), tanggalKembali: null, status: 'terlambat', perpanjangan: 0 },
  { id: 7, bukuId: 5, bukuJudul: buku[4]!.judul, anggotaId: 'u-06', anggotaNama: 'Laila Fitriani', diajukanPada: daysFromNow(-20), tanggalPinjam: daysFromNow(-20), jatuhTempo: daysFromNow(-13), tanggalKembali: daysFromNow(-15), status: 'dikembalikan', perpanjangan: 0 },
  { id: 8, bukuId: 20, bukuJudul: buku[19]!.judul, anggotaId: 'u-07', anggotaNama: 'Yusuf Maulana', diajukanPada: daysFromNow(-4), tanggalPinjam: daysFromNow(-4), jatuhTempo: daysFromNow(3), tanggalKembali: null, status: 'dipinjam', perpanjangan: 0 },
  { id: 9, bukuId: 4, bukuJudul: buku[3]!.judul, anggotaId: 'u-01', anggotaNama: 'Nadia Rahmawati', diajukanPada: daysFromNow(-60), tanggalPinjam: daysFromNow(-60), jatuhTempo: daysFromNow(-53), tanggalKembali: daysFromNow(-55), status: 'dikembalikan', perpanjangan: 0 },
  { id: 10, bukuId: 13, bukuJudul: buku[12]!.judul, anggotaId: 'u-03', anggotaNama: 'Siti Maryam', diajukanPada: daysFromNow(-70), tanggalPinjam: daysFromNow(-70), jatuhTempo: daysFromNow(-63), tanggalKembali: daysFromNow(-64), status: 'dikembalikan', perpanjangan: 0 },
  { id: 11, bukuId: 8, bukuJudul: buku[7]!.judul, anggotaId: 'u-02', anggotaNama: 'Bima Prasetyo', diajukanPada: daysFromNow(-90), tanggalPinjam: daysFromNow(-90), jatuhTempo: daysFromNow(-83), tanggalKembali: daysFromNow(-85), status: 'dikembalikan', perpanjangan: 0 },
  { id: 12, bukuId: 1, bukuJudul: buku[0]!.judul, anggotaId: 'u-07', anggotaNama: 'Yusuf Maulana', diajukanPada: daysFromNow(-100), tanggalPinjam: daysFromNow(-100), jatuhTempo: daysFromNow(-93), tanggalKembali: daysFromNow(-95), status: 'dikembalikan', perpanjangan: 0 },
  // Approval queue seeds — what Admin Perpustakaan sees on Sirkulasi
  { id: 13, bukuId: 9, bukuJudul: buku[8]!.judul, anggotaId: 'u-03', anggotaNama: 'Siti Maryam', diajukanPada: daysFromNow(-1), tanggalPinjam: null, jatuhTempo: null, tanggalKembali: null, status: 'menunggu', perpanjangan: 0 },
  { id: 14, bukuId: 6, bukuJudul: buku[5]!.judul, anggotaId: 'u-02', anggotaNama: 'Bima Prasetyo', diajukanPada: daysFromNow(0), tanggalPinjam: null, jatuhTempo: null, tanggalKembali: null, status: 'menunggu', perpanjangan: 0 },
  // Return awaiting confirmation, with a photo proof already attached
  { id: 15, bukuId: 20, bukuJudul: buku[19]!.judul, anggotaId: 'u-07', anggotaNama: 'Yusuf Maulana', diajukanPada: daysFromNow(-4), tanggalPinjam: daysFromNow(-4), jatuhTempo: daysFromNow(3), tanggalKembali: null, status: 'pengembalian', perpanjangan: 0, buktiKembaliUrl: PLACEHOLDER_PROOF },
  { id: 16, bukuId: 15, bukuJudul: buku[14]!.judul, anggotaId: 'u-04', anggotaNama: 'Rafi Hidayat', diajukanPada: daysFromNow(-2), tanggalPinjam: null, jatuhTempo: null, tanggalKembali: null, status: 'ditolak', perpanjangan: 0 },
]

export const peminjaman: Peminjaman[] = LOAN_SEEDS.map(withLoanDefaults)

export const denda: Denda[] = [
  { id: 1, peminjamanId: 3, bukuJudul: buku[1]!.judul, anggotaId: 'u-02', anggotaNama: 'Bima Prasetyo', hariTerlambat: 5, jumlah: 5000, status: 'belum_dibayar', buktiUrl: null },
  { id: 2, peminjamanId: 6, bukuJudul: buku[17]!.judul, anggotaId: 'u-04', anggotaNama: 'Rafi Hidayat', hariTerlambat: 2, jumlah: 2000, status: 'belum_dibayar', buktiUrl: null },
  { id: 3, peminjamanId: 7, bukuJudul: buku[4]!.judul, anggotaId: 'u-06', anggotaNama: 'Laila Fitriani', hariTerlambat: 3, jumlah: 3000, status: 'lunas', buktiUrl: PLACEHOLDER_PROOF },
]

export const ratingBuku: RatingBuku[] = [
  { id: 1, bukuId: 1, anggotaId: 'u-07', anggotaNama: 'Yusuf Maulana', rating: 4.5, updatedAt: daysFromNow(-80) },
  { id: 2, bukuId: 1, anggotaId: 'u-01', anggotaNama: 'Nadia Rahmawati', rating: 5, updatedAt: daysFromNow(-30) },
  { id: 3, bukuId: 3, anggotaId: 'u-01', anggotaNama: 'Nadia Rahmawati', rating: 4, updatedAt: daysFromNow(-33) },
  { id: 4, bukuId: 4, anggotaId: 'u-01', anggotaNama: 'Nadia Rahmawati', rating: 4.5, updatedAt: daysFromNow(-50) },
  { id: 5, bukuId: 13, anggotaId: 'u-03', anggotaNama: 'Siti Maryam', rating: 5, updatedAt: daysFromNow(-60) },
  { id: 6, bukuId: 8, anggotaId: 'u-02', anggotaNama: 'Bima Prasetyo', rating: 3.5, updatedAt: daysFromNow(-82) },
  { id: 7, bukuId: 5, anggotaId: 'u-06', anggotaNama: 'Laila Fitriani', rating: 4, updatedAt: daysFromNow(-14) },
]

export const activityLog: ActivityLog[] = [
  { id: 1, aksi: 'CREATE_LOAN', entitas: 'peminjaman', detail: 'Peminjaman "Machine Learning dengan Python" oleh Yusuf Maulana', aktor: 'Ratna Dewi', role: 'admin_perpustakaan', timestamp: daysFromNow(-4) },
  { id: 2, aksi: 'RETURN_LOAN', entitas: 'peminjaman', detail: 'Pengembalian "Kalkulus dan Geometri Analitis Jilid 1" oleh Laila Fitriani', aktor: 'Ratna Dewi', role: 'admin_perpustakaan', timestamp: daysFromNow(-15) },
  { id: 3, aksi: 'UPSERT_RATING', entitas: 'rating_buku', detail: 'Rating 5.0 untuk "Struktur Data dan Algoritma"', aktor: 'Nadia Rahmawati', role: 'user', timestamp: daysFromNow(-30) },
  { id: 4, aksi: 'REQUEST_RENEWAL', entitas: 'peminjaman', detail: 'Pengajuan perpanjangan "Basis Data: Konsep dan Implementasi" oleh Siti Maryam', aktor: 'Siti Maryam', role: 'user', timestamp: daysFromNow(-1) },
  { id: 5, aksi: 'PAY_FINE', entitas: 'denda', detail: 'Pembayaran denda Rp3.000 oleh Laila Fitriani', aktor: 'Ratna Dewi', role: 'admin_perpustakaan', timestamp: daysFromNow(-14) },
]

// Recompute cached averages from the seed ratings (mirrors FR-33).
export function recomputeRating(bukuId: number): void {
  const target = buku.find((x) => x.id === bukuId)
  if (!target) return
  const rows = ratingBuku.filter((r) => r.bukuId === bukuId)
  target.ratingCount = rows.length
  target.averageRating = rows.length === 0 ? 0 : Math.round((rows.reduce((s, r) => s + r.rating, 0) / rows.length) * 100) / 100
}

for (const book of buku) recomputeRating(book.id)

let logSeq = activityLog.length
export function writeLog(entry: Omit<ActivityLog, 'id' | 'timestamp'>): void {
  logSeq += 1
  activityLog.unshift({ ...entry, id: logSeq, timestamp: new Date().toISOString() })
}

export const seq = {
  peminjaman: peminjaman.length,
  denda: denda.length,
  rating: ratingBuku.length,
  buku: buku.length,
}
