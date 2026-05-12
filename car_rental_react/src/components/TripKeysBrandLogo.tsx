import { TripKeysLogoVector } from './TripKeysLogoVector'

type Variant = 'hero' | 'header'

type Props = {
  variant?: Variant
  className?: string
  /** When true, mark is decorative (visible heading carries the name). */
  decorative?: boolean
}

/** Trip Keys brand mark — vector only (no PNG white fringe). */
export function TripKeysBrandLogo({ variant = 'header', className = '', decorative = false }: Props) {
  const sizing =
    variant === 'hero'
      ? 'mx-auto h-auto w-full max-w-md sm:max-w-lg'
      : 'h-9 w-auto max-w-[220px] min-w-0'

  return (
    <TripKeysLogoVector
      decorative={decorative}
      className={`text-teal-600 dark:text-teal-400 ${sizing} ${className}`.trim()}
    />
  )
}
