import { cache } from 'react'
import { prisma } from '@/lib/db'
import { getAdminSession } from './session'
import type { AdminRole, AdminStatus } from '@prisma/client'

export interface Admin {
  id: string
  email: string
  name: string
  role: AdminRole
  status: AdminStatus
  mustResetPassword: boolean
}

export class AdminAuthError extends Error {
  constructor(message = 'Forbidden') {
    super(message)
    this.name = 'AdminAuthError'
  }
}

/** Current admin from the signed session, or null. Cached per request (like getViewer). */
export const getAdmin = cache(async (): Promise<Admin | null> => {
  const session = await getAdminSession()
  if (!session) return null
  const admin = await prisma.adminUser.findUnique({
    where: { id: session.adminId },
    select: { id: true, email: true, name: true, role: true, status: true, mustResetPassword: true },
  })
  if (!admin || admin.status === 'DISABLED') return null
  return admin
})

/** Resolve the admin or throw — for server actions. */
export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin()
  if (!admin) throw new AdminAuthError('Not signed in')
  return admin
}

/** Resolve the admin and assert their role is allowed — for privileged server actions. */
export async function requireRole(...roles: AdminRole[]): Promise<Admin> {
  const admin = await requireAdmin()
  if (!roles.includes(admin.role)) throw new AdminAuthError('Insufficient permissions')
  return admin
}
