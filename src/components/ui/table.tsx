import * as React from 'react'
import { cn } from '@/lib/utils'

function Table({ className, ...props }: React.HTMLAttributes<HTMLTableElement>) {
  return (
    <div className="w-full overflow-x-auto rounded-card border-2 border-ink bg-paper shadow-rest">
      <table className={cn('w-full caption-bottom text-sm', className)} {...props} />
    </div>
  )
}

function TableHeader({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn('border-b-2 border-ink bg-canvas', className)} {...props} />
}

function TableBody({ className, ...props }: React.HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />
}

function TableRow({ className, ...props }: React.HTMLAttributes<HTMLTableRowElement>) {
  return <tr className={cn('border-b border-line transition-colors hover:bg-canvas/60', className)} {...props} />
}

function TableHead({ className, ...props }: React.ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      className={cn('h-11 px-4 text-left align-middle font-mono text-[11px] font-medium uppercase tracking-widest text-ink/70', className)}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: React.TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-4 py-3 align-middle', className)} {...props} />
}

// Keeps the table's visible height fixed at the pagination limit (CLAUDE.md
// §14: limit is a fixed 5) so switching pages between e.g. 2 and 5 rows
// doesn't reflow the surrounding layout.
function TableFillerRows({ count, colSpan }: { count: number; colSpan: number }) {
  if (count <= 0) return null
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <tr key={`filler-${i}`} aria-hidden="true">
          <td colSpan={colSpan} className="h-12.25 px-4 py-3" />
        </tr>
      ))}
    </>
  )
}

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, TableFillerRows }
