import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { getBeneficiaries, getRemittances } from '@/lib/remit/operations'
import { RemittanceClient } from './RemittanceClient'

export const dynamic = 'force-dynamic'

export default async function RemittanceTab() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  const [beneficiaries, history] = await Promise.all([
    getBeneficiaries(viewer.id),
    getRemittances(viewer.id),
  ])

  return <RemittanceClient initialBeneficiaries={beneficiaries} initialHistory={history} />
}
