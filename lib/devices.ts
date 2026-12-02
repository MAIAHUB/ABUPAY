import { prisma } from './db'

export interface DeviceDTO {
  id: string
  label: string
  platform: string | null
  status: string
  lastSeenAt: string
  current: boolean
}

/** Trusted devices for a user, newest first. `current` is flagged against the active session device. */
export async function getDevices(userId: string, currentDeviceId: string): Promise<DeviceDTO[]> {
  const devices = await prisma.device.findMany({ where: { userId }, orderBy: { lastSeenAt: 'desc' } })
  return devices.map((d) => ({
    id: d.id,
    label: d.label ?? 'Unknown device',
    platform: d.platform,
    status: d.status,
    lastSeenAt: d.lastSeenAt.toISOString(),
    current: d.id === currentDeviceId,
  }))
}
