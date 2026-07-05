import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/lib/mock/api'
import { useAuthenticatedSession } from '@/lib/session'

function useInvalidateBooks() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['books'] })
    void qc.invalidateQueries({ queryKey: ['logs'] })
    void qc.invalidateQueries({ queryKey: ['leaderboard'] })
  }
}

// Admin Perpustakaan: full inventory incl. archived books.
export function useAllBooks(params: { page?: number; q?: string }) {
  return useQuery({
    queryKey: ['books', 'all', params],
    queryFn: () => api.listAllBooks(params),
    placeholderData: (prev) => prev,
  })
}

export function useCreateBook() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateBooks()
  return useMutation({
    mutationFn: (input: api.BookInput) => api.createBook(input, user.nama),
    onSuccess: invalidate,
  })
}

export function useUpdateBook() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateBooks()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: api.BookInput }) => api.updateBook(id, input, user.nama),
    onSuccess: invalidate,
  })
}

export function useArchiveBook() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateBooks()
  return useMutation({
    mutationFn: (id: number) => api.archiveBook(id, user.nama),
    onSuccess: invalidate,
  })
}

export function useRestoreBook() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateBooks()
  return useMutation({
    mutationFn: (id: number) => api.restoreBook(id, user.nama),
    onSuccess: invalidate,
  })
}

export function useBooks(params: api.ListBooksParams) {
  return useQuery({
    queryKey: ['books', params],
    queryFn: () => api.listBooks(params),
    placeholderData: (prev) => prev,
  })
}

export function useBook(id: number | null) {
  return useQuery({
    queryKey: ['books', id],
    queryFn: () => api.getBook(id!),
    enabled: id !== null,
  })
}

export function useMyRating(bukuId: number) {
  const { user } = useAuthenticatedSession()
  return useQuery({
    queryKey: ['ratings', bukuId, 'me', user.id],
    queryFn: () => api.getMyRating(bukuId, user.id),
  })
}

export function useBookRatings(bukuId: number, page: number) {
  return useQuery({
    queryKey: ['ratings', bukuId, 'list', page],
    queryFn: () => api.listRatings(bukuId, { page }),
    placeholderData: (prev) => prev,
  })
}

export function useUpsertRating(bukuId: number) {
  const { user } = useAuthenticatedSession()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (rating: number) => api.upsertRating({ bukuId, anggotaId: user.id, rating }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['ratings', bukuId] })
      void qc.invalidateQueries({ queryKey: ['books'] })
      void qc.invalidateQueries({ queryKey: ['leaderboard'] })
    },
  })
}

export function useDeleteRating(bukuId: number) {
  const { user } = useAuthenticatedSession()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: () => api.deleteRating(bukuId, user.id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['ratings', bukuId] })
      void qc.invalidateQueries({ queryKey: ['books'] })
      void qc.invalidateQueries({ queryKey: ['leaderboard'] })
    },
  })
}
