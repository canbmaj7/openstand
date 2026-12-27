/** The music stand, with a line of the accent colour on it. `filled` colours the whole desk. */
export function Logo({ size = 24, filled = false }: { size?: number; filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 6h16l-1.6 9H9.6z" fill={filled ? 'var(--accent)' : 'none'} />
        <path d="M7 15h18" />
        <path d="M16 15v10M16 25l-5 2.5M16 25l5 2.5" />
      </g>
      {!filled && <path d="M10.5 9.2h11" stroke="var(--accent)" strokeWidth="2.6" strokeLinecap="round" />}
    </svg>
  )
}
