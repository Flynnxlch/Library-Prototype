import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/lib/mock/api'
import { useAuthenticatedSession } from '@/lib/session'
import type { Tipe } from '@/lib/types'

export function useMembers(params: api.ListMembersParams) {
  return useQuery({
    queryKey: ['members', params],
    queryFn: () => api.listMembers(params),
    placeholderData: (prev) => prev,
  })
}

export function useMemberDetail(anggotaId: string | null) {
  return useQuery({
    queryKey: ['members', 'detail', anggotaId],
    queryFn: () => api.getMemberDetail(anggotaId!),
    enabled: anggotaId !== null,
  })
}

// Admin Perpustakaan reclassifies a user's member type (Mahasiswa /
// Mahasiswi / Dosen) from Kelola User.
export function useUpdateMemberTipe() {
  const { user } = useAuthenticatedSession()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, tipe }: { id: string; tipe: Tipe }) => api.updateMemberTipe(id, tipe, user.nama),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['members'] })
      void qc.invalidateQueries({ queryKey: ['logs'] })
    },
  })
}
