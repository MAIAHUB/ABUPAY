/**
 * AbuPay wordmark. Use `variant="white"` on dark surfaces (balance card, card face),
 * `variant="color"` (default) on light surfaces. Size via className height, e.g. `h-7 w-auto`.
 */
export function Logo({ variant = 'color', className = 'h-7 w-auto' }: { variant?: 'color' | 'white'; className?: string }) {
  const src = variant === 'white' ? '/abupay-white.png' : '/abupay-logo.png'
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt="AbuPay" className={className} />
}
