import { useState, type FormEvent } from 'react'
import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'framer-motion'
import { Archive, ArchiveRestore, Pencil, Plus, Search, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { EmptyState } from '@/components/ui/empty-state'
import { ImageUpload } from '@/components/ui/image-upload'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageTransition } from '@/components/ui/page-transition'
import { Pagination } from '@/components/ui/pagination'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { StampBadge } from '@/components/ui/stamp-badge'
import { Table, TableBody, TableCell, TableFillerRows, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useToast } from '@/components/ui/toast'
import { describeError } from '@/lib/errors'
import type { BookInput } from '@/lib/mock/api'
import { KATEGORI } from '@/lib/mock/db'
import type { Buku } from '@/lib/types'
import { useAllBooks, useArchiveBook, useBook, useCreateBook, useRestoreBook, useUpdateBook } from '@/features/books/api'

// Deep link from the book detail page's "Edit Buku" button (Admin
// Perpustakaan only): /admin/books?editId=<id> opens straight into that
// book's edit form.
const route = getRouteApi('/app/admin/books')

// Placeholder blurb an admin can drop in when there's no time to write a real
// description yet.
const LOREM =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation.'

const EMPTY_FORM: BookInput = {
  judul: '',
  penulis: '',
  penerbit: '',
  tahunTerbit: new Date().getFullYear(),
  isbn: '',
  kategori: KATEGORI[0],
  deskripsi: '',
  stokTotal: 1,
  coverUrl: null,
  durasiPinjamHari: 7,
  dendaPerHari: 1000,
}

interface BookFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing: Buku | null
  onSubmit: (input: BookInput) => void
  pending: boolean
}

