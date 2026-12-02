import { LedgerAccountType, LedgerSide } from '@prisma/client'
import { prisma } from '../db'

/**
 * Authoritative balance for an account, computed from the immutable Posting rows
 * (signed by the account's normal side). Use this to audit / repair balanceCached.
 */
export async function derivedBalance(accountId: string): Promise<bigint> {
  const acct = await prisma.ledgerAccount.findUnique({ where: { id: accountId } })
  if (!acct) throw new Error(`Ledger account not found: ${accountId}`)

  const grouped = await prisma.posting.groupBy({
    by: ['direction'],
    where: { ledgerAccountId: accountId },
    _sum: { amount: true },
  })

  let debit = 0n
  let credit = 0n
  for (const g of grouped) {
    if (g.direction === LedgerSide.DEBIT) debit = g._sum.amount ?? 0n
    else credit = g._sum.amount ?? 0n
  }
  // Balance on the normal side is positive.
  return acct.normalSide === LedgerSide.DEBIT ? debit - credit : credit - debit
}

/**
 * Fast read of an account's balance from the maintained read-model (`balanceCached`), which
 * `postBalanced` updates transactionally on every posting. Use this on hot paths (e.g. limit
 * checks) instead of `derivedBalance()`, which re-sums all postings (O(N)). For audit/repair,
 * use `derivedBalance()`.
 */
export async function cachedBalance(accountId: string): Promise<bigint> {
  const acct = await prisma.ledgerAccount.findUnique({
    where: { id: accountId },
    select: { balanceCached: true },
  })
  if (!acct) throw new Error(`Ledger account not found: ${accountId}`)
  return acct.balanceCached
}

/** Available balance = derived balance for a user's wallet account (holds handled in later milestones). */
export async function walletBalance(userId: string): Promise<bigint> {
  const wallet = await prisma.wallet.findUnique({ where: { userId } })
  if (!wallet) throw new Error(`Wallet not found for user ${userId}`)
  return derivedBalance(wallet.ledgerAccountId)
}

/**
 * Reconciliation for a currency. The always-true ledger invariant is the accounting identity
 * `assets == liabilities + income` (total DEBIT-normal balances == total CREDIT-normal balances) —
 * because every transaction is balanced. We also surface the operator view: how much customer
 * e-money is outstanding (USER_WALLET) vs. how much float (FLOAT_SETTLEMENT) backs it.
 */
export async function reconcile(currency = 'MYR') {
  const accounts = await prisma.ledgerAccount.findMany({ where: { currency } })

  let debitNormalTotal = 0n // assets (float + clearing)
  let creditNormalTotal = 0n // liabilities + income (customer money, payables, fees)
  let customerMoney = 0n // USER_WALLET outstanding
  let float = 0n // FLOAT_SETTLEMENT held

  for (const a of accounts) {
    const bal = await derivedBalance(a.id)
    if (a.normalSide === LedgerSide.DEBIT) debitNormalTotal += bal
    else creditNormalTotal += bal
    if (a.type === LedgerAccountType.USER_WALLET) customerMoney += bal
    if (a.type === LedgerAccountType.FLOAT_SETTLEMENT) float += bal
  }

  return {
    currency,
    customerMoney,
    float,
    debitNormalTotal,
    creditNormalTotal,
    balanced: debitNormalTotal === creditNormalTotal,
  }
}
