import { Prisma, LedgerSide, TransactionStatus, TransactionType } from '@prisma/client'
import { prisma, withWriteConflictRetry } from '../db'

export class LedgerError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'LedgerError'
  }
}

/** A user-facing condition: the account lacks funds for a debit. Maps to HTTP 400, not 500. */
export class InsufficientFundsError extends LedgerError {
  constructor(message = 'Insufficient balance.') {
    super(message)
    this.name = 'InsufficientFundsError'
  }
}

export interface PostingInput {
  ledgerAccountId: string
  direction: LedgerSide
  amount: bigint // positive sen
  currency?: string
}

export interface PostInput {
  type: TransactionType
  reference: string
  /** Unique key that dedupes retried API calls and replayed rail webhooks. */
  idempotencyKey: string
  /** Gross headline amount for display/monitoring (sen). */
  amount: bigint
  currency?: string
  description?: string
  status?: TransactionStatus
  initiatedByUserId?: string | null
  relatedEntityType?: string | null
  relatedEntityId?: string | null
  metadata?: Prisma.InputJsonValue
  settledAt?: Date | null
  postings: PostingInput[]
}

/**
 * The single primitive through which ALL money moves. Within one serializable DB transaction it:
 *  1. returns the existing Transaction if the idempotencyKey was already used (no double-post),
 *  2. asserts debits == credits per currency,
 *  3. writes the Transaction header + Posting rows,
 *  4. updates each affected account's cached balance, rejecting any non-allowed negative balance.
 *
 * Never write Posting rows or mutate balanceCached anywhere else.
 */
export async function postBalanced(input: PostInput) {
  const currency = input.currency ?? 'MYR'

  if (input.postings.length < 2) {
    throw new LedgerError('A balanced transaction needs at least two postings.')
  }

  // Validate amounts and that debits equal credits, per currency.
  const sums = new Map<string, { debit: bigint; credit: bigint }>()
  for (const p of input.postings) {
    if (p.amount <= 0n) throw new LedgerError('Posting amount must be positive sen.')
    const cur = p.currency ?? currency
    const s = sums.get(cur) ?? { debit: 0n, credit: 0n }
    if (p.direction === LedgerSide.DEBIT) s.debit += p.amount
    else s.credit += p.amount
    sums.set(cur, s)
  }
  for (const [cur, s] of sums) {
    if (s.debit !== s.credit) {
      throw new LedgerError(`Unbalanced postings for ${cur}: debit ${s.debit} != credit ${s.credit}.`)
    }
  }

  return withWriteConflictRetry(() =>
    prisma.$transaction(
    async (tx) => {
      // 1. Idempotency — return the prior result unchanged.
      const existing = await tx.transaction.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: { postings: true },
      })
      if (existing) return existing

      // Fetch every affected account once.
      const accountIds = [...new Set(input.postings.map((p) => p.ledgerAccountId))]
      const accounts = await tx.ledgerAccount.findMany({ where: { id: { in: accountIds } } })
      const acctMap = new Map(accounts.map((a) => [a.id, a]))
      for (const id of accountIds) {
        if (!acctMap.has(id)) throw new LedgerError(`Ledger account not found: ${id}`)
      }

      // 2. Compute net balance delta per account (a posting on the normal side increases the balance).
      const deltas = new Map<string, bigint>()
      for (const p of input.postings) {
        const acct = acctMap.get(p.ledgerAccountId)!
        if ((p.currency ?? currency) !== acct.currency) {
          throw new LedgerError(`Currency mismatch: posting ${p.currency ?? currency} vs account ${acct.currency}.`)
        }
        const delta = p.direction === acct.normalSide ? p.amount : -p.amount
        deltas.set(acct.id, (deltas.get(acct.id) ?? 0n) + delta)
      }

      const status = input.status ?? TransactionStatus.SETTLED

      // 3. Write the journal header + postings.
      const txn = await tx.transaction.create({
        data: {
          reference: input.reference,
          type: input.type,
          status,
          idempotencyKey: input.idempotencyKey,
          currency,
          amount: input.amount,
          description: input.description,
          initiatedByUserId: input.initiatedByUserId ?? undefined,
          relatedEntityType: input.relatedEntityType ?? undefined,
          relatedEntityId: input.relatedEntityId ?? undefined,
          metadata: input.metadata,
          settledAt: input.settledAt ?? (status === TransactionStatus.SETTLED ? new Date() : undefined),
          postings: {
            create: input.postings.map((p) => ({
              ledgerAccountId: p.ledgerAccountId,
              direction: p.direction,
              amount: p.amount,
              currency: p.currency ?? currency,
            })),
          },
        },
        include: { postings: true },
      })

      // 4. Apply balances, enforcing the no-negative rule.
      const now = new Date()
      for (const [accountId, delta] of deltas) {
        const acct = acctMap.get(accountId)!
        const newBalance = acct.balanceCached + delta
        if (!acct.allowNegative && newBalance < 0n) {
          throw new InsufficientFundsError()
        }
        await tx.ledgerAccount.update({
          where: { id: accountId },
          data: { balanceCached: newBalance, balanceCachedAt: now },
        })
      }

      return txn
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    ),
  )
}
