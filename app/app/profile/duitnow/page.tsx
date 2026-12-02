import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { getDuitNowIds } from '@/lib/duitnow'
import { DuitNowClient } from './DuitNowClient'

export const dynamic = 'force-dynamic'

export default async function MyDuitNow() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  const ids = await getDuitNowIds(viewer.id)
  return <DuitNowClient initialIds={ids} />
}
