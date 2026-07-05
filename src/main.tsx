import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'

// Self-hosted fonts (CLAUDE.md §7.3) — no external font requests
import '@fontsource-variable/archivo'
import '@fontsource-variable/source-serif-4'
import '@fontsource-variable/jetbrains-mono'
import '@/styles/global.css'

import { router } from '@/app/router'
import { ToastProvider } from '@/components/ui/toast'
import { queryClient } from '@/lib/query-client'
import { SessionProvider } from '@/lib/session'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </SessionProvider>
    </QueryClientProvider>
  </StrictMode>,
)
