'use server'

import { revalidatePath } from 'next/cache'
import { AdminRole } from '@prisma/client'
import { prisma } from '@/lib/db'
import { requireRole, AdminAuthError } from '@/lib/admin/auth'
import { hashPassword, generateInitialPassword } from '@/lib/admin/passwords'

type Result = { ok: true } | { ok: false; error: string }
type CreateResult = { ok: true; password: string } | { ok: false; error: string }

const ROLES: AdminRole[] = ['SUPER_ADMIN', 'COMPLIANCE', 'OPERATOR', 'SUPPORT']

/** Create an admin with a one-time password (shown once). SUPER_ADMIN only. */
export async function createAdmin(input: { email: string; name: string; role: string }): Promise<CreateResult> {
  try {
    const actor = await requireRole('SUPER_ADMIN')
    const email = input.email.trim().toLowerCase()
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) throw new Error('Enter a valid email')
    if (input.name.trim().length < 2) throw new Error('Enter a name')
    if (!ROLES.includes(input.role as AdminRole)) throw new Error('Invalid role')
    if (await prisma.adminUser.findUnique({ where: { email } })) throw new Error('An admin with that email already exists')

    const password = generateInitialPassword()
    const created = await prisma.adminUser.create({
      data: { email, name: input.name.trim(), role: input.role as AdminRole, passwordHash: await hashPassword(password), mustResetPassword: true },
    })
    await prisma.auditLog.create({
      data: { actorType: 'ADMIN', actorId: actor.id, action: 'ADMIN_CREATE', entityType: 'AdminUser', entityId: created.id, after: { email, role: input.role } },
    })
    revalidatePath('/admin/admins')
    return { ok: true, password }
  } catch (e) {
    if (e instanceof AdminAuthError) return { ok: false, error: e.message }
    return { ok: false, error: (e as Error).message || 'Failed to create admin' }
  }
}

/** Enable / disable an admin. SUPER_ADMIN only. Cannot disable yourself. */
export async function setAdminStatus(adminId: string, status: 'ACTIVE' | 'DISABLED'): Promise<Result> {
  try {
    const actor = await requireRole('SUPER_ADMIN')
    if (actor.id === adminId && status === 'DISABLED') throw new Error('You cannot disable your own account')
    await prisma.adminUser.update({ where: { id: adminId }, data: { status } })
    await prisma.auditLog.create({
      data: { actorType: 'ADMIN', actorId: actor.id, action: 'ADMIN_SET_STATUS', entityType: 'AdminUser', entityId: adminId, after: { status } },
    })
    revalidatePath('/admin/admins')
    return { ok: true }
  } catch (e) {
    if (e instanceof AdminAuthError) return { ok: false, error: e.message }
    return { ok: false, error: (e as Error).message || 'Failed' }
  }
}

/** Reset an admin's password to a new one-time password (shown once). SUPER_ADMIN only. */
export async function resetAdminPassword(adminId: string): Promise<CreateResult> {
  try {
    const actor = await requireRole('SUPER_ADMIN')
    const password = generateInitialPassword()
    await prisma.adminUser.update({ where: { id: adminId }, data: { passwordHash: await hashPassword(password), mustResetPassword: true } })
    await prisma.auditLog.create({
      data: { actorType: 'ADMIN', actorId: actor.id, action: 'ADMIN_RESET_PASSWORD', entityType: 'AdminUser', entityId: adminId },
    })
    revalidatePath('/admin/admins')
    return { ok: true, password }
  } catch (e) {
    if (e instanceof AdminAuthError) return { ok: false, error: e.message }
    return { ok: false, error: (e as Error).message || 'Failed' }
  }
}
