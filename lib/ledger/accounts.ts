import { LedgerAccountType, LedgerSide, AccountOwnerType } from '@prisma/client'
import { prisma } from '../db'

/**
 * The "normal side" of each account type. Assets and money held by us are DEBIT-normal;
 * customer e-money and our income/payables are CREDIT-normal (liabilities of the issuer).
 * A posting on an account's normal side increases its balance; the opposite side decreases it.
 */
export const NORMAL_SIDE: Record<LedgerAccountType, LedgerSide> = {
  USER_WALLET: LedgerSide.CREDIT,
  FLOAT_SETTLEMENT: LedgerSide.DEBIT,
  FEES_INCOME: LedgerSide.CREDIT,
  FX_SPREAD_INCOME: LedgerSide.CREDIT,
  POINTS_LIABILITY: LedgerSide.CREDIT,
  REMITTANCE_PAYABLE: LedgerSide.CREDIT,
  RELOAD_CLEARING: LedgerSide.DEBIT,
  CASHOUT_CLEARING: LedgerSide.DEBIT,
  EMPLOYER_FUNDING_CLEARING: LedgerSide.DEBIT,
  SUSPENSE: LedgerSide.DEBIT,
}

/** Sentinel ownerId for singleton system accounts (keeps the (type,ownerId,currency) unique index NULL-free). */
export const SYSTEM_OWNER = 'SYSTEM'

/** System (non-customer) account types, created once per currency by the seed. */
export const SYSTEM_ACCOUNT_TYPES: LedgerAccountType[] = [
  LedgerAccountType.FLOAT_SETTLEMENT,
  LedgerAccountType.FEES_INCOME,
  LedgerAccountType.FX_SPREAD_INCOME,
  LedgerAccountType.POINTS_LIABILITY,
  LedgerAccountType.REMITTANCE_PAYABLE,
  LedgerAccountType.RELOAD_CLEARING,
  LedgerAccountType.CASHOUT_CLEARING,
  LedgerAccountType.EMPLOYER_FUNDING_CLEARING,
  LedgerAccountType.SUSPENSE,
]

/** Clearing/suspense accounts may legitimately go negative while flows are in flight. */
const ALLOW_NEGATIVE: Partial<Record<LedgerAccountType, boolean>> = {
  RELOAD_CLEARING: true,
  CASHOUT_CLEARING: true,
  EMPLOYER_FUNDING_CLEARING: true,
  REMITTANCE_PAYABLE: true,
  SUSPENSE: true,
  FEES_INCOME: true,
  FX_SPREAD_INCOME: true,
  FLOAT_SETTLEMENT: true,
}

/** Idempotently create the singleton system accounts for a currency. Safe to call repeatedly. */
export async function ensureSystemAccounts(currency = 'MYR') {
  for (const type of SYSTEM_ACCOUNT_TYPES) {
    await prisma.ledgerAccount.upsert({
      where: { type_ownerId_currency: { type, ownerId: SYSTEM_OWNER, currency } },
      update: {},
      create: {
        type,
        ownerType: AccountOwnerType.SYSTEM,
        ownerId: SYSTEM_OWNER,
        currency,
        normalSide: NORMAL_SIDE[type],
        allowNegative: ALLOW_NEGATIVE[type] ?? false,
      },
    })
  }
}

/** Fetch a singleton system account id, throwing if the seed hasn't run. */
export async function systemAccountId(type: LedgerAccountType, currency = 'MYR'): Promise<string> {
  const acct = await prisma.ledgerAccount.findUnique({
    where: { type_ownerId_currency: { type, ownerId: SYSTEM_OWNER, currency } },
  })
  if (!acct) throw new Error(`System account ${type}/${currency} missing — run the seed (ensureSystemAccounts).`)
  return acct.id
}

/**
 * Ensure a user has a Wallet + its backing USER_WALLET ledger account.
 * Returns the wallet (with ledgerAccountId). Idempotent.
 */
export async function ensureUserWallet(userId: string, currency = 'MYR') {
  const existing = await prisma.wallet.findUnique({ where: { userId } })
  if (existing) return existing

  return prisma.$transaction(async (tx) => {
    const account = await tx.ledgerAccount.create({
      data: {
        type: LedgerAccountType.USER_WALLET,
        ownerType: AccountOwnerType.USER,
        ownerId: userId,
        currency,
        normalSide: NORMAL_SIDE.USER_WALLET,
        allowNegative: false,
      },
    })
    return tx.wallet.create({
      data: { userId, currency, ledgerAccountId: account.id },
    })
  })
}
