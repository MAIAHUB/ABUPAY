import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { getRequests } from '@/lib/wallet/requests'
import { RequestsClient } from './RequestsClient'

export const dynamic = 'force-dynamic'

export default async function Requests() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  const { incoming, outgoing } = await getRequests(viewer.id)
  return <RequestsClient initialIncoming={incoming} initialOutgoing={outgoing} />
}
