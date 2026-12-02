import { ArrowDownLeft, ArrowUpRight } from 'lucide-react'
import { formatMYR } from '@/lib/money'
import type { ActivityItem } from '@/lib/wallet/operations'

export function ActivityList({ items }: { items: ActivityItem[] }) {
  if (!items.length) {
    return <p className="text-sm text-gray-400 text-center py-6">No activity yet.</p>
  }
  return (
    <ul className="divide-y divide-gray-100">
      {items.map((it) => {
        const isIn = it.direction === 'CREDIT'
        return (
          <li key={it.id} className="flex items-center gap-3 py-3">
            <span className={`grid place-items-center w-9 h-9 rounded-full ${isIn ? 'bg-green-50 text-green-600' : 'bg-gray-100 text-gray-600'}`}>
              {isIn ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
            </span>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-gray-900 truncate">{it.description ?? it.type}</div>
              <div className="text-xs text-gray-400">
                {new Date(it.createdAt).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
              </div>
            </div>
            <div className={`text-sm font-semibold tabular-nums ${isIn ? 'text-green-600' : 'text-gray-900'}`}>
              {isIn ? '+' : '−'}
              {formatMYR(BigInt(it.amount))}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
