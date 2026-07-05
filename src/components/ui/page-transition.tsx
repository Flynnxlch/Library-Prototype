import { motion } from 'framer-motion'
import type { ReactNode } from 'react'

// Shared route-level transition. Rendered inside the layout's
// AnimatePresence (keyed by pathname) so pages animate in AND out.
const pageVariants = {
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -10 },
}

function PageTransition({ children }: { children: ReactNode }) {
  return (
    <motion.div
      variants={pageVariants}
      initial="initial"
      animate="animate"
      exit="exit"
      transition={{ duration: 0.22, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}

export { PageTransition }
