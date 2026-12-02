'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useRouter } from 'next/navigation'
import { X } from 'lucide-react'
import { Receipt } from '@/components/app/Receipt'

/**
 * Full-page receipt after a completed transaction. Rendered via a portal to <body> so no ancestor
 * stacking/overflow can clip it. Done/X clear the caller's state (onDone) and return to the homepage.
 */
export function ReceiptScreen({
  amountSen,
  to,
  reference,
  note,
  headline,
  onDone,
}: {
  amountSen: string
  to: string
  reference?: string
  note?: string
  headline?: string
  onDone?: () => void
}) {
  const router = useRouter()
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  function done() {
    onDone?.() // clear the caller's overlay state (so it disappears even when already on /app)
    router.push('/app')
    router.refresh()
  }

  if (!mounted) return null

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-white flex flex-col">
      <header className="flex items-center justify-between px-5 h-14 shrink-0 border-b border-gray-100">
        <span className="font-semibold text-gray-900">Receipt</span>
        <button onClick={done} aria-label="Close" className="grid place-items-center w-9 h-9 rounded-lg text-gray-500 hover:bg-gray-100">
          <X className="w-5 h-5" />
        </button>
      </header>

      <div className="flex-1 overflow-y-auto px-6 py-8 flex items-start justify-center">
        <div className="w-full max-w-sm">
          <Receipt amountSen={amountSen} to={to} reference={reference} note={note} headline={headline} />
        </div>
      </div>

      <footer className="shrink-0 px-6 pb-8 pt-2">
        <button onClick={done} className="btn btn-primary btn-lg w-full max-w-sm mx-auto block">Done</button>
      </footer>
    </div>,
    document.body,
  )
}
