import { useState } from 'react'
import { cn } from '@/lib/utils'

// RatingStars (CLAUDE.md §7.6 / §13.5): Seal Brass fill, Ink outline,
// half-star precision via a clipped <svg>, sits flat (no shadow).
// `editable` toggles catalog display vs. interactive detail-page mode.

const STAR_PATH =
  'M12 2l2.92 6.26 6.58.7-4.9 4.53 1.32 6.51L12 16.77 6.08 20l1.32-6.51-4.9-4.53 6.58-.7L12 2z'

function Star({ fill, size }: { fill: 0 | 0.5 | 1; size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
      {fill > 0 && (
        <path
          d={STAR_PATH}
          className="fill-secondary"
          clipPath={fill === 0.5 ? 'inset(0 50% 0 0)' : undefined}
        />
      )}
      <path d={STAR_PATH} fill="none" strokeWidth={1.8} className="stroke-ink" />
    </svg>
  )
}

export interface RatingStarsProps {
  value: number
  editable?: boolean
  onChange?: (value: number) => void
  size?: number
  className?: string
}

function RatingStars({ value, editable = false, onChange, size = 20, className }: RatingStarsProps) {
  const [hoverValue, setHoverValue] = useState<number | null>(null)
  const shown = hoverValue ?? value

  function valueFromPointer(e: { currentTarget: HTMLButtonElement; clientX: number }, index: number): number {
    const rect = e.currentTarget.getBoundingClientRect()
    const half = e.clientX - rect.left < rect.width / 2
    return index + (half ? 0.5 : 1)
  }

  return (
    <div
      role={editable ? 'radiogroup' : 'img'}
      aria-label={`Rating ${value.toFixed(1)} dari 5`}
      className={cn('inline-flex items-center gap-0.5', className)}
      onPointerLeave={() => setHoverValue(null)}
    >
      {Array.from({ length: 5 }, (_, i) => {
        const fill: 0 | 0.5 | 1 = shown >= i + 1 ? 1 : shown >= i + 0.5 ? 0.5 : 0
        if (!editable) return <Star key={i} fill={fill} size={size} />
        return (
          <button
            key={i}
            type="button"
            aria-label={`Beri rating ${i + 1} bintang`}
            className="cursor-pointer rounded-[4px] transition-transform hover:scale-110 motion-reduce:transform-none"
            onPointerMove={(e) => setHoverValue(valueFromPointer(e, i))}
            onClick={(e) => onChange?.(valueFromPointer(e, i))}
          >
            <Star fill={fill} size={size} />
          </button>
        )
      })}
    </div>
  )
}

export { RatingStars }
