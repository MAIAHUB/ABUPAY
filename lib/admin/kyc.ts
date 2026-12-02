'use server'

import { revalidatePath } from 'next/cache'
import { KycStatus, WalletTier } from '@prisma/client'
import { prisma } from '@/lib/db'
import { requireRole, AdminAuthError } from '@/lib/admin/auth'
import { notify } from '@/lib/notify'

type Result = { ok: true } | { ok: false; error: string }

async function guard<T>(fn: () => Promise<T>): Promise<Result> {
  try {
    await fn()
    revalidatePath('/admin/kyc')
    return { ok: true }
  } catch (e) {
    if (e instanceof AdminAuthError) return { ok: false, error: e.message }
    return { ok: false, error: (e as Error).message || 'Action failed' }
  }
}

/** Approve a KYC profile + upgrade the wallet to STANDARD. COMPLIANCE/SUPER_ADMIN only. */
export async function approveKyc(profileId: string): Promise<Result> {
  return guard(async () => {
    const admin = await requireRole('SUPER_ADMIN', 'COMPLIANCE')
    const profile = await prisma.kycProfile.findUnique({ where: { id: profileId }, include: { user: { include: { wallet: true } } } })
    if (!profile) throw new Error('KYC profile not found')

    await prisma.$transaction(async (tx) => {
      await tx.kycProfile.update({
        where: { id: profileId },
        data: { status: KycStatus.APPROVED, reviewedByAdminId: admin.id, reviewedAt: new Date(), rejectionReason: null },
      })
      if (profile.user.wallet && profile.user.wallet.tier === WalletTier.BASIC) {
        await tx.wallet.update({ where: { id: profile.user.wallet.id }, data: { tier: WalletTier.STANDARD } })
      }
      await tx.auditLog.create({
        data: { actorType: 'ADMIN', actorId: admin.id, action: 'KYC_APPROVE', entityType: 'KycProfile', entityId: profileId, after: { status: 'APPROVED' } },
      })
    })
    await notify({ userId: profile.userId, type: 'KYC', title: 'Identity verified', body: 'Your account is verified — Standard wallet unlocked.' })
  })
}

/** Reject a KYC profile with a reason. COMPLIANCE/SUPER_ADMIN only. */
export async function rejectKyc(profileId: string, reason: string): Promise<Result> {
  return guard(async () => {
    const admin = await requireRole('SUPER_ADMIN', 'COMPLIANCE')
    if (reason.trim().length < 3) throw new Error('Provide a rejection reason')
    const profile = await prisma.kycProfile.findUnique({ where: { id: profileId } })
    if (!profile) throw new Error('KYC profile not found')
    await prisma.kycProfile.update({
      where: { id: profileId },
      data: { status: KycStatus.REJECTED, reviewedByAdminId: admin.id, reviewedAt: new Date(), rejectionReason: reason.trim() },
    })
    await prisma.auditLog.create({
      data: { actorType: 'ADMIN', actorId: admin.id, action: 'KYC_REJECT', entityType: 'KycProfile', entityId: profileId, after: { status: 'REJECTED', reason } },
    })
    await notify({ userId: profile.userId, type: 'KYC', title: 'Verification not approved', body: reason.trim() })
  })
}

/** Revoke a previously-approved profile and downgrade the wallet STANDARD→BASIC. */
export async function revokeKyc(profileId: string, reason: string): Promise<Result> {
  return guard(async () => {
    const admin = await requireRole('SUPER_ADMIN', 'COMPLIANCE')
    if (reason.trim().length < 3) throw new Error('Provide a revocation reason')
    const profile = await prisma.kycProfile.findUnique({ where: { id: profileId }, include: { user: { include: { wallet: true } } } })
    if (!profile) throw new Error('KYC profile not found')

    await prisma.$transaction(async (tx) => {
      await tx.kycProfile.update({
        where: { id: profileId },
        data: { status: KycStatus.REJECTED, reviewedByAdminId: admin.id, reviewedAt: new Date(), rejectionReason: reason.trim() },
      })
      if (profile.user.wallet && profile.user.wallet.tier === WalletTier.STANDARD) {
        await tx.wallet.update({ where: { id: profile.user.wallet.id }, data: { tier: WalletTier.BASIC } })
      }
      await tx.auditLog.create({
        data: { actorType: 'ADMIN', actorId: admin.id, action: 'KYC_REVOKE', entityType: 'KycProfile', entityId: profileId, after: { status: 'REJECTED', reason } },
      })
    })
    await notify({ userId: profile.userId, type: 'KYC', title: 'Verification revoked', body: reason.trim() })
  })
}
