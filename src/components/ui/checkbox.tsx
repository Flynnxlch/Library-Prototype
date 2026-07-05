import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

// Neo-brutalist checkbox (CLAUDE.md §7): 2px Ink border, Primary fill when
// checked. Native-input-free (a role="checkbox" button) so no extra Radix
// dependency is pulled in.
export interface CheckboxProps {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  disabled?: boolean
  className?: string
  'aria-label'?: string
}

function Checkbox({ checked, onCheckedChange, disabled, className, ...props }: CheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'flex size-5 shrink-0 items-center justify-center rounded-[5px] border-2 border-ink transition-colors',
        checked ? 'bg-primary text-paper' : 'bg-canvas text-transparent',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <Check className="size-3.5" strokeWidth={3} />
    </button>
  )
}

export { Checkbox }
