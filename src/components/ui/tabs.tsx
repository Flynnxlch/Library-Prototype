import * as React from 'react'
import * as TabsPrimitive from '@radix-ui/react-tabs'
import { cn } from '@/lib/utils'

const Tabs = TabsPrimitive.Root

function TabsList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn('inline-flex flex-wrap items-center gap-2', className)}
      {...props}
    />
  )
}

function TabsTrigger({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'inline-flex h-9 cursor-pointer items-center rounded-control border-2 border-ink bg-canvas px-4 font-display text-xs font-bold uppercase tracking-wide',
        'transition-[transform,box-shadow,background-color] duration-150',
        'shadow-rest hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-hover',
        'data-[state=active]:translate-x-[3px] data-[state=active]:translate-y-[3px] data-[state=active]:bg-primary data-[state=active]:text-paper data-[state=active]:shadow-pressed',
        'motion-reduce:transform-none',
        className,
      )}
      {...props}
    />
  )
}

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn('mt-5 outline-none', className)} {...props} />
}

export { Tabs, TabsList, TabsTrigger, TabsContent }
