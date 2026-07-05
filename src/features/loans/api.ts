import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/lib/mock/api'
import { useAuthenticatedSession } from '@/lib/session'

function useInvalidateCirculation() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['loans'] })
    void qc.invalidateQueries({ queryKey: ['books'] })
    void qc.invalidateQueries({ queryKey: ['fines'] })
    void qc.invalidateQueries({ queryKey: ['logs'] })
    void qc.invalidateQueries({ queryKey: ['leaderboard'] })
    void qc.invalidateQueries({ queryKey: ['members'] })
  }
}

export function useLoans(params: api.ListLoansParams) {
  return useQuery({
    queryKey: ['loans', params],
    queryFn: () => api.listLoans(params),
    placeholderData: (prev) => prev,
  })
}

// User files a request with a photo proof; the loan starts only after admin
// approval.
export function useCreateLoanRequest() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateCirculation()
  return useMutation({
    mutationFn: ({ bukuId, buktiUrl }: { bukuId: number; buktiUrl: string }) =>
      api.createLoanRequest({ bukuId, anggotaId: user.id, buktiUrl }),
    onSuccess: invalidate,
  })
}

export function useApproveLoanRequest() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateCirculation()
  return useMutation({
    mutationFn: (loanId: number) => api.approveLoanRequest(loanId, user.nama),
    onSuccess: invalidate,
  })
}

export function useRejectLoanRequest() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateCirculation()
  return useMutation({
    mutationFn: (loanId: number) => api.rejectLoanRequest(loanId, user.nama),
    onSuccess: invalidate,
  })
}

// User files a return notice with a photo proof (Pengembalian page).
export function useRequestReturn() {
  const invalidate = useInvalidateCirculation()
  return useMutation({
    mutationFn: ({ loanId, buktiUrl }: { loanId: number; buktiUrl: string }) => api.requestReturn(loanId, buktiUrl),
    onSuccess: invalidate,
  })
}

export function useConfirmReturn() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateCirculation()
  return useMutation({
    mutationFn: (loanId: number) => api.confirmReturn(loanId, user.nama),
    onSuccess: invalidate,
  })
}

export function useDeclineReturn() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateCirculation()
  return useMutation({
    mutationFn: ({ loanId, catatan }: { loanId: number; catatan: string }) => api.declineReturn(loanId, catatan, user.nama),
    onSuccess: invalidate,
  })
}

// Renewal is now a request → admin decision flow (BR-06).
export function useRequestRenewal() {
  const invalidate = useInvalidateCirculation()
  return useMutation({
    mutationFn: ({ loanId, hari, alasan }: { loanId: number; hari: number; alasan: string }) =>
      api.requestRenewal(loanId, { hari, alasan }),
    onSuccess: invalidate,
  })
}

export function useApproveRenewal() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateCirculation()
  return useMutation({
    mutationFn: (loanId: number) => api.approveRenewal(loanId, user.nama),
    onSuccess: invalidate,
  })
}

export function useRejectRenewal() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateCirculation()
  return useMutation({
    mutationFn: (loanId: number) => api.rejectRenewal(loanId, user.nama),
    onSuccess: invalidate,
  })
}
