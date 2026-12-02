'use client'

import { useEffect, useState } from 'react'
import { Users } from 'lucide-react'

interface Recipient {
  id: string
  nickname: string
  proxyValue: string // phone (E.164)
}

/**
 * Saved recipients (DuitNow MOBILE favourites) shown as tappable chips. Selecting one fills the
 * phone field in the transfer/request form. Reuses /api/duitnow/favourites (no new endpoint).
 */
export function RecipientPicker({ onSelect, selectedPhone }: { onSelect: (phone: string) => void; selectedPhone?: string }) {
  const [recipients, setRecipients] = useState<Recipient[] | null>(null)

  useEffect(() => {
    let active = true
    fetch('/api/duitnow/favourites', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { favourites: [] }))
      .then((data) => {
        if (!active) return
        const list = (data.favourites ?? []).filter((f: { proxyType: string }) => f.proxyType === 'MOBILE')
        setRecipients(list)
      })
      .catch(() => active && setRecipients([]))
    return () => {
      active = false
    }
  }, [])

  if (!recipients || recipients.length === 0) return null

  return (
    <div>
      <div className="flex items-center gap-1.5 mb-2 text-xs text-gray-500">
        <Users className="w-3.5 h-3.5" /> Recipients
      </div>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
        {recipients.map((r) => {
          const active = selectedPhone && selectedPhone === r.proxyValue
          return (
            <button
              key={r.id}
              type="button"
              onClick={() => onSelect(r.proxyValue)}
              className={`shrink-0 flex flex-col items-center gap-1 w-16 ${active ? 'opacity-100' : 'opacity-90'}`}
            >
              <span className={`grid place-items-center w-11 h-11 rounded-full text-sm font-semibold ${active ? 'bg-primary-500 text-white' : 'bg-primary-50 text-primary-700'}`}>
                {initials(r.nickname)}
              </span>
              <span className="text-[11px] text-gray-600 truncate max-w-full">{r.nickname.split(' ')[0]}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

function initials(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?'
}
