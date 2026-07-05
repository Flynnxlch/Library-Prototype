import { motion } from 'framer-motion'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

// Signature element (CLAUDE.md §7.5): due-date-stamp status badge.
// Uppercase mono, 2px Ink border, semantic fill, -2deg rotation, no shadow.
const stampVariants = cva(
  'inline-flex items-center rounded-[4px] border-2 border-ink px-2 py-0.5 font-mono text-[11px] font-medium uppercase tracking-widest',
  {
    variants: {
      tone: {
        success: 'bg-success text-paper',
        primary: 'bg-primary text-paper',
        secondary: 'bg-secondary text-ink',
        alert: 'bg-alert text-paper',
        neutral: 'bg-canvas text-ink',
      },
    },
    defaultVariants: { tone: 'neutral' },
  },
)

export interface StampBadgeProps extends VariantProps<typeof stampVariants> {
  children: React.ReactNode
  className?: string
}

function StampBadge({ tone, className, children }: StampBadgeProps) {
  return (
    <motion.span
      initial={{ opacity: 0, scale: 1.4, rotate: -8 }}
      animate={{ opacity: 1, scale: 1, rotate: -2 }}
      exit={{ opacity: 0, scale: 0.7, rotate: 4 }}
      transition={{ type: 'spring', stiffness: 500, damping: 24 }}
      className={cn(stampVariants({ tone }), className)}
    >
      {children}
    </motion.span>
  )
}

export { StampBadge }
