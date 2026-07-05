import { motion } from 'framer-motion'
import { Archive } from 'lucide-react'

function EmptyState({ title, message }: { title: string; message: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.97 }}
      className="flex flex-col items-center gap-3 rounded-card border-2 border-dashed border-ink/40 bg-canvas px-6 py-14 text-center"
    >
      <Archive className="size-8 text-ink/40" />
      <p className="font-display text-base font-extrabold">{title}</p>
      <p className="max-w-sm text-sm text-ink/60">{message}</p>
    </motion.div>
  )
}

export { EmptyState }
