'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bell, ArrowDownLeft, ArrowUpRight, ShieldCheck, ChevronLeft } from 'lucide-react'
import { Logo } from '@/components/app/Logo'
import type { NotificationDTO } from '@/lib/notify'

type Item = NotificationDTO

export function NotificationsClient({ initialItems }: { initialItems: Item[] }) {
  const router = useRouter()
  const [items] = useState<Item[]>(initialItems)

  useEffect(() => {
    // Mark all read once viewed.
    fetch('/api/notifications/read', { method: 'POST' }).catch(() => {})
  }, [])

  // Go back to wherever the user came from (not always home). Fall back to /app if no history.
  function goBack() {
    if (window.history.length > 1) router.back()
    else router.push('/app')
  }

  return (
    <div className="max-w-md mx-auto px-5 py-6">
      <div className="relative flex items-center justify-center h-9 mb-5">
        <button onClick={goBack} aria-label="Back" className="absolute left-0 grid place-items-center w-9 h-9 -ml-1 rounded-lg text-gray-500 hover:bg-gray-100">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <Logo className="h-6 w-auto" />
      </div>

      {items.length === 0 ? (
        <div className="card text-center text-gray-400 py-10">
          <Bell className="w-8 h-8 mx-auto mb-2" />
          No notifications yet.
        </div>
      ) : (
        <ul className="space-y-2">
          {items.map((n) => (
            <li key={n.id} className={`card flex items-start gap-3 ${n.read ? '' : 'ring-1 ring-primary-200'}`}>
              <span className={`grid place-items-center w-9 h-9 rounded-full ${icon(n).bg}`}>{icon(n).el}</span>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-900">{n.title}</div>
                <div className="text-sm text-gray-500">{n.body}</div>
                <div className="text-xs text-gray-400 mt-0.5">
                  {new Date(n.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function icon(n: Item): { el: React.ReactNode; bg: string } {
  if (n.type === 'TXN_IN' || n.moneyIn) return { el: <ArrowDownLeft className="w-4 h-4 text-green-600" />, bg: 'bg-green-50' }
  if (n.type === 'TXN_OUT') return { el: <ArrowUpRight className="w-4 h-4 text-gray-600" />, bg: 'bg-gray-100' }
  if (n.type === 'KYC' || n.type === 'SECURITY') return { el: <ShieldCheck className="w-4 h-4 text-primary-600" />, bg: 'bg-primary-50' }
  return { el: <Bell className="w-4 h-4 text-primary-600" />, bg: 'bg-primary-50' }
}
