import { LedgerAccountType, LedgerSide, MandateStatus, TransactionType } from '@prisma/client'
import { prisma } from '../db'
import { ensureUserWallet, systemAccountId } from '../ledger/accounts'
import { postBalanced } from '../ledger/post'
import { reference } from '../ledger/reference'
import { notify } from '../notify'
import { formatMYR } from '../money'
import { OperationError } from './operations'

function nextRun(frequency: string, from: Date): Date {
  const d = new Date(from)
  if (frequency === 'WEEKLY') d.setDate(d.getDate() + 7)
  else d.setMonth(d.getMonth() + 1)
  return d
}

export async function createMandate(userId: string, billerName: string, maxSen: bigint, frequency: string) {
  if (maxSen <= 0n) throw new OperationError('Enter an amount greater than zero.')
  if (!['WEEKLY', 'MONTHLY'].includes(frequency)) throw new OperationError('Choose a valid frequency.')
  return prisma.recurringMandate.create({
    data: { userId, billerName, maxAmount: maxSen, frequency, nextRunAt: nextRun(frequency, new Date()) },
  })
}

export interface MandateDTO {
  id: string
  billerName: string
  maxAmount: string
  frequency: string
  status: string
  nextRunAt: string
  lastRunAt: string | null
}

export async function getMandates(userId: string): Promise<MandateDTO[]> {
  const list = await prisma.recurringMandate.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } })
  return list.map((m) => ({
    id: m.id,
    billerName: m.billerName,
    maxAmount: m.maxAmount.toString(),
    frequency: m.frequency,
    status: m.status,
    nextRunAt: m.nextRunAt.toISOString(),
    lastRunAt: m.lastRunAt?.toISOString() ?? null,
  }))
}

export async function setMandateStatus(userId: string, id: string, status: MandateStatus) {
  const m = await prisma.recurringMandate.findUnique({ where: { id } })
  if (!m || m.userId !== userId) throw new OperationError('Mandate not found.')
  return prisma.recurringMandate.update({ where: { id }, data: { status } })
}

/** Execute one charge for a mandate (demo "run now"; a scheduler would call this when due). */
export async function runMandate(userId: string, id: string) {
  const m = await prisma.recurringMandate.findUnique({ where: { id } })
  if (!m || m.userId !== userId) throw new OperationError('Mandate not found.')
  if (m.status !== MandateStatus.ACTIVE) throw new OperationError('Mandate is not active.')

  const wallet = await ensureUserWallet(userId)
  const float = await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT)
  const ref = reference('AD')
  const txn = await postBalanced({
    type: TransactionType.AUTO_DEBIT,
    reference: ref,
    idempotencyKey: `ad:${ref}`,
    amount: m.maxAmount,
    initiatedByUserId: userId,
    description: `Auto debit — ${m.billerName}`,
    postings: [
      { ledgerAccountId: wallet.ledgerAccountId, direction: LedgerSide.DEBIT, amount: m.maxAmount },
      { ledgerAccountId: float, direction: LedgerSide.CREDIT, amount: m.maxAmount },
    ],
  })
  await prisma.recurringMandate.update({ where: { id }, data: { lastRunAt: new Date(), nextRunAt: nextRun(m.frequency, new Date()) } })
  await notify({ userId, type: 'TXN_OUT', title: 'Auto debit', body: `${formatMYR(m.maxAmount)} to ${m.billerName}`, data: { ref } })
  return txn
}
