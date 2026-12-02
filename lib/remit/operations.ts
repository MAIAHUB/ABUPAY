import { LedgerAccountType, LedgerSide, RemittanceStatus, TransactionType, WalletTier } from '@prisma/client'
import { prisma } from '../db'
import { ensureUserWallet, systemAccountId } from '../ledger/accounts'
import { postBalanced } from '../ledger/post'
import { reference } from '../ledger/reference'
import { formatMYR, formatCurrency } from '../money'
import { notify } from '../notify'
import { OperationError } from '../wallet/operations'
import { CORRIDORS, corridorCode, quote, type Quote } from './fx'

const QUOTE_TTL_MS = 10 * 60 * 1000

export async function addBeneficiary(
  userId: string,
  input: { fullName: string; country: string; payoutMethod?: string; bankName?: string; accountNo?: string; relationship?: string },
) {
  const c = CORRIDORS[input.country]
  if (!c) throw new OperationError('We do not support that country yet.')
  return prisma.remittanceBeneficiary.create({
    data: {
      userId,
      fullName: input.fullName,
      country: input.country,
      currency: c.currency,
      payoutMethod: input.payoutMethod ?? 'BANK',
      bankName: input.bankName,
      accountNo: input.accountNo,
      relationship: input.relationship,
    },
  })
}

export async function getBeneficiaries(userId: string) {
  const list = await prisma.remittanceBeneficiary.findMany({ where: { userId }, orderBy: { createdAt: 'desc' } })
  return list.map((b) => ({
    id: b.id,
    fullName: b.fullName,
    country: b.country,
    countryName: CORRIDORS[b.country]?.countryName ?? b.country,
    currency: b.currency,
    payoutMethod: b.payoutMethod,
    bankName: b.bankName,
    accountNo: b.accountNo,
    relationship: b.relationship,
  }))
}

/** Build a display quote for a beneficiary + send amount. */
export async function quoteForBeneficiary(userId: string, beneficiaryId: string, sendSen: bigint): Promise<Quote> {
  const b = await prisma.remittanceBeneficiary.findUnique({ where: { id: beneficiaryId } })
  if (!b || b.userId !== userId) throw new OperationError('Beneficiary not found.')
  if (sendSen <= 0n) throw new OperationError('Enter an amount greater than zero.')
  return quote(b.country, sendSen)
}

/**
 * Send a remittance. Reserves funds from the wallet (debit), routes the principal out via the float
 * to the payout partner (credit), and recognises the fee as income — all in one balanced transaction.
 * For the demo the partner leg is fast-forwarded to PAID_OUT. PIN is verified by the route.
 */
export async function sendRemittance(
  userId: string,
  beneficiaryId: string,
  sendSen: bigint,
  opts: { purpose?: string; sourceOfFunds?: string } = {},
) {
  const wallet = await ensureUserWallet(userId)
  if (wallet.tier !== WalletTier.STANDARD) {
    throw new OperationError('Upgrade to a Standard wallet to send money abroad.')
  }
  const b = await prisma.remittanceBeneficiary.findUnique({ where: { id: beneficiaryId } })
  if (!b || b.userId !== userId) throw new OperationError('Beneficiary not found.')
  if (sendSen <= 0n) throw new OperationError('Enter an amount greater than zero.')

  const q = quote(b.country, sendSen)
  const total = sendSen + q.feeSen
  const feesIncome = await systemAccountId(LedgerAccountType.FEES_INCOME)
  const ref = reference('REM')

  // AML gate: sends at/above the threshold are held for compliance review — funds are reserved
  // (debited from the wallet into REMITTANCE_PAYABLE) but not paid out until an admin approves.
  // Sub-threshold sends fast-forward to PAID_OUT, unchanged. Threshold is env-overridable.
  const threshold = BigInt(process.env.REMIT_AML_THRESHOLD_SEN ?? '500000') // RM5,000 default
  const needsReview = total >= threshold

  const settleAccount = needsReview
    ? await systemAccountId(LedgerAccountType.REMITTANCE_PAYABLE) // reserved, awaiting review
    : await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT) // paid to partner float

  const txn = await postBalanced({
    type: TransactionType.REMITTANCE_OUT,
    reference: ref,
    idempotencyKey: `rem:${ref}`,
    amount: total,
    initiatedByUserId: userId,
    description: `Remittance to ${b.fullName} (${q.countryName})`,
    relatedEntityType: 'REMITTANCE',
    relatedEntityId: beneficiaryId,
    postings: [
      { ledgerAccountId: wallet.ledgerAccountId, direction: LedgerSide.DEBIT, amount: total },
      { ledgerAccountId: settleAccount, direction: LedgerSide.CREDIT, amount: sendSen },
      { ledgerAccountId: feesIncome, direction: LedgerSide.CREDIT, amount: q.feeSen },
    ],
  })

  const rem = await prisma.remittance.create({
    data: {
      userId,
      beneficiaryId,
      reference: ref,
      corridor: corridorCode(b.country),
      status: needsReview ? RemittanceStatus.COMPLIANCE_REVIEW : RemittanceStatus.PAID_OUT,
      sendAmount: sendSen,
      fee: q.feeSen,
      fxRate: q.rate.toString(),
      receiveAmount: q.receiveAmount,
      receiveCurrency: q.receiveCurrency,
      purpose: opts.purpose,
      sourceOfFunds: opts.sourceOfFunds,
      quoteExpiresAt: new Date(Date.now() + QUOTE_TTL_MS),
      transactionId: txn.id,
      paidOutAt: needsReview ? null : new Date(),
    },
  })

  await notify({
    userId,
    type: 'REMITTANCE',
    title: needsReview ? 'Remittance under review' : 'Money sent home',
    body: needsReview
      ? `${formatMYR(sendSen)} to ${b.fullName} is under compliance review. We'll notify you shortly.`
      : `${formatMYR(sendSen)} → ${formatCurrency(q.receiveAmount, q.receiveCurrency)} to ${b.fullName}`,
    data: { ref },
  })

  return rem
}

export async function getRemittances(userId: string) {
  const list = await prisma.remittance.findMany({
    where: { userId },
    orderBy: { createdAt: 'desc' },
    take: 30,
    include: { beneficiary: true },
  })
  return list.map((r) => ({
    id: r.id,
    reference: r.reference,
    status: r.status,
    beneficiary: r.beneficiary.fullName,
    countryName: CORRIDORS[r.beneficiary.country]?.countryName ?? r.beneficiary.country,
    sendAmount: r.sendAmount.toString(),
    fee: r.fee.toString(),
    receiveAmount: r.receiveAmount.toString(),
    receiveCurrency: r.receiveCurrency,
    rate: r.fxRate.toString(),
    createdAt: r.createdAt.toISOString(),
  }))
}
