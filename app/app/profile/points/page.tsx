import { redirect } from 'next/navigation'
import { Gift } from 'lucide-react'
import { getViewer } from '@/lib/auth/viewer'
import { getPoints } from '@/lib/points'
import { BackHeader } from '@/components/app/BackHeader'

export const dynamic = 'force-dynamic'

export default async function Points() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  const data = await getPoints(viewer.id)

  return (
    <div className="max-w-md mx-auto px-5 py-6">
      <BackHeader title="Points & Rebates" />

      <section className="rounded-2xl p-6 text-white shadow-sm bg-gradient-to-br from-primary-700 to-primary-500 text-center">
        <Gift className="w-8 h-8 mx-auto text-white/80" />
        <div className="mt-2 text-xs uppercase tracking-wider text-white/70">MegaPay points</div>
        <div className="text-4xl font-semibold tabular-nums">{data.balance}</div>
        <div className="text-xs text-white/60 mt-1">Earn 1 point per RM1 reloaded</div>
      </section>

      <div className="card mt-4">
        <h2 className="font-semibold text-gray-900 mb-1">History</h2>
        {data.history.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">No points yet — reload your wallet to start earning.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {data.history.map((h) => (
              <li key={h.id} className="flex items-center justify-between py-3">
                <div>
                  <div className="text-sm font-medium text-gray-900">{h.reason}</div>
                  <div className="text-xs text-gray-400">{new Date(h.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</div>
                </div>
                <div className={`font-semibold tabular-nums ${h.points >= 0 ? 'text-green-600' : 'text-gray-900'}`}>{h.points >= 0 ? '+' : ''}{h.points}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
