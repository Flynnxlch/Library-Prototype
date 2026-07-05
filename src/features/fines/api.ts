import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/lib/mock/api'
import { useAuthenticatedSession } from '@/lib/session'

export function useFines(params: { page?: number; anggotaId?: string }) {
  return useQuery({
    queryKey: ['fines', params],
    queryFn: () => api.listFines(params),
    placeholderData: (prev) => prev,
  })
}

function useInvalidateFines() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['fines'] })
    void qc.invalidateQueries({ queryKey: ['logs'] })
    void qc.invalidateQueries({ queryKey: ['members'] })
  }
}

// User submits payment for the selected fines with a photo proof.
export function useSubmitFinePayment() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateFines()
  return useMutation({
    mutationFn: ({ ids, buktiUrl }: { ids: number[]; buktiUrl: string }) =>
      api.submitFinePayment(ids, buktiUrl, user.nama),
    onSuccess: invalidate,
  })
}

// Admin verifies the proof and marks the fine paid.
export function useConfirmFinePayment() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateFines()
  return useMutation({
    mutationFn: (id: number) => api.confirmFinePayment(id, user.nama),
    onSuccess: invalidate,
  })
}

export function useRejectFinePayment() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateFines()
  return useMutation({
    mutationFn: (id: number) => api.rejectFinePayment(id, user.nama),
    onSuccess: invalidate,
  })
}
