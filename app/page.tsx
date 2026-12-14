'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import { Wallet, Send, ShieldCheck, ArrowRight } from 'lucide-react'
import { Logo } from '@/components/app/Logo'

/**
 * MegaPay splash — a 3-slide swipeable intro carousel. Swipe (or tap "Next") through
 * Salary wallet → Send home → Licensed & secure, then land on the login / sign-up CTAs.
 * The illustration occupies ~65% of the screen on each slide.
 */
const SLIDES = [
  {
    illustration: '/illustrations/splash.svg',
    Icon: Wallet,
    title: 'Salary wallet',
    body: 'Get paid straight into your wallet, then reload, transfer and pay with DuitNow.',
  },
  {
    illustration: '/illustrations/welcome.svg',
    Icon: Send,
    title: 'Send home',
    body: 'Remit to family and friends abroad with clear FX and fees — money home in minutes.',
  },
  {
    illustration: '/illustrations/onboarding.svg',
    Icon: ShieldCheck,
    title: 'Licensed & secure',
    body: 'Operated under a BNM e-money licence with bank-grade security you can trust.',
  },
]

export default function Landing() {
  const [index, setIndex] = useState(0)
  const touchStartX = useRef<number | null>(null)
  const isLast = index === SLIDES.length - 1

  function goTo(i: number) {
    setIndex(Math.max(0, Math.min(SLIDES.length - 1, i)))
  }

  function onTouchStart(e: React.TouchEvent) {
    touchStartX.current = e.touches[0].clientX
  }
  function onTouchEnd(e: React.TouchEvent) {
    if (touchStartX.current === null) return
    const dx = e.changedTouches[0].clientX - touchStartX.current
    if (Math.abs(dx) > 40) goTo(index + (dx < 0 ? 1 : -1))
    touchStartX.current = null
  }

  return (
    <main className="h-[100dvh] flex flex-col bg-brand-bg overflow-hidden select-none">
      {/* Top bar: logo + Skip */}
      <header className="flex items-center justify-between px-5 pt-5 shrink-0">
        <Logo className="h-9 w-auto" />
        <Link href="/login" className="text-sm font-medium text-gray-400 hover:text-gray-600">
          Skip
        </Link>
      </header>

      {/* Slider viewport */}
      <div className="flex-1 min-h-0 overflow-hidden" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
        <div
          className="flex h-full transition-transform duration-300 ease-out"
          style={{ transform: `translateX(-${index * 100}%)` }}
        >
          {SLIDES.map((slide, i) => (
            <div key={slide.title} className="w-full shrink-0 h-full flex flex-col">
              {/* Illustration — 65% of the screen height */}
              <div className="h-[65vh] flex items-center justify-center px-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={slide.illustration}
                  alt=""
                  // First slide is above the fold → eager; the rest are off-screen → defer.
                  loading={i === 0 ? 'eager' : 'lazy'}
                  decoding="async"
                  className="max-h-full max-w-full w-auto object-contain"
                />
              </div>
              {/* Caption */}
              <div className="flex-1 min-h-0 px-8 text-center flex flex-col items-center justify-start">
                <slide.Icon className="w-7 h-7 text-primary-500" />
                <h1 className="mt-3 text-2xl font-bold text-gray-900">{slide.title}</h1>
                <p className="mt-2 text-gray-500 text-balance max-w-sm">{slide.body}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Controls */}
      <footer className="shrink-0 px-6 pb-8 pt-2">
        {/* Dots */}
        <div className="flex justify-center gap-2 mb-6">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Go to slide ${i + 1}`}
              className={`h-2 rounded-full transition-all ${
                i === index ? 'w-6 bg-primary-500' : 'w-2 bg-primary-200'
              }`}
            />
          ))}
        </div>

        {isLast ? (
          <div className="max-w-md mx-auto space-y-3 animate-slide-up">
            <Link href="/onboarding" className="btn btn-primary btn-lg w-full">
              Get started
            </Link>
            <Link href="/login" className="btn btn-outline btn-lg w-full">
              Log in
            </Link>
          </div>
        ) : (
          <div className="max-w-md mx-auto">
            <button onClick={() => goTo(index + 1)} className="btn btn-primary btn-lg w-full">
              Next <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </footer>
    </main>
  )
}
