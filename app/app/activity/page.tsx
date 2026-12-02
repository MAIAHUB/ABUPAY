import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { getActivities } from '@/lib/wallet/operations'
import { ActivityList } from '@/components/app/ActivityList'
import { BackHeader } from '@/components/app/BackHeader'

export const dynamic = 'force-dynamic'

export default async function ActivityPage() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')
  const items = await getActivities(viewer.id, 50)

  return (
    <div className="max-w-md mx-auto px-5 py-6">
      <BackHeader href="/app" />
      <div className="card">
        <ActivityList items={items} />
      </div>
    </div>
  )
}
