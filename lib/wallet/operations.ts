import { LedgerAccountType, LedgerSide, TransactionType } from '@prisma/client'
import { prisma } from '../db'
import { ensureUserWallet, systemAccountId } from '../ledger/accounts'
import { postBalanced } from '../ledger/post'
import { cachedBalance } from '../ledger/balance'
import { reference } from '../ledger/reference'
import { assertWithinMaxBalance } from './limits'
import { normalizePhone } from '../auth/otp'
import { notify } from '../notify'
import { awardPoints } from '../points'
import { formatMYR } from '../money'

export class OperationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'OperationError'
  }
}

/** Reload (money in): debit the float, credit the user's wallet. No PIN (adds funds). */
export async function reload(userId: string, sen: bigint, idempotencyKey: string, rail: 'FPX' | 'DUITNOW' | 'CARD') {
  if (sen <= 0n) throw new OperationError('Enter an amount greater than zero.')
  const wallet = await ensureUserWallet(userId)
  await assertWithinMaxBalance(wallet.tier, await cachedBalance(wallet.ledgerAccountId), sen)
  const float = await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT)

  const txn = await postBalanced({
    type: TransactionType.RELOAD,
    reference: reference(),
    idempotencyKey,
    amount: sen,
    initiatedByUserId: userId,
    description: `Reload via ${rail}`,
    postings: [
      { ledgerAccountId: float, direction: LedgerSide.DEBIT, amount: sen },
      { ledgerAccountId: wallet.ledgerAccountId, direction: LedgerSide.CREDIT, amount: sen },
    ],
  })
  await notify({ userId, type: 'TXN_IN', title: 'Money in', body: `${formatMYR(sen)} reloaded via ${rail}`, moneyIn: true, data: { ref: txn.reference } })
  await awardPoints(userId, Number(sen / 100n), 'Reload reward') // 1 point per RM1
  return txn
}

/** P2P transfer to another MegaPay user by phone. Both legs are user wallets. PIN is checked by the route. */
export async function transferP2P(senderUserId: string, toPhone: string, sen: bigint, idempotencyKey: string, note?: string) {
  if (sen <= 0n) throw new OperationError('Enter an amount greater than zero.')
  const recipient = await prisma.user.findUnique({ where: { phoneE164: normalizePhone(toPhone) } })
  if (!recipient) throw new OperationError('No MegaPay user with that number.')
  if (recipient.id === senderUserId) throw new OperationError('You cannot transfer to yourself.')

  const sender = await ensureUserWallet(senderUserId)
  const recip = await ensureUserWallet(recipient.id)
  await assertWithinMaxBalance(recip.tier, await cachedBalance(recip.ledgerAccountId), sen)

  const txn = await postBalanced({
    type: TransactionType.TRANSFER_OUT,
    reference: reference(),
    idempotencyKey,
    amount: sen,
    initiatedByUserId: senderUserId,
    description: note?.trim() || `Transfer to ${recipient.name ?? recipient.phoneE164}`,
    relatedEntityType: 'USER',
    relatedEntityId: recipient.id,
    postings: [
      { ledgerAccountId: sender.ledgerAccountId, direction: LedgerSide.DEBIT, amount: sen },
      { ledgerAccountId: recip.ledgerAccountId, direction: LedgerSide.CREDIT, amount: sen },
    ],
  })

  const senderUser = await prisma.user.findUnique({ where: { id: senderUserId } })
  await notify({ userId: senderUserId, type: 'TXN_OUT', title: 'Money sent', body: `${formatMYR(sen)} to ${recipient.name ?? recipient.phoneE164}`, data: { ref: txn.reference } })
  await notify({ userId: recipient.id, type: 'TXN_IN', title: 'Money in', body: `${formatMYR(sen)} from ${senderUser?.name ?? senderUser?.phoneE164 ?? 'a contact'}`, moneyIn: true, data: { ref: txn.reference } })
  return txn
}

/**
 * Cash out: debit wallet, credit cash-out clearing. PIN checked by the route.
 * Withdraw to a saved Malaysian bank account (preferred) or to a named merchant (legacy).
 */
