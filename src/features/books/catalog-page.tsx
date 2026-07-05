import { useEffect, useState } from 'react'
import { Link, getRouteApi, useNavigate } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { Search } from 'lucide-react'
import { AvailabilityStamp } from '@/components/status-stamps'
import { BookCover } from '@/components/ui/book-cover'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { PageTransition } from '@/components/ui/page-transition'
import { Pagination } from '@/components/ui/pagination'
import { RatingStars } from '@/components/ui/rating-stars'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { KATEGORI } from '@/lib/mock/db'
import type { Buku } from '@/lib/types'
import { useBooks } from '@/features/books/api'
import type { CatalogSearch } from '@/app/router'

// Typed, reactive access to the catalog route's search params. Reading via
// `useSearch({ strict: false })` did not re-render on page changes, so the
// grid appeared stuck until a manual refresh — this fixes that.
const route = getRouteApi('/app/')

const SORT_LABEL = {
  judul: 'Judul A–Z',
  terbaru: 'Terbaru',
  rating: 'Rating tertinggi',
  terpopuler: 'Terpopuler',
} as const

function BookCard({ book }: { book: Buku }) {
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16, scale: 0.97 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -12, scale: 0.96 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
    >
      <Link
        to="/books/$bookId"
        params={{ bookId: String(book.id) }}
        className="group block h-full rounded-card border-2 border-ink bg-paper p-4 shadow-rest transition-[transform,box-shadow] duration-150 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hover active:translate-x-[3px] active:translate-y-[3px] active:shadow-pressed motion-reduce:transform-none"
      >
        <BookCover judul={book.judul} penulis={book.penulis} coverUrl={book.coverUrl} seed={book.id} />
        <div className="mt-3 flex items-start justify-between gap-2">
          <h3 className="font-display text-sm font-extrabold leading-snug">{book.judul}</h3>
        </div>
        <p className="mt-1 font-mono text-[11px] uppercase tracking-wider text-ink/60">{book.penulis}</p>
        <div className="mt-2 flex items-center gap-2">
          <RatingStars value={book.averageRating} size={14} />
          <span className="font-mono text-[11px] text-ink/60">
            {book.ratingCount > 0 ? `${book.averageRating.toFixed(1)} (${book.ratingCount})` : 'belum ada'}
          </span>
        </div>
        <div className="mt-3 flex items-center justify-between">
          <AvailabilityStamp stokTersedia={book.stokTersedia} />
          <span className="font-mono text-[11px] text-ink/60">stok {book.stokTersedia}/{book.stokTotal}</span>
        </div>
      </Link>
    </motion.div>
  )
}

export function CatalogPage() {
  const search = route.useSearch()
  const navigate = useNavigate()
  const [term, setTerm] = useState(search.q ?? '')

  // Debounced search → URL, so the catalog view stays shareable (§14.4)
  useEffect(() => {
    const t = setTimeout(() => {
      if ((search.q ?? '') !== term) {
        void navigate({ to: '/', search: (prev: CatalogSearch) => ({ ...prev, q: term || undefined, page: 1 }) })
      }
    }, 300)
    return () => clearTimeout(t)
  }, [term, search.q, navigate])

  const { data, isLoading } = useBooks({
    page: search.page,
    q: search.q,
    kategori: search.kategori,
    sort: search.sort,
  })

  return (
    <PageTransition>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Katalog Buku</h1>
        <p className="mt-1 text-sm text-ink/70">Koleksi Perpustakaan Fakultas Sains dan Teknologi.</p>
      </header>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/50" />
          <Input
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder="Cari judul, penulis, atau ISBN…"
            className="pl-9"
            aria-label="Cari buku"
          />
        </div>
        <Select
          value={search.kategori ?? 'semua'}
          onValueChange={(v) =>
            navigate({ to: '/', search: (prev: CatalogSearch) => ({ ...prev, kategori: v === 'semua' ? undefined : v, page: 1 }) })
          }
        >
          <SelectTrigger className="w-52" aria-label="Filter kategori">
            <SelectValue placeholder="Kategori" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua kategori</SelectItem>
            {KATEGORI.map((k) => (
              <SelectItem key={k} value={k}>{k}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select
          value={search.sort ?? 'judul'}
          onValueChange={(v) => navigate({ to: '/', search: (prev: CatalogSearch) => ({ ...prev, sort: v as never, page: 1 }) })}
        >
          <SelectTrigger className="w-48" aria-label="Urutkan">
            <SelectValue placeholder="Urutkan" />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(SORT_LABEL).map(([value, label]) => (
              <SelectItem key={value} value={value}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <Skeleton key={i} className="h-80" />
          ))}
        </div>
      ) : data && data.items.length > 0 ? (
        <motion.div layout className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {data.items.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </AnimatePresence>
        </motion.div>
      ) : (
        <EmptyState title="Tidak ada hasil" message="Coba kata kunci lain atau hapus filter kategori." />
      )}

      {data && (
        <div className="mt-8 flex justify-center">
          <Pagination
            meta={data.meta}
            onPageChange={(page) => navigate({ to: '/', search: (prev: CatalogSearch) => ({ ...prev, page }) })}
          />
        </div>
      )}
    </PageTransition>
  )
}
