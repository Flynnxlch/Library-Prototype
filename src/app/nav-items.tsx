import {
  BookCopy,
  BookMarked,
  ClipboardCheck,
  HandCoins,
  LayoutDashboard,
  Library,
  MonitorCog,
  PackageCheck,
  ScrollText,
  UserCog,
  Users,
} from 'lucide-react'
import type { Role } from '@/lib/types'

export interface NavItem {
  to: string
  label: string
  icon: React.ReactNode
}

// Each role gets its own sidebar. Leaderboard is intentionally absent —
// it's an independent panel toggled from the Navbar (User only), not a
// destination.
const USER_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard className="size-4 shrink-0" /> },
  { to: '/', label: 'Katalog', icon: <Library className="size-4 shrink-0" /> },
  { to: '/loans', label: 'Peminjaman', icon: <BookMarked className="size-4 shrink-0" /> },
  { to: '/returns', label: 'Pengembalian', icon: <PackageCheck className="size-4 shrink-0" /> },
  { to: '/fines', label: 'Denda', icon: <HandCoins className="size-4 shrink-0" /> },
]

const ADMIN_NAV: NavItem[] = [
  { to: '/admin', label: 'Dashboard', icon: <LayoutDashboard className="size-4 shrink-0" /> },
  { to: '/', label: 'Katalog', icon: <Library className="size-4 shrink-0" /> },
  { to: '/admin/circulation', label: 'Sirkulasi', icon: <ClipboardCheck className="size-4 shrink-0" /> },
  { to: '/admin/books', label: 'Kelola Buku', icon: <BookCopy className="size-4 shrink-0" /> },
  { to: '/admin/users', label: 'Kelola User', icon: <Users className="size-4 shrink-0" /> },
  { to: '/fines', label: 'Denda', icon: <HandCoins className="size-4 shrink-0" /> },
]

// System Admin monitors the system itself — no katalog/peminjaman here.
const SYSTEM_NAV: NavItem[] = [
  { to: '/system', label: 'Dashboard', icon: <LayoutDashboard className="size-4 shrink-0" /> },
  { to: '/logs', label: 'Log Aktivitas', icon: <ScrollText className="size-4 shrink-0" /> },
  { to: '/system/control', label: 'Kontrol Sistem', icon: <MonitorCog className="size-4 shrink-0" /> },
  { to: '/system/members', label: 'Kelola Anggota', icon: <UserCog className="size-4 shrink-0" /> },
]

export const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  user: USER_NAV,
  admin_perpustakaan: ADMIN_NAV,
  system_admin: SYSTEM_NAV,
}

// Where each role lands after login.
export const HOME_BY_ROLE: Record<Role, string> = {
  user: '/dashboard',
  admin_perpustakaan: '/admin',
  system_admin: '/system',
}