export async function cashOut(userId: string, sen: bigint, idempotencyKey: string, opts: { bankAccountId?: string; merchant?: string } = {}) {
  if (sen <= 0n) throw new OperationError('Enter an amount greater than zero.')
  const wallet = await ensureUserWallet(userId)
  const clearing = await systemAccountId(LedgerAccountType.CASHOUT_CLEARING)

  let description = opts.merchant ? `Cash out at ${opts.merchant}` : 'Cash out'
  let metadata: Record<string, string> | undefined
  let relatedEntityId: string | undefined
  if (opts.bankAccountId) {
    const bank = await prisma.bankAccount.findFirst({ where: { id: opts.bankAccountId, userId } })
    if (!bank) throw new OperationError('Bank account not found.')
    const last4 = bank.accountNo.slice(-4)
    description = `Cash out to ${bank.bankName} ••${last4}`
    metadata = { bankCode: bank.bankCode, bankName: bank.bankName, accountNo: bank.accountNo, accountName: bank.accountName }
    relatedEntityId = bank.id
  }

  const txn = await postBalanced({
    type: TransactionType.CASH_OUT,
    reference: reference(),
    idempotencyKey,
    amount: sen,
    initiatedByUserId: userId,
    description,
    relatedEntityType: relatedEntityId ? 'BANK_ACCOUNT' : undefined,
    relatedEntityId,
    metadata,
    postings: [
      { ledgerAccountId: wallet.ledgerAccountId, direction: LedgerSide.DEBIT, amount: sen },
      { ledgerAccountId: clearing, direction: LedgerSide.CREDIT, amount: sen },
    ],
  })
  await notify({ userId, type: 'TXN_OUT', title: 'Cash out', body: `${formatMYR(sen)} cashed out`, data: { ref: txn.reference } })
  return txn
}

/** DuitNow QR payment to a merchant: debit wallet, credit float (funds settle out). PIN checked by the route. */
export async function qrPay(userId: string, sen: bigint, idempotencyKey: string, merchant: string) {
  if (sen <= 0n) throw new OperationError('Enter an amount greater than zero.')
  const wallet = await ensureUserWallet(userId)
  const float = await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT)

  const txn = await postBalanced({
    type: TransactionType.QR_PAY,
    reference: reference(),
    idempotencyKey,
    amount: sen,
    initiatedByUserId: userId,
    description: `Payment to ${merchant}`,
    postings: [
      { ledgerAccountId: wallet.ledgerAccountId, direction: LedgerSide.DEBIT, amount: sen },
      { ledgerAccountId: float, direction: LedgerSide.CREDIT, amount: sen },
    ],
  })
  await notify({ userId, type: 'TXN_OUT', title: 'Payment', body: `${formatMYR(sen)} to ${merchant}`, data: { ref: txn.reference } })
  return txn
}

export interface ActivityItem {
  id: string
  ref: string
  type: TransactionType
  description: string | null
  direction: LedgerSide // CREDIT = money in (from this wallet's view)
  amount: string // sen
  status: string
  createdAt: string
}

// Person-to-person transfers (incl. QR-to-person and request settlements) store one transaction
// shared by both legs. Label it by the COUNTERPARTY relative to the viewer's posting direction.
function isPersonTransfer(type: TransactionType): boolean {
  return type === TransactionType.TRANSFER_OUT || type === TransactionType.TRANSFER_IN
}

/** Recent wallet activity, derived from postings on the user's wallet account. */
export async function getActivities(userId: string, limit = 20): Promise<ActivityItem[]> {
  const wallet = await prisma.wallet.findUnique({ where: { userId } })
  if (!wallet) return []
  const postings = await prisma.posting.findMany({
    where: { ledgerAccountId: wallet.ledgerAccountId },
    include: { transaction: true },
    orderBy: { createdAt: 'desc' },
    take: limit,
  })

  // Resolve counterparty names: CREDIT (money in) → sender (initiatedByUserId); DEBIT → recipient
  // (relatedEntityId). One batched lookup; fall back to phone, then to the stored description.
  const counterpartyIds = new Set<string>()
  for (const p of postings) {
    if (!isPersonTransfer(p.transaction.type)) continue
    const cid = p.direction === LedgerSide.CREDIT ? p.transaction.initiatedByUserId : p.transaction.relatedEntityId
    if (cid) counterpartyIds.add(cid)
  }
  const people = counterpartyIds.size
    ? await prisma.user.findMany({ where: { id: { in: [...counterpartyIds] } }, select: { id: true, name: true, phoneE164: true } })
    : []
  const nameById = new Map(people.map((u) => [u.id, u.name ?? u.phoneE164]))

  return postings.map((p) => {
    let description = p.transaction.description
    if (isPersonTransfer(p.transaction.type)) {
      const inbound = p.direction === LedgerSide.CREDIT
      const cid = inbound ? p.transaction.initiatedByUserId : p.transaction.relatedEntityId
      const who = cid ? nameById.get(cid) : null
      if (who) description = inbound ? `From ${who}` : `To ${who}`
    }
    return {
      id: p.transaction.id,
      ref: p.transaction.reference,
      type: p.transaction.type,
      description,
      direction: p.direction,
      amount: p.amount.toString(),
      status: p.transaction.status,
      createdAt: p.transaction.createdAt.toISOString(),
    }
  })
}
