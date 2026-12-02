import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { listNotifications } from '@/lib/notify'
import { NotificationsClient } from './NotificationsClient'

export const dynamic = 'force-dynamic'

export default async function NotificationsPage() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  const { notifications } = await listNotifications(viewer.id)
  return <NotificationsClient initialItems={notifications} />
}
