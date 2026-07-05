import { forwardRef, useRef } from 'react'
import { Outlet, RouterContextProvider, useRouter } from '@tanstack/react-router'
import type { AnyRouter } from '@tanstack/react-router'
import { motion, useIsPresent } from 'framer-motion'

// TanStack Router + AnimatePresence: the exiting copy of a page would
// otherwise re-render against the NEW route match (its match stores get
// removed/replaced on navigation, crashing or duplicating the new page).
// Fix: keep a snapshot router whose `stores` are frozen — same values, but
// they never emit — refreshed on every render WHILE this instance is still
// present, and hand THAT frozen copy to the tree only once it starts
// exiting, so it stays intact for the duration of the exit animation.
// (The classic `cloneDeep(router)` recipe overflows the call stack on
// current router versions, so we freeze only the reactive surface.)
//
// This can't freeze-and-provide in one step, though. By the time
// AnimatePresence flips `isPresent` to false and re-renders this instance,
// the LIVE router has already committed the new route's matches — that
// happens synchronously in `navigate()`, well before React gets around to
// unmounting/exiting anything. So capturing the snapshot only at the exit
// transition would freeze the *new* route's data, not this instance's own —
// reintroducing the exact crash this hack exists to prevent.
//
// The ORIGINAL version of this file went too far the other way: it froze
// on every render while present, but then handed that frozen copy to
// `<Outlet/>` unconditionally — even while present. Since this component
// only re-renders when its own `key` (pathname) changes — not on every
// search-param navigation (pagination, filters, sort, all within the same
// pathname) — that snapshot was effectively captured once at initial mount
// and never updated again, so nested hooks like `useSearch()` read stale
// state forever: the URL changed but the page never did, until a hard
// refresh remounted everything.
//
// So: refresh the frozen snapshot every render while present (cheap, and
// guaranteed to reflect this instance's own still-current route, since it
// never renders with a foreign route's matches while flagged present) —
// but only ever *provide* it once presence flips off. While present,
// provide the live router directly so descendant hooks stay reactive.

interface FrozenStore {
  get: () => unknown
  subscribe: () => { unsubscribe: () => void }
  routeId?: string
}

function frozenStore(value: unknown, routeId?: string): FrozenStore {
  return { get: () => value, subscribe: () => ({ unsubscribe: () => {} }), routeId }
}

interface LiveStores {
  status: FrozenStore
  loadedAt: FrozenStore
  isLoading: FrozenStore
  isTransitioning: FrozenStore
  location: FrozenStore
  resolvedLocation: FrozenStore
  statusCode: FrozenStore
  redirect: FrozenStore
  matchesId: FrozenStore
  matches: FrozenStore
  firstId: FrozenStore
  hasPending: FrozenStore
  matchRouteDeps: FrozenStore
  matchStores: Map<string, FrozenStore>
  __store: FrozenStore
  getRouteMatchStore: (routeId: string) => FrozenStore
}

function freezeRouter(router: AnyRouter): AnyRouter {
  const live = (router as unknown as { stores: LiveStores }).stores

  const matchStores = new Map<string, FrozenStore>()
  for (const id of live.matchesId.get() as string[]) {
    const store = live.matchStores.get(id)
    if (store) matchStores.set(id, frozenStore(store.get(), store.routeId))
  }

  const byRouteId = new Map<string, FrozenStore>()
  const stores: LiveStores = {
    status: frozenStore(live.status.get()),
    loadedAt: frozenStore(live.loadedAt.get()),
    isLoading: frozenStore(live.isLoading.get()),
    isTransitioning: frozenStore(live.isTransitioning.get()),
    location: frozenStore(live.location.get()),
    resolvedLocation: frozenStore(live.resolvedLocation.get()),
    statusCode: frozenStore(live.statusCode.get()),
    redirect: frozenStore(live.redirect.get()),
    matchesId: frozenStore(live.matchesId.get()),
    matches: frozenStore(live.matches.get()),
    firstId: frozenStore(live.firstId.get()),
    hasPending: frozenStore(live.hasPending.get()),
    matchRouteDeps: frozenStore(live.matchRouteDeps.get()),
    matchStores,
    __store: frozenStore(live.__store.get()),
    getRouteMatchStore: (routeId) => {
      let cached = byRouteId.get(routeId)
      if (!cached) {
        let value: unknown
        for (const store of matchStores.values()) {
          const match = store.get() as { routeId?: string } | undefined
          if (match?.routeId === routeId) {
            value = match
            break
          }
        }
        cached = frozenStore(value)
        byRouteId.set(routeId, cached)
      }
      return cached
    },
  }

  const frozen = Object.assign(
    Object.create(Object.getPrototypeOf(router) as object),
    router,
    { stores },
  ) as AnyRouter
  return frozen
}

const AnimatedOutlet = forwardRef<HTMLDivElement>((_, ref) => {
  const router = useRouter()
  const isPresent = useIsPresent()
  const frozen = useRef<AnyRouter>(router)

  // Keep the snapshot current for as long as this instance is present —
  // cheap, and always correct, since this instance can only ever render
  // with ITS OWN route's matches while flagged present.
  if (isPresent) {
    frozen.current = freezeRouter(router)
  }

  // But only ever hand that snapshot to the tree once presence flips off;
  // while present, the live router keeps descendant hooks reactive.
  const provided = isPresent ? router : frozen.current

  return (
    <motion.div ref={ref}>
      <RouterContextProvider router={provided}>
        <Outlet />
      </RouterContextProvider>
    </motion.div>
  )
})
AnimatedOutlet.displayName = 'AnimatedOutlet'

export { AnimatedOutlet }
