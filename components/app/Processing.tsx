'use client'

import { Logo } from '@/components/app/Logo'

/** On-brand "processing" animation: a spinning ring around a pulsing MegaPay logo. */
export function Processing({ label = 'Processing…', className = '' }: { label?: string; className?: string }) {
  return (
    <div className={`flex flex-col items-center gap-3 py-2 ${className}`}>
      <div className="relative grid place-items-center w-16 h-16">
        <span className="absolute inset-0 rounded-full border-2 border-primary-100 border-t-primary-500 animate-spin" />
        <Logo markOnly className="h-6 w-auto motion-safe:animate-pulse" />
      </div>
      <p className="text-sm text-gray-500">{label}</p>
    </div>
  )
}
