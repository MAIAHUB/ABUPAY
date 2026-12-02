'use server'

import { revalidatePath } from 'next/cache'
import { LedgerAccountType, LedgerSide, RemittanceStatus, TransactionType } from '@prisma/client'
import { prisma } from '@/lib/db'
import { requireRole, AdminAuthError } from '@/lib/admin/auth'
import { systemAccountId, ensureUserWallet } from '@/lib/ledger/accounts'
import { postBalanced } from '@/lib/ledger/post'
import { notify } from '@/lib/notify'
import { formatMYR } from '@/lib/money'

type Result = { ok: true } | { ok: false; error: string }

async function guard(fn: () => Promise<void>): Promise<Result> {
  try {
    await fn()
    revalidatePath('/admin/aml')
    return { ok: true }
  } catch (e) {
    if (e instanceof AdminAuthError) return { ok: false, error: e.message }
    return { ok: false, error: (e as Error).message || 'Action failed' }
  }
}

/** Approve a held remittance → release the reserved funds to the partner float, mark PAID_OUT. */
export async function approveRemittance(remittanceId: string): Promise<Result> {
  return guard(async () => {
    const admin = await requireRole('SUPER_ADMIN', 'COMPLIANCE')
    const rem = await prisma.remittance.findUnique({ where: { id: remittanceId }, include: { beneficiary: true } })
    if (!rem) throw new Error('Remittance not found')
    if (rem.status !== RemittanceStatus.COMPLIANCE_REVIEW) throw new Error('Remittance is not awaiting review')

    const payable = await systemAccountId(LedgerAccountType.REMITTANCE_PAYABLE)
    const float = await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT)
    await postBalanced({
      type: TransactionType.ADJUSTMENT,
      reference: `${rem.reference}-APPR`,
      idempotencyKey: `rem-approve:${rem.reference}`,
      amount: rem.sendAmount,
      initiatedByUserId: rem.userId,
      description: `Remittance ${rem.reference} approved — released to partner`,
      relatedEntityType: 'REMITTANCE',
      relatedEntityId: rem.id,
      postings: [
        { ledgerAccountId: payable, direction: LedgerSide.DEBIT, amount: rem.sendAmount },
        { ledgerAccountId: float, direction: LedgerSide.CREDIT, amount: rem.sendAmount },
      ],
    })
    await prisma.remittance.update({ where: { id: rem.id }, data: { status: RemittanceStatus.PAID_OUT, paidOutAt: new Date() } })
    await prisma.auditLog.create({
      data: { actorType: 'ADMIN', actorId: admin.id, action: 'REMIT_APPROVE', entityType: 'Remittance', entityId: rem.id, after: { status: 'PAID_OUT' } },
    })
    await notify({ userId: rem.userId, type: 'REMITTANCE', title: 'Money sent home', body: `${formatMYR(rem.sendAmount)} to ${rem.beneficiary.fullName} is on its way.`, data: { ref: rem.reference } })
  })
}

/** Reject a held remittance → refund the full amount (principal + fee) to the wallet, mark REFUNDED. */
export async function rejectRemittance(remittanceId: string, reason: string): Promise<Result> {
  return guard(async () => {
    const admin = await requireRole('SUPER_ADMIN', 'COMPLIANCE')
    if (reason.trim().length < 3) throw new Error('Provide a rejection reason')
    const rem = await prisma.remittance.findUnique({ where: { id: remittanceId } })
    if (!rem) throw new Error('Remittance not found')
    if (rem.status !== RemittanceStatus.COMPLIANCE_REVIEW) throw new Error('Remittance is not awaiting review')

    const payable = await systemAccountId(LedgerAccountType.REMITTANCE_PAYABLE)
    const feesIncome = await systemAccountId(LedgerAccountType.FEES_INCOME)
    const wallet = await ensureUserWallet(rem.userId)
    const total = rem.sendAmount + rem.fee
    await postBalanced({
      type: TransactionType.REVERSAL,
      reference: `${rem.reference}-REJ`,
      idempotencyKey: `rem-reject:${rem.reference}`,
      amount: total,
      initiatedByUserId: rem.userId,
      description: `Remittance ${rem.reference} rejected — refunded`,
      relatedEntityType: 'REMITTANCE',
      relatedEntityId: rem.id,
      postings: [
        { ledgerAccountId: payable, direction: LedgerSide.DEBIT, amount: rem.sendAmount },
        { ledgerAccountId: feesIncome, direction: LedgerSide.DEBIT, amount: rem.fee },
        { ledgerAccountId: wallet.ledgerAccountId, direction: LedgerSide.CREDIT, amount: total },
      ],
    })
    await prisma.remittance.update({ where: { id: rem.id }, data: { status: RemittanceStatus.REFUNDED, failureReason: reason.trim() } })
    await prisma.auditLog.create({
      data: { actorType: 'ADMIN', actorId: admin.id, action: 'REMIT_REJECT', entityType: 'Remittance', entityId: rem.id, after: { status: 'REFUNDED', reason } },
    })
    await notify({ userId: rem.userId, type: 'REMITTANCE', title: 'Remittance refunded', body: `${formatMYR(total)} refunded to your wallet. ${reason.trim()}`, data: { ref: rem.reference } })
  })
}
