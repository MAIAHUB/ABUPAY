import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { SecurityClient } from './SecurityClient'

export const dynamic = 'force-dynamic'

export default async function Security() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  // pinlessThreshold is sen; the form edits it as an RM string (empty when unset/zero).
  const threshold = viewer.pinlessThreshold && viewer.pinlessThreshold !== '0'
    ? (Number(viewer.pinlessThreshold) / 100).toString()
    : ''

  return <SecurityClient initialPinlessEnabled={viewer.pinlessEnabled} initialThreshold={threshold} />
}
