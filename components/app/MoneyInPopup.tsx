'use client'

import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowDownLeft } from 'lucide-react'
import { Logo } from './Logo'

/**
 * Celebratory "money in" popup shown when an incoming credit (salary, transfer, reload) arrives.
 * Fed from the notification poll. Body is like "RM 1,500.00 from MAIA Sdn Bhd" — we split the
 * leading amount out so it reads big, with the source as a lean detail line.
 */
export function MoneyInPopup({ title, body, onClose }: { title: string; body: string; onClose: () => void }) {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true)
  }, [])

  // Auto-dismiss after a few seconds (still tappable).
  useEffect(() => {
    const t = setTimeout(onClose, 7000)
    return () => clearTimeout(t)
  }, [onClose])

  const m = body.match(/^(RM\s[\d,]+\.\d{2})\s*(.*)$/)
  const amount = m?.[1] ?? body
  const detail = m?.[2] ?? ''

  if (!mounted) return null

  return createPortal(
    <div className="fixed inset-0 z-[110] grid place-items-center bg-gray-900/50 backdrop-blur-sm animate-fade-in p-6" onClick={onClose}>
      <div className="w-full max-w-xs bg-white rounded-3xl shadow-2xl p-6 text-center animate-scale-in" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-center mb-3"><Logo className="h-7 w-auto" /></div>
        <div className="relative grid place-items-center mx-auto w-16 h-16 mb-3">
          <span className="absolute inset-0 rounded-full bg-green-200 animate-ping" />
          <span className="relative grid place-items-center w-16 h-16 rounded-full bg-green-500 text-white"><ArrowDownLeft className="w-7 h-7" /></span>
        </div>
        <p className="text-sm text-gray-500">{title}</p>
        <p className="text-3xl font-bold text-gray-900 tabular-nums mt-1">{amount}</p>
        {detail && <p className="text-sm text-gray-500 mt-1">{detail}</p>}
        <button className="btn btn-primary btn-lg w-full mt-5" onClick={onClose}>Nice!</button>
      </div>
    </div>,
    document.body,
  )
}
