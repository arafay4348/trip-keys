type Size = 'sm' | 'md'

const sizeClass: Record<Size, string> = {
  sm: 'text-base leading-none',
  md: 'text-xl leading-none',
}

/** Read-only stars (rating 1–5). */
export function StarRow({
  rating,
  max = 5,
  size = 'md',
  className = '',
}: {
  rating: number
  max?: number
  size?: Size
  className?: string
}) {
  const r = Math.max(0, Math.min(max, Math.round(rating)))
  const cls = sizeClass[size]

  return (
    <span
      className={`inline-flex gap-0.5 ${cls} ${className}`}
      role="img"
      aria-label={`${r} out of ${max} stars`}
    >
      {Array.from({ length: max }, (_, i) => (
        <span key={i} className={i < r ? 'text-amber-400' : 'text-neutral-300 dark:text-neutral-600'}>
          ★
        </span>
      ))}
    </span>
  )
}

/** Clickable 1–5 star input. */
export function StarPicker({
  value,
  onChange,
  size = 'md',
  disabled,
}: {
  value: number
  onChange: (n: number) => void
  size?: Size
  disabled?: boolean
}) {
  const cls = sizeClass[size]

  return (
    <div className={`flex gap-0.5 ${cls}`} role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          disabled={disabled}
          onClick={() => onChange(n)}
          className={[
            'rounded px-0.5 transition-transform motion-safe:hover:scale-110 motion-safe:active:scale-95 disabled:opacity-50',
            n <= value ? 'text-amber-400' : 'text-neutral-300 dark:text-neutral-600',
          ].join(' ')}
          aria-checked={n <= value}
          role="radio"
          aria-label={`${n} stars`}
        >
          ★
        </button>
      ))}
    </div>
  )
}
