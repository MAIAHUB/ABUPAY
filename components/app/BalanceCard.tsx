'use client'

import { useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'
import { formatMYR } from '@/lib/money'

export function BalanceCard({
  name,
  balanceSen,
  tier,
  maxBalanceSen,
  duitNowId,
  phoneE164,
}: {
  name: string
  balanceSen: string
  tier: string
  maxBalanceSen: string | null
  duitNowId: string | null
  phoneE164: string
}) {
  const [hidden, setHidden] = useState(false)
  const balance = BigInt(balanceSen)
  const max = maxBalanceSen ? BigInt(maxBalanceSen) : null
  const pct = max && max > 0n ? Math.min(100, Number((balance * 100n) / max)) : 0

  const id = duitNowId ?? phoneE164
  const masked = id.length > 7 ? `${id.slice(0, 3)}••••${id.slice(-4)}` : id

  return (
    <section className="rounded-2xl border border-accent-500 p-6 text-white shadow-sm bg-gradient-to-br from-primary-700 to-primary-500">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-sm text-white">{name}</span>
        <span className="badge bg-white/15 text-white">{tier === 'STANDARD' ? 'Standard Wallet' : 'Basic Wallet'}</span>
      </div>

      <div className="mt-2 flex items-center gap-2 text-xs text-white/60">
        Available balance
        <button
          onClick={() => setHidden((h) => !h)}
          aria-label={hidden ? 'Show balance' : 'Hide balance'}
          className="text-white/70 hover:text-white"
        >
          {hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        </button>
      </div>
      <div className="text-3xl font-semibold tabular-nums">{hidden ? 'RM ••••••' : formatMYR(balance)}</div>

      {max && (
        <div className="mt-4">
          <div className="h-1.5 rounded-full bg-white/20 overflow-hidden">
            <div className="h-full bg-white/80 rounded-full transition-all" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-1 text-xs text-white/60">
            {hidden ? 'RM ••••' : formatMYR(balance)} of {formatMYR(max)} limit
          </div>
        </div>
      )}

      <div className="mt-3 text-xs text-white/60">DuitNow · {masked}</div>
    </section>
  )
}
