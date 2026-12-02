'use client'

import { cn } from '@/lib/cn'

export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

const TONE: Record<StatusTone, string> = {
  neutral: 'bg-gray-100 text-gray-700',
  info: 'bg-primary-50 text-primary-700',
  success: 'bg-green-100 text-green-700',
  warning: 'bg-amber-100 text-amber-800',
  danger: 'bg-red-100 text-red-700',
}

export function StatusBadge({ label, tone = 'neutral', className }: { label: string; tone?: StatusTone; className?: string }) {
  return (
    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold', TONE[tone], className)}>
      {label}
    </span>
  )
}
