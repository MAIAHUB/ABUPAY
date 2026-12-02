'use client'

import { useCallback, useState } from 'react'
import { Smartphone } from 'lucide-react'
import toast from 'react-hot-toast'
import { BackHeader } from '@/components/app/BackHeader'
import type { DeviceDTO } from '@/lib/devices'

export function DevicesClient({ initialDevices }: { initialDevices: DeviceDTO[] }) {
  const [devices, setDevices] = useState<DeviceDTO[]>(initialDevices)

  // Re-fetch after a mutation. Initial data is server-rendered, so there is no fetch-on-mount.
  const load = useCallback(async () => {
    const d = await fetch('/api/devices', { cache: 'no-store' }).then((r) => r.json())
    setDevices(d.devices ?? [])
  }, [])

  async function revoke(id: string) {
    const res = await fetch(`/api/devices/${id}/revoke`, { method: 'POST' })
    const data = await res.json()
    if (!res.ok) return toast.error(data.error || 'Failed')
    toast.success('Device revoked'); await load()
  }

  return (
    <div className="max-w-md mx-auto px-5 py-6">
      <BackHeader title="Devices" />
      <div className="card">
        <ul className="divide-y divide-gray-100">
          {devices.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-3">
              <span className="grid place-items-center w-9 h-9 rounded-full bg-primary-50 text-primary-600"><Smartphone className="w-4 h-4" /></span>
              <div className="flex-1 min-w-0">
                <div className="font-medium text-gray-900 truncate flex items-center gap-2">
                  {d.label}{d.current && <span className="badge badge-success">This device</span>}
                  {d.status === 'REVOKED' && <span className="badge badge-error">Revoked</span>}
                </div>
                <div className="text-xs text-gray-400">{d.platform ?? 'web'} · last seen {new Date(d.lastSeenAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</div>
              </div>
              {!d.current && d.status !== 'REVOKED' && (
                <button onClick={() => revoke(d.id)} className="btn btn-outline btn-sm text-red-600 border-red-200">Revoke</button>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
