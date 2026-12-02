import { redirect } from 'next/navigation'
import { getViewer } from '@/lib/auth/viewer'
import { getDevices } from '@/lib/devices'
import { DevicesClient } from './DevicesClient'

export const dynamic = 'force-dynamic'

export default async function Devices() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')

  const devices = await getDevices(viewer.id, viewer.deviceId)
  return <DevicesClient initialDevices={devices} />
}
