import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import * as api from '@/lib/mock/api'
import { useAuthenticatedSession } from '@/lib/session'
import type { AnggotaStatus, Role, SystemSettings } from '@/lib/types'

export function useSettings() {
  return useQuery({
    queryKey: ['settings'],
    queryFn: () => api.getSettings(),
  })
}

export function useUpdateSettings() {
  const { user } = useAuthenticatedSession()
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (patch: Partial<SystemSettings>) => api.updateSettings(patch, user.nama),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['settings'] })
      void qc.invalidateQueries({ queryKey: ['logs'] })
    },
  })
}

function useInvalidateMembers() {
  const qc = useQueryClient()
  return () => {
    void qc.invalidateQueries({ queryKey: ['members'] })
    void qc.invalidateQueries({ queryKey: ['logs'] })
  }
}

export function useUpdateMemberRole() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateMembers()
  return useMutation({
    mutationFn: ({ id, role }: { id: string; role: Exclude<Role, 'system_admin'> }) =>
      api.updateMemberRole(id, role, user.nama),
    onSuccess: invalidate,
  })
}

export function useSetMemberStatus() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateMembers()
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: AnggotaStatus }) => api.setMemberStatus(id, status, user.nama),
    onSuccess: invalidate,
  })
}

// System Admin edits a member's identity fields from the detail overlay.
export function useUpdateMemberProfile() {
  const { user } = useAuthenticatedSession()
  const invalidate = useInvalidateMembers()
  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: api.MemberProfilePatch }) =>
      api.updateMemberProfile(id, patch, user.nama),
    onSuccess: invalidate,
  })
}
