import { LedgerAccountType, LedgerSide, SalaryBatchStatus, TransactionType } from '@prisma/client'
import { prisma } from '../db'
import { ensureUserWallet, systemAccountId } from '../ledger/accounts'
import { postBalanced } from '../ledger/post'
import { reference } from '../ledger/reference'
import { normalizePhone } from '../auth/otp'
import { formatMYR } from '../money'
import { notify } from '../notify'

export interface SalaryLine {
  phone: string
  amountSen: bigint
}

/**
 * Process an employer salary batch: credit each matched employee's wallet (money-in), leave
 * unmatched phones flagged. Demo funding model: principal is sourced from the float (the employer
 * is assumed to have pre-funded it). Full employer-funding ledger is an admin (M7) concern.
 */
export async function creditSalaryBatch(employerName: string, lines: SalaryLine[]) {
  const employer =
    (await prisma.employer.findFirst({ where: { name: employerName } })) ??
    (await prisma.employer.create({ data: { name: employerName } }))

  const total = lines.reduce((s, l) => s + l.amountSen, 0n)
  const ref = reference('SAL')
  const batch = await prisma.salaryBatch.create({
    data: {
      employerId: employer.id,
      reference: ref,
      status: SalaryBatchStatus.PROCESSING,
      totalAmount: total,
      employeeCount: lines.length,
      fundedAt: new Date(),
      items: { create: lines.map((l) => ({ phoneE164: normalizePhone(l.phone), amount: l.amountSen })) },
    },
    include: { items: true },
  })

  const float = await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT)
  let credited = 0
  let unmatched = 0

  for (const item of batch.items) {
    const user = await prisma.user.findUnique({ where: { phoneE164: item.phoneE164 } })
    if (!user) {
      await prisma.salaryItem.update({ where: { id: item.id }, data: { status: 'UNMATCHED', failureReason: 'No MegaPay account' } })
      unmatched += 1
      continue
    }
    const wallet = await ensureUserWallet(user.id)
    const txn = await postBalanced({
      type: TransactionType.SALARY_CREDIT,
      reference: reference('SAL'),
      idempotencyKey: `salitem:${item.id}`,
      amount: item.amount,
      initiatedByUserId: null,
      description: `Salary from ${employerName}`,
      relatedEntityType: 'SALARY_BATCH',
      relatedEntityId: batch.id,
      postings: [
        { ledgerAccountId: float, direction: LedgerSide.DEBIT, amount: item.amount },
        { ledgerAccountId: wallet.ledgerAccountId, direction: LedgerSide.CREDIT, amount: item.amount },
      ],
    })
    await prisma.salaryItem.update({ where: { id: item.id }, data: { status: 'CREDITED', userId: user.id, transactionId: txn.id } })
    await notify({ userId: user.id, type: 'SALARY', title: 'Salary received', body: `${formatMYR(item.amount)} from ${employerName}`, moneyIn: true, data: { ref: batch.reference } })
    credited += 1
  }

  const status = unmatched === 0 ? SalaryBatchStatus.COMPLETED : credited === 0 ? SalaryBatchStatus.FAILED : SalaryBatchStatus.PARTIALLY_FAILED
  await prisma.salaryBatch.update({ where: { id: batch.id }, data: { status, processedAt: new Date() } })

  return { batchId: batch.id, reference: batch.reference, credited, unmatched, status }
}
