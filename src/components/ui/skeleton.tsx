import { cn } from '@/lib/utils'

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn('animate-pulse rounded-card border-2 border-line bg-line/60', className)}
      {...props}
    />
  )
}

export { Skeleton }
