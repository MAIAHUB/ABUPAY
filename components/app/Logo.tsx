export function Logo({ variant = 'color', className = 'h-7 w-auto', markOnly = false }: {
  variant?: 'color' | 'white'
  className?: string
  markOnly?: boolean
}) {
  const color = variant === 'white' ? 'text-white' : 'text-primary-700'
  return (
    <span role="img" aria-label="MegaPay" className={`inline-flex items-center gap-1 whitespace-nowrap font-bold tracking-tight ${color} ${className}`}>
      {/* The symbol occupies the first 192 pixels of the official 706 × 180 lockup. */}
      <span className="relative block h-full aspect-[192/180] shrink-0 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/megapay-brand.webp" alt="" className="absolute left-0 top-0 h-full w-auto max-w-none" />
      </span>
      {!markOnly && <span>egaPay</span>}
    </span>
  )
}
