'use client'

import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { playKaching } from '@/lib/client/sound'
import { MoneyInPopup } from './MoneyInPopup'

interface NotificationCtx {
  unread: number
  /** Re-fetch notifications; plays the kaching chime if a new money-in arrived. */
  refresh: () => Promise<void>
}

const Ctx = createContext<NotificationCtx>({ unread: 0, refresh: async () => {} })
export const useNotifications = () => useContext(Ctx)

// Poll cadence while the tab is visible (paused when hidden). Drives both the money-in chime and
// the idle balance refresh, so it doubles as how fast a received transfer/salary reflects — 15s
// keeps that prompt without background chatter.
const POLL_MS = 15_000

export function NotificationProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const [unread, setUnread] = useState(0)
  const [incoming, setIncoming] = useState<{ title: string; body: string } | null>(null)
  const lastMoneyInId = useRef<string | null>(null)
  const primed = useRef(false)

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications', { cache: 'no-store' })
      if (!res.ok) return
      const data = await res.json()
      setUnread(data.unread ?? 0)

      const newestMoneyIn = (data.notifications as Array<{ id: string; moneyIn: boolean; title: string; body: string }>).find((n) => n.moneyIn)
      if (newestMoneyIn) {
        // On first load, just record the baseline — don't chime/popup for history.
        if (primed.current && newestMoneyIn.id !== lastMoneyInId.current) {
          playKaching()
          // Re-render the server tree so the balance card picks up the new balanceCached.
          router.refresh()
          // Celebratory "money in" popup with the amount + source.
          setIncoming({ title: newestMoneyIn.title, body: newestMoneyIn.body })
        }
        lastMoneyInId.current = newestMoneyIn.id
      }
      primed.current = true
    } catch {
      /* ignore */
    }
  }, [router])

  useEffect(() => {
    // refresh() only calls setState after an awaited fetch (async), not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh()
    let t: ReturnType<typeof setInterval> | null = null
    const start = () => {
      if (t === null) t = setInterval(refresh, POLL_MS)
    }
    const stop = () => {
      if (t !== null) {
        clearInterval(t)
        t = null
      }
    }
    // Only poll while the tab is visible; refresh immediately when it comes back into view.
    const onVisibility = () => {
      if (document.hidden) stop()
      else {
        refresh()
        start()
      }
    }
    if (!document.hidden) start()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stop()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [refresh])

  return (
    <Ctx.Provider value={{ unread, refresh }}>
      {children}
      {incoming && <MoneyInPopup title={incoming.title} body={incoming.body} onClose={() => setIncoming(null)} />}
    </Ctx.Provider>
  )
}
