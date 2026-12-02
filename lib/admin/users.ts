'use server'

import { revalidatePath } from 'next/cache'
import { prisma } from '@/lib/db'
import { requireRole, AdminAuthError } from '@/lib/admin/auth'

type Result = { ok: true } | { ok: false; error: string }

async function guard(fn: () => Promise<void>, paths: string[]): Promise<Result> {
  try {
    await fn()
    paths.forEach((p) => revalidatePath(p))
    return { ok: true }
  } catch (e) {
    if (e instanceof AdminAuthError) return { ok: false, error: e.message }
    return { ok: false, error: (e as Error).message || 'Action failed' }
  }
}

async function setUserStatus(userId: string, status: 'ACTIVE' | 'LOCKED' | 'SUSPENDED', action: string, adminId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { status: true } })
  if (!user) throw new Error('User not found')
  await prisma.user.update({ where: { id: userId }, data: { status, pinFailedAttempts: status === 'ACTIVE' ? 0 : undefined, pinLockedUntil: status === 'ACTIVE' ? null : undefined } })
  await prisma.auditLog.create({
    data: { actorType: 'ADMIN', actorId: adminId, action, entityType: 'User', entityId: userId, before: { status: user.status }, after: { status } },
  })
}

/** Freeze (LOCK) a user. OPERATOR+ can freeze/unfreeze. */
export async function freezeUser(userId: string): Promise<Result> {
  return guard(async () => {
    const admin = await requireRole('SUPER_ADMIN', 'COMPLIANCE', 'OPERATOR')
    await setUserStatus(userId, 'LOCKED', 'USER_FREEZE', admin.id)
  }, ['/admin/users', `/admin/users/${userId}`])
}

export async function unfreezeUser(userId: string): Promise<Result> {
  return guard(async () => {
    const admin = await requireRole('SUPER_ADMIN', 'COMPLIANCE', 'OPERATOR')
    await setUserStatus(userId, 'ACTIVE', 'USER_UNFREEZE', admin.id)
  }, ['/admin/users', `/admin/users/${userId}`])
}

/** Suspend (hard) a user — getViewer() returns null for SUSPENDED, blocking app access. COMPLIANCE+. */
export async function suspendUser(userId: string): Promise<Result> {
  return guard(async () => {
    const admin = await requireRole('SUPER_ADMIN', 'COMPLIANCE')
    await setUserStatus(userId, 'SUSPENDED', 'USER_SUSPEND', admin.id)
  }, ['/admin/users', `/admin/users/${userId}`])
}

/** Revoke a trusted device. OPERATOR+. */
export async function revokeDevice(deviceId: string, userId: string): Promise<Result> {
  return guard(async () => {
    const admin = await requireRole('SUPER_ADMIN', 'COMPLIANCE', 'OPERATOR')
    await prisma.device.update({ where: { id: deviceId }, data: { status: 'REVOKED', revokedAt: new Date() } })
    await prisma.auditLog.create({
      data: { actorType: 'ADMIN', actorId: admin.id, action: 'DEVICE_REVOKE', entityType: 'Device', entityId: deviceId },
    })
  }, [`/admin/users/${userId}`])
}