function BookFormDialog({ open, onOpenChange, editing, onSubmit, pending }: BookFormDialogProps) {
  const [form, setForm] = useState<BookInput>(EMPTY_FORM)

  // Reset the form whenever a different book (or "new") opens the dialog.
  const [prevKey, setPrevKey] = useState<string>('closed')
  const key = open ? `${editing?.id ?? 'new'}` : 'closed'
  if (key !== prevKey) {
    setPrevKey(key)
    if (open) {
      setForm(
        editing
          ? {
              judul: editing.judul,
              penulis: editing.penulis,
              penerbit: editing.penerbit,
              tahunTerbit: editing.tahunTerbit,
              isbn: editing.isbn,
              kategori: editing.kategori,
              deskripsi: editing.deskripsi,
              stokTotal: editing.stokTotal,
              coverUrl: editing.coverUrl,
              durasiPinjamHari: editing.durasiPinjamHari,
              dendaPerHari: editing.dendaPerHari,
            }
          : EMPTY_FORM,
      )
    }
  }

  function set<K extends keyof BookInput>(field: K, value: BookInput[K]) {
    setForm((f) => ({ ...f, [field]: value }))
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    onSubmit(form)
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? 'Ubah Buku' : 'Tambah Buku'}
      description={editing ? `Perbarui informasi "${editing.judul}".` : 'Tambahkan koleksi baru ke katalog.'}
      className="max-w-lg"
    >
      <form onSubmit={submit} className="flex max-h-[65svh] flex-col gap-3 overflow-y-auto pr-1">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="judul">Judul</Label>
          <Input id="judul" required value={form.judul} onChange={(e) => set('judul', e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="penulis">Penulis</Label>
            <Input id="penulis" required value={form.penulis} onChange={(e) => set('penulis', e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="penerbit">Penerbit</Label>
            <Input id="penerbit" required value={form.penerbit} onChange={(e) => set('penerbit', e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="tahun">Tahun Terbit</Label>
            <Input
              id="tahun"
              type="number"
              required
              min={1900}
              max={2100}
              value={form.tahunTerbit}
              onChange={(e) => set('tahunTerbit', Number(e.target.value))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="isbn">ISBN</Label>
            <Input id="isbn" required value={form.isbn} onChange={(e) => set('isbn', e.target.value)} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Kategori</Label>
            <Select value={form.kategori} onValueChange={(v) => set('kategori', v)}>
              <SelectTrigger aria-label="Kategori">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {KATEGORI.map((k) => (
                  <SelectItem key={k} value={k}>{k}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="stok">Stok Total</Label>
            <Input
              id="stok"
              type="number"
              required
              min={0}
              value={form.stokTotal}
              onChange={(e) => set('stokTotal', Number(e.target.value))}
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="durasi">Durasi Pinjam (hari)</Label>
            <Input
              id="durasi"
              type="number"
              required
              min={1}
              value={form.durasiPinjamHari}
              onChange={(e) => set('durasiPinjamHari', Number(e.target.value))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="denda">Denda per Hari Telat (Rp)</Label>
            <Input
              id="denda"
              type="number"
              required
              min={0}
              value={form.dendaPerHari}
              onChange={(e) => set('dendaPerHari', Number(e.target.value))}
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Sampul Buku</Label>
          <ImageUpload value={form.coverUrl} onChange={(url) => set('coverUrl', url)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="deskripsi">Deskripsi</Label>
            <Button type="button" variant="ghost" size="sm" onClick={() => set('deskripsi', LOREM)}>
              <Sparkles /> Isi Lorem Ipsum
            </Button>
          </div>
          <textarea
            id="deskripsi"
            required
            rows={3}
            value={form.deskripsi}
            onChange={(e) => set('deskripsi', e.target.value)}
            className="rounded-control border-2 border-ink bg-canvas px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          />
        </div>
        <div className="mt-2 flex justify-end gap-3">
          <Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Batal</Button>
          <Button type="submit" disabled={pending}>
            {pending ? 'Menyimpan…' : editing ? 'Simpan Perubahan' : 'Tambah Buku'}
          </Button>
        </div>
      </form>
    </Dialog>
  )
}

// Kelola Buku — Admin Perpustakaan inventory desk: add, edit, set stock,
// and archive/restore (soft delete, CLAUDE.md §16). Includes archived rows.
export function ManageBooksPage() {
  const { toast } = useToast()
  const { editId } = route.useSearch()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Buku | null>(null)

  const { data, isLoading } = useAllBooks({ page, q: q || undefined })
  const { data: deepLinkTarget } = useBook(editId ?? null)
  const createBook = useCreateBook()
  const updateBook = useUpdateBook()
  const archiveBook = useArchiveBook()
  const restoreBook = useRestoreBook()

  // Once the deep-linked book loads, open its edit form (render-time state
  // adjustment, guarded so it only fires once per editId).
  const [openedForEditId, setOpenedForEditId] = useState<number | null>(null)
  if (editId !== undefined && deepLinkTarget && openedForEditId !== editId) {
    setOpenedForEditId(editId)
    setEditing(deepLinkTarget)
    setFormOpen(true)
  }

  function onFormOpenChange(open: boolean) {
    setFormOpen(open)
    if (!open && editId !== undefined) void navigate({ to: '/admin/books', search: {} })
  }

  function onError(err: unknown) {
    const { title, message } = describeError(err)
    toast({ tone: 'error', title, message })
  }

  function onSubmit(input: BookInput) {
    if (editing) {
      updateBook.mutate(
        { id: editing.id, input },
        {
          onSuccess: () => {
            setFormOpen(false)
            toast({ tone: 'success', title: 'Buku diperbarui', message: `"${input.judul}" tersimpan.` })
          },
          onError,
        },
      )
    } else {
      createBook.mutate(input, {
        onSuccess: () => {
          setFormOpen(false)
          toast({ tone: 'success', title: 'Buku ditambahkan', message: `"${input.judul}" masuk katalog.` })
        },
        onError,
      })
    }
  }

  return (
    <PageTransition>
      <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold uppercase tracking-tight">Kelola Buku</h1>
          <p className="mt-1 text-sm text-ink/70">
            Tambah, ubah, atur stok, dan arsipkan koleksi. Hapus bersifat arsip — riwayat pinjam tetap utuh.
          </p>
        </div>
        <Button onClick={() => { setEditing(null); setFormOpen(true) }}>
          <Plus /> Tambah Buku
        </Button>
      </header>

      <div className="relative mb-5 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink/50" />
        <Input
          value={q}
          onChange={(e) => { setQ(e.target.value); setPage(1) }}
          placeholder="Cari judul, penulis, atau ISBN…"
          className="pl-9"
          aria-label="Cari buku"
        />
      </div>

      {isLoading ? (
        <Skeleton className="h-72" />
      ) : data && data.items.length > 0 ? (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Judul</TableHead>
              <TableHead>Penulis</TableHead>
              <TableHead>Kategori</TableHead>
              <TableHead>Stok</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Aksi</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <AnimatePresence mode="popLayout" initial={false}>
              {data.items.map((book) => (
                <motion.tr
                  key={book.id}
                  layout
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, x: -24 }}
                  transition={{ duration: 0.18 }}
                  className="border-b border-line transition-colors hover:bg-canvas/60"
                >
                  <TableCell className="font-display text-sm font-bold">{book.judul}</TableCell>
                  <TableCell className="text-sm">{book.penulis}</TableCell>
                  <TableCell className="font-mono text-xs">{book.kategori}</TableCell>
                  <TableCell className="font-mono text-xs">{book.stokTersedia}/{book.stokTotal}</TableCell>
                  <TableCell>
                    <StampBadge tone={book.status === 'aktif' ? 'success' : 'neutral'}>
                      {book.status === 'aktif' ? 'Aktif' : 'Diarsipkan'}
                    </StampBadge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => { setEditing(book); setFormOpen(true) }}
                      >
                        <Pencil /> Ubah
                      </Button>
                      {book.status === 'aktif' ? (
                        <Button
                          variant="destructive"
                          size="sm"
                          disabled={archiveBook.isPending}
                          onClick={() =>
                            archiveBook.mutate(book.id, {
                              onSuccess: () => toast({ tone: 'success', title: 'Diarsipkan', message: `"${book.judul}" keluar dari katalog.` }),
                              onError,
                            })
                          }
                        >
                          <Archive /> Arsipkan
                        </Button>
                      ) : (
                        <Button
                          variant="success"
                          size="sm"
                          disabled={restoreBook.isPending}
                          onClick={() =>
                            restoreBook.mutate(book.id, {
                              onSuccess: () => toast({ tone: 'success', title: 'Dipulihkan', message: `"${book.judul}" kembali ke katalog.` }),
                              onError,
                            })
                          }
                        >
                          <ArchiveRestore /> Pulihkan
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </motion.tr>
              ))}
            </AnimatePresence>
            <TableFillerRows count={data.meta.limit - data.items.length} colSpan={6} />
          </TableBody>
        </Table>
      ) : (
        <EmptyState title="Tidak ditemukan" message="Tidak ada buku yang cocok dengan pencarian." />
      )}

      {data && (
        <div className="mt-6 flex justify-center">
          <Pagination meta={data.meta} onPageChange={setPage} />
        </div>
      )}

      <BookFormDialog
        open={formOpen}
        onOpenChange={onFormOpenChange}
        editing={editing}
        onSubmit={onSubmit}
        pending={createBook.isPending || updateBook.isPending}
      />
    </PageTransition>
  )
}
