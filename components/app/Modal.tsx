'use client'

import { X } from 'lucide-react'

export function Modal({ title, open, onClose, children }: { title: string; open: boolean; onClose: () => void; children: React.ReactNode }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      <button aria-label="Close" onClick={onClose} className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm animate-fade-in" />
      <div
        className="relative w-full sm:max-w-sm bg-white rounded-t-3xl sm:rounded-3xl shadow-2xl animate-slide-up px-6 pt-3 pb-6 max-h-[88vh] overflow-y-auto"
        // Keep the primary button clear of the iOS home-indicator / gesture zone.
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 2rem)' }}
      >
        {/* Grab handle (mobile bottom-sheet affordance) */}
        <div className="sm:hidden mx-auto mb-3 h-1.5 w-10 rounded-full bg-gray-300" />
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-gray-100" aria-label="Close">
            <X className="w-5 h-5 text-gray-500" />
          </button>
        </div>
        {children}
      </div>
    </div>
  )
}
