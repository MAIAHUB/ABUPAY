import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { getActivities } from '@/lib/wallet/operations'
import { formatMYR } from '@/lib/money'
import { PrintButton } from '@/components/app/PrintButton'
import { Logo } from '@/components/app/Logo'
import { BackHeader } from '@/components/app/BackHeader'

export const dynamic = 'force-dynamic'

export default async function StatementPage() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  const now = new Date()
  const monthLabel = now.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })
  const all = await getActivities(viewer.id, 200)
  const items = all.filter((a) => {
    const d = new Date(a.createdAt)
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear()
  })

  return (
    <div className="max-w-md mx-auto px-5 py-6">
      <div className="no-print"><BackHeader href="/app/card" /></div>

      <div className="card">
        {/* Statement header */}
        <div className="flex items-start justify-between border-b border-gray-100 pb-4">
          <div>
            <Logo className="h-6 w-auto" />
            <div className="text-xs text-gray-500 mt-1">Account Statement</div>
          </div>
          <div className="text-right text-xs text-gray-500">
            <div className="font-medium text-gray-900">{monthLabel}</div>
            <div>{viewer.name ?? viewer.phoneE164}</div>
            <div>{viewer.phoneE164}</div>
          </div>
        </div>

        {/* Transactions */}
        <table className="w-full text-sm mt-3">
          <thead>
            <tr className="text-left text-xs text-gray-400">
              <th className="py-2 font-medium">Date</th>
              <th className="py-2 font-medium">Description</th>
              <th className="py-2 font-medium text-right">Amount</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {items.length === 0 ? (
              <tr><td colSpan={3} className="py-6 text-center text-gray-400">No transactions this month.</td></tr>
            ) : (
              items.map((it) => {
                const isIn = it.direction === 'CREDIT'
                return (
                  <tr key={it.id}>
                    <td className="py-2 text-gray-500 whitespace-nowrap">{new Date(it.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</td>
                    <td className="py-2 text-gray-900">{it.description ?? it.type}</td>
                    <td className={`py-2 text-right tabular-nums ${isIn ? 'text-green-600' : 'text-gray-900'}`}>{isIn ? '+' : '−'}{formatMYR(BigInt(it.amount))}</td>
                  </tr>
                )
              })
            )}
          </tbody>
        </table>

        {/* Closing balance */}
        <div className="flex items-center justify-between border-t border-gray-200 mt-3 pt-3">
          <span className="font-semibold text-gray-900">Closing balance</span>
          <span className="font-semibold tabular-nums">{formatMYR(viewer.balance)}</span>
        </div>
      </div>

      <div className="mt-4 flex justify-center">
        <PrintButton />
      </div>
    </div>
  )
}
