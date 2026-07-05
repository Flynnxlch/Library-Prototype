import * as React from 'react'
import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

// Signature press interaction (CLAUDE.md §7.4): lift on hover, stamp on press.
const pressMotion =
  'transition-[transform,box-shadow,background-color] duration-150 ' +
  'shadow-rest hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hover ' +
  'active:translate-x-[3px] active:translate-y-[3px] active:shadow-pressed ' +
  'motion-reduce:transform-none motion-reduce:hover:translate-0 motion-reduce:active:translate-0'

const buttonVariants = cva(
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-display text-sm font-bold uppercase tracking-wide rounded-control disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4',
  {
    variants: {
      variant: {
        primary: `border-[3px] border-ink bg-primary text-paper ${pressMotion}`,
        secondary: `border-2 border-ink bg-canvas text-ink ${pressMotion}`,
        destructive: `border-[3px] border-ink bg-alert text-paper ${pressMotion}`,
        success: `border-[3px] border-ink bg-success text-paper ${pressMotion}`,
        ghost: 'border-2 border-transparent bg-transparent text-ink hover:border-ink transition-colors',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-12 px-6 text-base',
        icon: 'size-10',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  },
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : 'button'
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />
}

export { Button }
