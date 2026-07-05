import { Link, createRootRoute, createRoute, createRouter } from '@tanstack/react-router'
import { AppLayout } from '@/app/layout'
import { RequireRole } from '@/app/require-role'
import { PageTransition } from '@/components/ui/page-transition'
import { LoginPage } from '@/features/auth/login-page'
import { RegisterPage } from '@/features/auth/register-page'
import { ForgotPasswordPage } from '@/features/auth/forgot-password-page'
import { CatalogPage } from '@/features/books/catalog-page'
import { BookDetailPage } from '@/features/books/detail-page'
import { ManageBooksPage } from '@/features/books/manage-books-page'
import { CirculationPage } from '@/features/circulation/circulation-page'
import { AdminDashboardPage } from '@/features/dashboard/admin-dashboard'
import { SystemDashboardPage } from '@/features/dashboard/system-dashboard'
import { UserDashboardPage } from '@/features/dashboard/user-dashboard'
import { FinesPage } from '@/features/fines/fines-page'
import { LeaderboardPage } from '@/features/leaderboard/leaderboard-page'
import { LoansPage } from '@/features/loans/loans-page'
import { ReturnsPage } from '@/features/loans/returns-page'
import { LogsPage } from '@/features/logs/logs-page'
import { UserManagementPage } from '@/features/members/user-management-page'
import { SystemControlPage } from '@/features/system/system-control-page'
import { SystemMembersPage } from '@/features/system/system-members-page'

const SORTS = ['judul', 'terbaru', 'rating', 'terpopuler'] as const
type Sort = (typeof SORTS)[number]

export interface CatalogSearch {
  page?: number
  q?: string
  kategori?: string
  sort?: Sort
}

export interface ManageBooksSearch {
  editId?: number
}

const rootRoute = createRootRoute({
  notFoundComponent: () => (
    <PageTransition>
      <div className="mx-auto mt-16 max-w-md rounded-card border-2 border-ink bg-paper p-8 text-center shadow-rest">
        <h1 className="font-display text-xl font-extrabold uppercase">404 — Tidak Ditemukan</h1>
        <p className="mt-2 text-sm text-ink/70">Halaman yang Anda cari tidak ada di katalog.</p>
        <Link to="/" className="mt-4 inline-block font-mono text-xs uppercase tracking-widest text-primary underline">
          Kembali ke katalog
        </Link>
      </div>
    </PageTransition>
  ),
})

// ---- Auth screens (outside the app shell) ---------------------------------

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  component: LoginPage,
})

const registerRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/register',
  component: RegisterPage,
})

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/forgot-password',
  component: ForgotPasswordPage,
})

// ---- Authenticated shell ---------------------------------------------------

const appRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'app',
  component: AppLayout,
})

const catalogRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/',
  component: CatalogPage,
  validateSearch: (search: Record<string, unknown>): CatalogSearch => ({
    page: search.page !== undefined ? Math.max(1, Number(search.page) || 1) : undefined,
    q: typeof search.q === 'string' && search.q !== '' ? search.q : undefined,
    kategori: typeof search.kategori === 'string' && search.kategori !== '' ? search.kategori : undefined,
    sort: SORTS.includes(search.sort as Sort) ? (search.sort as Sort) : undefined,
  }),
})

const bookDetailRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/books/$bookId',
  component: BookDetailPage,
})

const userDashboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/dashboard',
  component: UserDashboardPage,
})

const loansRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/loans',
  component: LoansPage,
})

const returnsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/returns',
  component: ReturnsPage,
})

const finesRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/fines',
  component: FinesPage,
})

const leaderboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/leaderboard',
  component: LeaderboardPage,
})

// ---- Admin Perpustakaan ----------------------------------------------------

const adminDashboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/admin',
  component: () => (
    <RequireRole role="admin_perpustakaan">
      <AdminDashboardPage />
    </RequireRole>
  ),
})

const circulationRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/admin/circulation',
  component: () => (
    <RequireRole role="admin_perpustakaan">
      <CirculationPage />
    </RequireRole>
  ),
})

const manageBooksRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/admin/books',
  component: () => (
    <RequireRole role="admin_perpustakaan">
      <ManageBooksPage />
    </RequireRole>
  ),
  validateSearch: (search: Record<string, unknown>): ManageBooksSearch => ({
    editId: search.editId !== undefined && !Number.isNaN(Number(search.editId)) ? Number(search.editId) : undefined,
  }),
})

const userManagementRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/admin/users',
  component: () => (
    <RequireRole role="admin_perpustakaan">
      <UserManagementPage />
    </RequireRole>
  ),
})

// ---- System Admin ------------------------------------------------------------

const systemDashboardRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/system',
  component: () => (
    <RequireRole role="system_admin">
      <SystemDashboardPage />
    </RequireRole>
  ),
})

const systemControlRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/system/control',
  component: () => (
    <RequireRole role="system_admin">
      <SystemControlPage />
    </RequireRole>
  ),
})

const systemMembersRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/system/members',
  component: () => (
    <RequireRole role="system_admin">
      <SystemMembersPage />
    </RequireRole>
  ),
})

const logsRoute = createRoute({
  getParentRoute: () => appRoute,
  path: '/logs',
  component: () => (
    <RequireRole role="system_admin">
      <LogsPage />
    </RequireRole>
  ),
})

const routeTree = rootRoute.addChildren([
  loginRoute,
  registerRoute,
  forgotPasswordRoute,
  appRoute.addChildren([
    catalogRoute,
    bookDetailRoute,
    userDashboardRoute,
    loansRoute,
    returnsRoute,
    finesRoute,
    leaderboardRoute,
    adminDashboardRoute,
    circulationRoute,
    manageBooksRoute,
    userManagementRoute,
    systemDashboardRoute,
    systemControlRoute,
    systemMembersRoute,
    logsRoute,
  ]),
])

export const router = createRouter({ routeTree })

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}
