import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { getMandates } from '@/lib/wallet/autodebit'
import { AutodebitClient } from './AutodebitClient'

export const dynamic = 'force-dynamic'

export default async function AutoDebit() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  const mandates = await getMandates(viewer.id)
  return <AutodebitClient initialMandates={mandates} />
}
