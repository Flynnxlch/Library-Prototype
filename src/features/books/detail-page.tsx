import { useState } from 'react'
import { Link, getRouteApi } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, BookMarked, Pencil, Trash2 } from 'lucide-react'
import { AvailabilityStamp } from '@/components/status-stamps'
import { BookCover } from '@/components/ui/book-cover'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { ImageUpload } from '@/components/ui/image-upload'
import { PageTransition } from '@/components/ui/page-transition'
import { Pagination } from '@/components/ui/pagination'
import { RatingStars } from '@/components/ui/rating-stars'
import { Skeleton } from '@/components/ui/skeleton'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import { useAuthenticatedSession } from '@/lib/session'
import { formatDate } from '@/lib/utils'
import {
  useBook,
  useBookRatings,
  useDeleteRating,
  useMyRating,
  useUpsertRating,
} from '@/features/books/api'
import { useCreateLoanRequest } from '@/features/loans/api'

const route = getRouteApi('/app/books/$bookId')

export function BookDetailPage() {
  const { bookId } = route.useParams()
  const id = Number(bookId)
  const { user, can } = useAuthenticatedSession()
  const { toast } = useToast()
  const isAdmin = can('admin_perpustakaan')

  const { data: book, isLoading } = useBook(id)
  const { data: myRating } = useMyRating(id)
  const [ratingsPage, setRatingsPage] = useState(1)
  const { data: ratings } = useBookRatings(id, ratingsPage)

  const upsertRating = useUpsertRating(id)
  const deleteRating = useDeleteRating(id)
  const createLoanRequest = useCreateLoanRequest()

  const [borrowOpen, setBorrowOpen] = useState(false)
  const [borrowProof, setBorrowProof] = useState<string | null>(null)

  if (isLoading || !book) {
    return (
      <PageTransition>
        <div className="grid gap-6 md:grid-cols-[240px_1fr]">
          <Skeleton className="aspect-[3/4]" />
          <Skeleton className="h-64" />
        </div>
      </PageTransition>
    )
  }

  const available = book.stokTersedia > 0

  function onBorrow() {
    if (!book || !borrowProof) return
    createLoanRequest.mutate(
      { bukuId: book.id, buktiUrl: borrowProof },
      {
        onSuccess: () => {
          setBorrowOpen(false)
          setBorrowProof(null)
          toast({ tone: 'success', title: 'Pengajuan terkirim', message: 'Menunggu persetujuan Admin Perpustakaan.' })
        },
        onError: (err) => {
          setBorrowOpen(false)
          const { title, message } = describeError(err)
          toast({ tone: 'error', title, message })
        },
      },
    )
  }

  function onRate(value: number) {
    upsertRating.mutate(value, {
      onSuccess: () => toast({ tone: 'success', title: 'Rating tersimpan', message: `Anda memberi ${value.toFixed(1)} bintang.` }),
      onError: (err) => {
        const { title, message } = describeError(err)
        toast({ tone: 'error', title, message })
      },
    })
  }

  return (
    <PageTransition>
      <Link to="/" className="mb-5 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-ink/70 hover:text-primary">
        <ArrowLeft className="size-3.5" /> Kembali ke katalog
      </Link>

      <div className="grid gap-8 md:grid-cols-[240px_1fr]">
        <div>
          <BookCover judul={book.judul} penulis={book.penulis} coverUrl={book.coverUrl} seed={book.id} />
        </div>

        <div>
          <div className="flex flex-wrap items-center gap-3">
            <AvailabilityStamp stokTersedia={book.stokTersedia} />
            <span className="font-mono text-xs text-ink/60">stok {book.stokTersedia}/{book.stokTotal}</span>
          </div>
          <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight">{book.judul}</h1>
          <p className="mt-1 text-lg text-ink/80">{book.penulis}</p>

          <div className="mt-3 flex items-center gap-3">
            <RatingStars value={book.averageRating} />
            <span className="font-mono text-sm text-ink/70">
              {book.ratingCount > 0 ? `${book.averageRating.toFixed(1)} · ${book.ratingCount} rating` : 'Belum ada rating'}
            </span>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-2 font-mono text-xs sm:grid-cols-3">
            <div><dt className="uppercase tracking-widest text-ink/50">Penerbit</dt><dd className="mt-0.5">{book.penerbit}</dd></div>
            <div><dt className="uppercase tracking-widest text-ink/50">Tahun</dt><dd className="mt-0.5">{book.tahunTerbit}</dd></div>
            <div><dt className="uppercase tracking-widest text-ink/50">ISBN</dt><dd className="mt-0.5">{book.isbn}</dd></div>
            <div><dt className="uppercase tracking-widest text-ink/50">Kategori</dt><dd className="mt-0.5">{book.kategori}</dd></div>
          </dl>

          <p className="mt-5 max-w-prose leading-relaxed">{book.deskripsi}</p>

          <div className="mt-6 flex flex-wrap gap-3">
            {isAdmin ? (
              <Button asChild>
                <Link to="/admin/books" search={{ editId: book.id }}>
                  <Pencil /> Edit Buku
                </Link>
              </Button>
            ) : available ? (
              <Button onClick={() => setBorrowOpen(true)}>
                <BookMarked /> Ajukan Pinjam
              </Button>
            ) : (
              <Button variant="secondary" disabled>
                <BookMarked /> Stok Habis
              </Button>
            )}
          </div>

          <Card className="mt-8 bg-canvas">
            <CardHeader>
              <CardTitle className="text-base">Rating Anda</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap items-center gap-4">
              <RatingStars
                editable
                size={26}
                value={myRating?.rating ?? 0}
                onChange={onRate}
              />
              <AnimatePresence>
                {myRating && (
                  <motion.div
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -8 }}
                    className="flex items-center gap-3"
                  >
                    <span className="font-mono text-sm">{myRating.rating.toFixed(1)} / 5.0</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        deleteRating.mutate(undefined, {
                          onSuccess: () => toast({ tone: 'success', title: 'Rating dihapus' }),
                        })
                      }
                    >
                      <Trash2 /> Hapus
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>
              <p className="w-full text-xs text-ink/60">
                Hanya anggota yang pernah meminjam buku ini yang dapat memberi rating (BR-08).
              </p>
            </CardContent>
          </Card>

          <section className="mt-8">
            <h2 className="font-display text-lg font-extrabold uppercase">Rating Pembaca</h2>
            {ratings && ratings.items.length > 0 ? (
              <ul className="mt-4 space-y-3">
                <AnimatePresence mode="popLayout">
                  {ratings.items.map((r) => (
                    <motion.li
                      key={r.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      className="flex items-center justify-between gap-4 rounded-card border-2 border-line bg-paper px-4 py-3"
                    >
                      <div>
                        <p className="font-display text-sm font-bold">{r.anggotaNama}</p>
                        <p className="font-mono text-[11px] text-ink/50">{formatDate(r.updatedAt)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <RatingStars value={r.rating} size={15} />
                        <span className="font-mono text-xs">{r.rating.toFixed(1)}</span>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            ) : (
              <p className="mt-3 text-sm text-ink/60">Belum ada rating untuk buku ini.</p>
            )}
            {ratings && (
              <div className="mt-4">
                <Pagination meta={ratings.meta} onPageChange={setRatingsPage} />
              </div>
            )}
          </section>
        </div>
      </div>

      <Dialog
        open={borrowOpen}
        onOpenChange={(open) => { setBorrowOpen(open); if (!open) setBorrowProof(null) }}
        title="Ajukan Peminjaman"
        description={`Pengajuan pinjam "${book.judul}" atas nama ${user.nama} — dipinjamkan setelah disetujui Admin Perpustakaan.`}
      >
        <div className="rounded-card border-2 border-line bg-canvas p-3 font-mono text-xs">
          <p>Durasi pinjam: {book.durasiPinjamHari} hari, dihitung sejak disetujui</p>
          <p className="mt-1">Denda keterlambatan: Rp{book.dendaPerHari.toLocaleString('id-ID')}/hari</p>
        </div>
        <div className="mt-4 flex flex-col gap-1.5">
          <p className="font-mono text-[11px] uppercase tracking-widest text-ink/60">Bukti (mis. foto KTM)</p>
          <ImageUpload value={borrowProof} onChange={setBorrowProof} disabled={createLoanRequest.isPending} />
        </div>
        <div className="mt-5 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => setBorrowOpen(false)}>Batal</Button>
          <Button onClick={onBorrow} disabled={createLoanRequest.isPending || !borrowProof}>
            {createLoanRequest.isPending ? 'Memproses…' : 'Ajukan'}
          </Button>
        </div>
      </Dialog>
    </PageTransition>
  )
}
