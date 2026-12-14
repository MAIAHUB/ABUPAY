export function Logo({ variant = 'color', className = 'h-7 w-auto' }: { variant?: 'color' | 'white'; className?: string }) {
  const color = variant === 'white' ? 'text-white' : 'text-primary-700'
  return <span className={`inline-flex items-center whitespace-nowrap font-bold tracking-tight ${color} ${className}`}>MegaPay</span>
}
