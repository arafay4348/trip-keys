type Props = {
  className?: string
  decorative?: boolean
}

/**
 * Trip Keys — minimal route mark + wordmark (single color via currentColor).
 */
export function TripKeysLogoVector({ className = '', decorative = false }: Props) {
  return (
    <svg
      className={className}
      viewBox="0 0 168 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : 'Trip Keys'}
    >
      <g fill="currentColor">
        {/* Route: soft arc between two points */}
        <circle cx="15" cy="24" r="4" />
        <circle cx="33" cy="12" r="4" />
        <path
          d="M15 24C19 14 27 10 33 12"
          stroke="currentColor"
          strokeWidth="2.25"
          strokeLinecap="round"
          fill="none"
          opacity="0.45"
        />
      </g>
      <text
        x="46"
        y="25"
        fill="currentColor"
        style={{
          fontFamily: '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
          fontSize: '20px',
          fontWeight: 600,
          letterSpacing: '-0.03em',
        }}
      >
        TripKeys
      </text>
    </svg>
  )
}
