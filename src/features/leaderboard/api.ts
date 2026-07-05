import { useQuery } from '@tanstack/react-query'
import * as api from '@/lib/mock/api'

export function useLeaderboardBooks(by: 'rating' | 'borrowed', page: number) {
  return useQuery({
    queryKey: ['leaderboard', 'books', by, page],
    queryFn: () => api.leaderboardBooks(by, { page }),
    placeholderData: (prev) => prev,
  })
}

export function useLeaderboardStats() {
  return useQuery({
    queryKey: ['leaderboard', 'stats'],
    queryFn: () => api.leaderboardStats(),
  })
}
