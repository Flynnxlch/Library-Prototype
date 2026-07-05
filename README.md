# Lana-Boken — SIP-FST Frontend

Frontend for the Sistem Informasi Perpustakaan FST (see `../CLAUDE.md` for the full architecture manual). React 19 + React Compiler, Vite 8, Bun, TanStack Router/Query, Tailwind CSS v4 (single global stylesheet), shadcn-style primitives on Radix, and Framer Motion with enter **and** exit animations throughout.

## Run

```bash
bun install
bun run dev      # http://localhost:5173
bun run build    # typecheck + production build
bun run lint
```

## Current state

The Go backend does not exist yet, so the UI runs against a **mock API** (`src/lib/mock/`) that mirrors the documented contract exactly:

- `{ items, meta }` pagination envelope (CLAUDE.md §14), limit capped at 100
- Stable business-rule error codes (`LOAN_QUOTA_EXCEEDED`, `UNPAID_FINE_BLOCKS_LOAN`, `RATING_REQUIRES_LOAN_HISTORY`, …) that the UI branches on
- BR-01..09 simulated: loan duration by member type, loan quota, fine accrual on late return, unpaid-fine block, renewal limit, reservation-only-when-stock-0, verified-reader rating gate, one-rating-per-user upsert
- Every mutation writes an `activity_log` row (visible on the System Admin log page)

Auth is a mock session with a **role switcher** in the header (User → Admin Perpustakaan → System Admin) to exercise the RBAC rank chain. Swap `src/lib/mock/api.ts` calls for real `fetch` in a `src/lib/api-client.ts` + Supabase Auth once the backend lands; the feature hooks won't change.

## Layout

- `src/app/` — route tree, layout shell, animated outlet, RBAC guard
- `src/features/<domain>/` — api hooks + pages per domain (books, loans, fines, reservations, members, logs, leaderboard)
- `src/components/ui/` — design-system primitives (Button, Card, Dialog, Tabs, Select, Table, Pagination, RatingStars, StampBadge, Toast)
- `src/styles/global.css` — the ONLY stylesheet: Tailwind v4 `@theme` tokens per CLAUDE.md §7
