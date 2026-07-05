import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { motion } from 'framer-motion'
import { BookOpen, Library, Star, Users } from 'lucide-react'
import { PageTransition } from '@/components/ui/page-transition'
import { Pagination } from '@/components/ui/pagination'
import { RatingStars } from '@/components/ui/rating-stars'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableFillerRows, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useLeaderboardBooks, useLeaderboardStats } from '@/features/leaderboard/api'

function StatTile({ icon, label, value, index }: { icon: React.ReactNode; label: string; value: string; index: number }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.06, duration: 0.25, ease: 'easeOut' }}
      className="rounded-card border-2 border-ink bg-paper p-4 shadow-rest"
    >
      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-widest text-ink/60">
        {icon} {label}
      </div>
      <p className="mt-2 font-display text-3xl font-extrabold">{value}</p>
    </motion.div>
  )
}

function RankCell({ rank }: { rank: number }) {
  return (
    <span className="inline-flex size-7 items-center justify-center rounded-full border-2 border-ink bg-secondary font-mono text-xs font-medium">
      {rank}
    </span>
  )
}

export function LeaderboardPage() {
  const [ratingPage, setRatingPage] = useState(1)
  const [borrowPage, setBorrowPage] = useState(1)

  const { data: stats } = useLeaderboardStats()
  const { data: topRated } = useLeaderboardBooks('rating', ratingPage)
  const { data: topBorrowed } = useLeaderboardBooks('borrowed', borrowPage)

  return (
    <PageTransition>
      <header className="mb-6">
        <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Leaderboard</h1>
        <p className="mt-1 text-sm text-ink/70">Buku dengan rating tertinggi dan paling sering dipinjam di perpustakaan FST.</p>
      </header>

      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats ? (
          <>
            <StatTile index={0} icon={<Library className="size-3.5" />} label="Total Buku" value={String(stats.totalBuku)} />
            <StatTile index={1} icon={<Users className="size-3.5" />} label="Total Anggota" value={String(stats.totalAnggota)} />
            <StatTile index={2} icon={<BookOpen className="size-3.5" />} label="Total Peminjaman" value={String(stats.totalPeminjaman)} />
            <StatTile index={3} icon={<Star className="size-3.5" />} label="Rata-rata Rating" value={stats.averageRating.toFixed(2)} />
          </>
        ) : (
          Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-24" />)
        )}
      </div>

      <Tabs defaultValue="rating">
        <TabsList>
          <TabsTrigger value="rating">Rating Tertinggi</TabsTrigger>
          <TabsTrigger value="borrowed">Paling Sering Dipinjam</TabsTrigger>
        </TabsList>

        <TabsContent value="rating">
          {topRated ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14">#</TableHead>
                    <TableHead>Buku</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead className="text-right">Jumlah Rating</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topRated.items.map((b, i) => (
                    <TableRow key={b.id}>
                      <TableCell><RankCell rank={(topRated.meta.page - 1) * topRated.meta.limit + i + 1} /></TableCell>
                      <TableCell>
                        <Link to="/books/$bookId" params={{ bookId: String(b.id) }} className="font-display text-sm font-bold hover:text-primary">
                          {b.judul}
                        </Link>
                        <span className="block font-mono text-[11px] text-ink/50">{b.penulis}</span>
                      </TableCell>
                      <TableCell>
                        <span className="flex items-center gap-2">
                          <RatingStars value={b.averageRating} size={14} />
                          <span className="font-mono text-xs">{b.averageRating.toFixed(1)}</span>
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">{b.ratingCount}</TableCell>
                    </TableRow>
                  ))}
                  <TableFillerRows count={topRated.meta.limit - topRated.items.length} colSpan={4} />
                </TableBody>
              </Table>
              <div className="mt-4 flex justify-center">
                <Pagination meta={topRated.meta} onPageChange={setRatingPage} />
              </div>
            </>
          ) : (
            <Skeleton className="h-64" />
          )}
        </TabsContent>

        <TabsContent value="borrowed">
          {topBorrowed ? (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-14">#</TableHead>
                    <TableHead>Buku</TableHead>
                    <TableHead className="text-right">Total Dipinjam</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topBorrowed.items.map((b, i) => (
                    <TableRow key={b.id}>
                      <TableCell><RankCell rank={(topBorrowed.meta.page - 1) * topBorrowed.meta.limit + i + 1} /></TableCell>
                      <TableCell>
                        <Link to="/books/$bookId" params={{ bookId: String(b.id) }} className="font-display text-sm font-bold hover:text-primary">
                          {b.judul}
                        </Link>
                        <span className="block font-mono text-[11px] text-ink/50">{b.penulis}</span>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">{b.borrowCount}×</TableCell>
                    </TableRow>
                  ))}
                  <TableFillerRows count={topBorrowed.meta.limit - topBorrowed.items.length} colSpan={3} />
                </TableBody>
              </Table>
              <div className="mt-4 flex justify-center">
                <Pagination meta={topBorrowed.meta} onPageChange={setBorrowPage} />
              </div>
            </>
          ) : (
            <Skeleton className="h-64" />
          )}
        </TabsContent>
      </Tabs>
    </PageTransition>
  )
}
