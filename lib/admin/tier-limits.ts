'use server'

import { revalidatePath } from 'next/cache'
import { WalletTier } from '@prisma/client'
import { prisma } from '@/lib/db'
import { requireRole, AdminAuthError } from '@/lib/admin/auth'
import { toSen } from '@/lib/money'

type Result = { ok: true } | { ok: false; error: string }

/**
 * Update a tier limit by effective-dating: close the current active row (effectiveTo = now) and
 * insert a new row (effectiveFrom = now), so getLimit() returns the new value and history is kept.
 * COMPLIANCE/SUPER_ADMIN.
 */
export async function updateTierLimit(input: { tier: WalletTier; limitType: string; amount: string; currency?: string }): Promise<Result> {
  try {
    const admin = await requireRole('SUPER_ADMIN', 'COMPLIANCE')
    const currency = input.currency ?? 'MYR'
    let sen: bigint
    try {
      sen = toSen(input.amount)
    } catch {
      throw new Error('Invalid amount')
    }
    if (sen < 0n) throw new Error('Amount cannot be negative')

    const now = new Date()
    await prisma.$transaction(async (tx) => {
      await tx.tierLimit.updateMany({
        where: { tier: input.tier, limitType: input.limitType, currency, OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }] },
        data: { effectiveTo: now },
      })
      await tx.tierLimit.create({
        data: { tier: input.tier, limitType: input.limitType, amount: sen, currency, effectiveFrom: now },
      })
      await tx.auditLog.create({
        data: { actorType: 'ADMIN', actorId: admin.id, action: 'TIER_LIMIT_UPDATE', entityType: 'TierLimit', entityId: `${input.tier}:${input.limitType}`, after: { amount: sen.toString() } },
      })
    })
    revalidatePath('/admin/tier-limits')
    return { ok: true }
  } catch (e) {
    if (e instanceof AdminAuthError) return { ok: false, error: e.message }
    return { ok: false, error: (e as Error).message || 'Update failed' }
  }
}
