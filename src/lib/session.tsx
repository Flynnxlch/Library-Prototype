// Mock session layer. In production this is backed by supabase-js's
// auth listener (CLAUDE.md §6.2); here login/register go through the mock
// API and the signed-in Anggota is persisted to localStorage so a refresh
// keeps the session alive.

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import * as api from '@/lib/mock/api'
import { anggota } from '@/lib/mock/db'
import { hasRole, type Anggota, type Role } from '@/lib/types'

const STORAGE_KEY = 'lana-boken.session'

interface Session {
  user: Anggota | null
  role: Role | null
  can: (required: Role) => boolean
  login: (email: string, password: string) => Promise<Anggota>
  register: (input: { nama: string; email: string; nim: string; password: string }) => Promise<Anggota>
  logout: () => void
}

const SessionContext = createContext<Session | null>(null)

function readStoredUser(): Anggota | null {
  try {
    const id = localStorage.getItem(STORAGE_KEY)
    if (!id) return null
    // Re-resolve against the mock DB — the stored blob may be stale.
    return anggota.find((a) => a.id === id && a.status === 'aktif') ?? null
  } catch {
    return null
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<Anggota | null>(readStoredUser)

  const value = useMemo<Session>(
    () => ({
      user,
      role: user?.role ?? null,
      can: (required) => (user ? hasRole(user.role, required) : false),
      login: async (email, password) => {
        const member = await api.login(email, password)
        localStorage.setItem(STORAGE_KEY, member.id)
        setUser(member)
        return member
      },
      register: async (input) => {
        const member = await api.register(input)
        localStorage.setItem(STORAGE_KEY, member.id)
        setUser(member)
        return member
      },
      logout: () => {
        localStorage.removeItem(STORAGE_KEY)
        setUser(null)
      },
    }),
    [user],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useSession(): Session {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used within SessionProvider')
  return ctx
}

// For screens inside the authenticated shell: `user` is guaranteed non-null
// because the router redirects to /login before rendering them.
// eslint-disable-next-line react-refresh/only-export-components
export function useAuthenticatedSession() {
  const session = useSession()
  if (!session.user) throw new Error('useAuthenticatedSession outside authenticated shell')
  return { ...session, user: session.user, role: session.user.role }
}
