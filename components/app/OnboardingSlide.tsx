'use client'

import { ChevronLeft } from 'lucide-react'
import { Logo } from '@/components/app/Logo'

/**
 * Splash-style shell for the signup wizard — mirrors the splash chrome (app/page.tsx):
 * logo top bar, large illustration/caption area, step dots, bottom CTA. Button-driven
 * (the CTA advances; the back arrow goes back) rather than free-swipe, since steps are gated.
 */
export function OnboardingSlide({
  onBack,
  illustration,
  icon,
  title,
  subtitle,
  stepIndex,
  stepCount,
  children,
  cta,
  footer,
}: {
  onBack?: () => void
  illustration?: string
  icon?: React.ReactNode
  title: string
  subtitle?: string
  stepIndex: number
  stepCount: number
  children?: React.ReactNode
  cta?: { label: React.ReactNode; onClick: () => void; disabled?: boolean }
  footer?: React.ReactNode
}) {
  return (
    <main className="h-[100dvh] flex flex-col bg-brand-bg overflow-hidden">
      {/* Top bar: back arrow (optional) + centered logo */}
      <header className="relative flex items-center justify-center px-5 pt-5 shrink-0 h-12">
        {onBack && (
          <button
            onClick={onBack}
            aria-label="Back"
            className="absolute left-4 top-4 grid place-items-center w-9 h-9 rounded-lg text-gray-500 hover:bg-gray-100"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        )}
        <Logo className="h-9 w-auto" />
      </header>

      {/* Body */}
      <div className="flex-1 min-h-0 overflow-y-auto flex flex-col px-8">
        {illustration && (
          <div className="h-[40vh] flex items-center justify-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={illustration} alt="" decoding="async" className="max-h-full max-w-full w-auto object-contain" />
          </div>
        )}

        <div className="text-center flex flex-col items-center mt-2">
          {icon && <div className="text-primary-500">{icon}</div>}
          <h1 className="mt-3 text-2xl font-bold text-gray-900">{title}</h1>
          {subtitle && <p className="mt-2 text-gray-500 text-balance max-w-sm">{subtitle}</p>}
        </div>

        {children && <div className="mt-6 w-full max-w-sm mx-auto animate-slide-up">{children}</div>}
      </div>

      {/* Controls */}
      <footer className="shrink-0 px-6 pb-8 pt-2">
        {/* Step dots */}
        <div className="flex justify-center gap-2 mb-6">
          {Array.from({ length: stepCount }).map((_, i) => (
            <span
              key={i}
              className={`h-2 rounded-full transition-all ${i === stepIndex ? 'w-6 bg-primary-500' : 'w-2 bg-primary-200'}`}
            />
          ))}
        </div>

        {cta && (
          <div className="max-w-md mx-auto">
            <button onClick={cta.onClick} disabled={cta.disabled} className="btn btn-primary btn-lg w-full">
              {cta.label}
            </button>
          </div>
        )}
        {footer && <div className="max-w-md mx-auto mt-3 text-center">{footer}</div>}
      </footer>
    </main>
  )
}
