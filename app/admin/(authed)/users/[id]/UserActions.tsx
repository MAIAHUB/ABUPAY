'use client'

import { useTransition } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { freezeUser, unfreezeUser, suspendUser, revokeDevice } from '@/lib/admin/users'

function useAction() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const run = (action: () => Promise<{ ok: boolean; error?: string }>, okMsg: string) =>
    startTransition(async () => {
      const res = await action()
      if (!res.ok) {
        toast.error(res.error || 'Failed')
        return
      }
      toast.success(okMsg)
      router.refresh()
    })
  return { pending, run }
}

export function UserActions({ userId, status }: { userId: string; status: string }) {
  const { pending, run } = useAction()
  return (
    <div className="flex flex-wrap gap-2">
      {status === 'ACTIVE' ? (
        <button className="btn btn-sm btn-outline" disabled={pending} onClick={() => run(() => freezeUser(userId), 'User frozen')}>Freeze</button>
      ) : (
        <button className="btn btn-sm btn-outline" disabled={pending} onClick={() => run(() => unfreezeUser(userId), 'User unfrozen')}>Unfreeze</button>
      )}
      {status !== 'SUSPENDED' && (
        <button className="btn btn-sm btn-danger" disabled={pending} onClick={() => run(() => suspendUser(userId), 'User suspended')}>Suspend</button>
      )}
    </div>
  )
}

export function DeviceActions({ deviceId, userId }: { deviceId: string; userId: string }) {
  const { pending, run } = useAction()
  return (
    <button className="btn btn-sm btn-outline" disabled={pending} onClick={() => run(() => revokeDevice(deviceId, userId), 'Device revoked')}>Revoke</button>
  )
}
