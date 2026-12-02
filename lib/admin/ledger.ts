'use server'

import { revalidatePath } from 'next/cache'
import { LedgerAccountType, LedgerSide, TransactionType } from '@prisma/client'
import { prisma } from '@/lib/db'
import { requireRole, AdminAuthError } from '@/lib/admin/auth'
import { systemAccountId, ensureUserWallet } from '@/lib/ledger/accounts'
import { postBalanced } from '@/lib/ledger/post'
import { reference } from '@/lib/ledger/reference'
import { normalizePhone } from '@/lib/auth/otp'
import { toSen } from '@/lib/money'

type Result = { ok: true } | { ok: false; error: string }

/**
 * Manual ledger adjustment against the SUSPENSE account (refunds / corrections). COMPLIANCE+.
 * CREDIT adds to the user's wallet; DEBIT removes from it (fails if it would overdraw).
 * Records the acting admin + reason in AuditLog (maker-checker note: single-approver for v1).
 */
export async function postAdjustment(input: { phone: string; direction: 'CREDIT' | 'DEBIT'; amount: string; reason: string }): Promise<Result> {
  try {
    const admin = await requireRole('SUPER_ADMIN', 'COMPLIANCE')
    const reason = input.reason.trim()
    if (reason.length < 3) throw new Error('Provide a reason')
    let sen: bigint
    try {
      sen = toSen(input.amount)
    } catch {
      throw new Error('Invalid amount')
    }
    if (sen <= 0n) throw new Error('Amount must be greater than zero')

    const user = await prisma.user.findUnique({ where: { phoneE164: normalizePhone(input.phone) }, select: { id: true } })
    if (!user) throw new Error('No user with that phone')
    const wallet = await ensureUserWallet(user.id)
    const suspense = await systemAccountId(LedgerAccountType.SUSPENSE)
    const ref = reference('ADJ')

    const toUser = input.direction === 'CREDIT'
    await postBalanced({
      type: TransactionType.ADJUSTMENT,
      reference: ref,
      idempotencyKey: `adj:${ref}`,
      amount: sen,
      initiatedByUserId: user.id,
      description: `Manual adjustment: ${reason}`,
      postings: toUser
        ? [
            { ledgerAccountId: suspense, direction: LedgerSide.DEBIT, amount: sen },
            { ledgerAccountId: wallet.ledgerAccountId, direction: LedgerSide.CREDIT, amount: sen },
          ]
        : [
            { ledgerAccountId: wallet.ledgerAccountId, direction: LedgerSide.DEBIT, amount: sen },
            { ledgerAccountId: suspense, direction: LedgerSide.CREDIT, amount: sen },
          ],
    })
    await prisma.auditLog.create({
      data: { actorType: 'ADMIN', actorId: admin.id, action: 'LEDGER_ADJUSTMENT', entityType: 'User', entityId: user.id, after: { direction: input.direction, amount: sen.toString(), reason, ref } },
    })
    revalidatePath('/admin/transactions')
    return { ok: true }
  } catch (e) {
    if (e instanceof AdminAuthError) return { ok: false, error: e.message }
    return { ok: false, error: (e as Error).message || 'Adjustment failed' }
  }
}
