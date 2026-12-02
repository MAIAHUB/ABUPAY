import { test, beforeEach, after } from 'node:test'
import assert from 'node:assert/strict'
import { LedgerSide, LedgerAccountType, TransactionType } from '@prisma/client'
import { prisma } from '../lib/db'
import {
  postBalanced,
  LedgerError,
  systemAccountId,
  derivedBalance,
  walletBalance,
  reconcile,
  reference,
} from '../lib/ledger'
import { resetDb, makeUser } from './helpers'

beforeEach(async () => {
  await resetDb()
})

after(async () => {
  await prisma.$disconnect()
})

/** A reload: debit the float (asset up), credit the user's wallet (liability up). */
async function reload(userLedgerAccountId: string, sen: bigint, key: string) {
  const float = await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT)
  return postBalanced({
    type: TransactionType.RELOAD,
    reference: reference(),
    idempotencyKey: key,
    amount: sen,
    postings: [
      { ledgerAccountId: float, direction: LedgerSide.DEBIT, amount: sen },
      { ledgerAccountId: userLedgerAccountId, direction: LedgerSide.CREDIT, amount: sen },
    ],
  })
}

test('reload credits the wallet and debits the float; reconciliation holds', async () => {
  const u = await makeUser()
  await reload(u.ledgerAccountId, 10_000n, 'reload-1') // RM100.00

  assert.equal(await walletBalance(u.userId), 10_000n)
  const float = await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT)
  assert.equal(await derivedBalance(float), 10_000n)

  const r = await reconcile('MYR')
  assert.equal(r.balanced, true)
  assert.equal(r.customerMoney, 10_000n)
  assert.equal(r.float, 10_000n)
})

test('cached balance equals derived balance after multiple postings', async () => {
  const u = await makeUser()
  await reload(u.ledgerAccountId, 5_000n, 'r-a')
  await reload(u.ledgerAccountId, 2_500n, 'r-b')

  const acct = await prisma.ledgerAccount.findUniqueOrThrow({ where: { id: u.ledgerAccountId } })
  assert.equal(acct.balanceCached, 7_500n)
  assert.equal(await derivedBalance(u.ledgerAccountId), 7_500n)
})

test('rejects unbalanced postings (debits != credits)', async () => {
  const u = await makeUser()
  const float = await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT)
  await assert.rejects(
    postBalanced({
      type: TransactionType.RELOAD,
      reference: reference(),
      idempotencyKey: 'bad-1',
      amount: 100n,
      postings: [
        { ledgerAccountId: float, direction: LedgerSide.DEBIT, amount: 100n },
        { ledgerAccountId: u.ledgerAccountId, direction: LedgerSide.CREDIT, amount: 99n },
      ],
    }),
    LedgerError,
  )
  // Nothing should have been written.
  assert.equal(await prisma.transaction.count(), 0)
  assert.equal(await walletBalance(u.userId), 0n)
})

test('idempotency: replaying the same key does not double-post', async () => {
  const u = await makeUser()
  const a = await reload(u.ledgerAccountId, 3_000n, 'dup-key')
  const b = await reload(u.ledgerAccountId, 3_000n, 'dup-key')

  assert.equal(a.id, b.id)
  assert.equal(await prisma.transaction.count(), 1)
  assert.equal(await prisma.posting.count(), 2)
  assert.equal(await walletBalance(u.userId), 3_000n)
})

test('no-negative: cannot debit a wallet below zero; balance unchanged', async () => {
  const u = await makeUser()
  await reload(u.ledgerAccountId, 1_000n, 'seed-funds')

  const float = await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT)
  await assert.rejects(
    postBalanced({
      type: TransactionType.TRANSFER_OUT,
      reference: reference(),
      idempotencyKey: 'overspend',
      amount: 5_000n,
      postings: [
        { ledgerAccountId: u.ledgerAccountId, direction: LedgerSide.DEBIT, amount: 5_000n },
        { ledgerAccountId: float, direction: LedgerSide.CREDIT, amount: 5_000n },
      ],
    }),
    LedgerError,
  )
  assert.equal(await walletBalance(u.userId), 1_000n)
})

test('reversal: a compensating transaction restores the original balance', async () => {
  const u = await makeUser()
  await reload(u.ledgerAccountId, 4_000n, 'orig')
  assert.equal(await walletBalance(u.userId), 4_000n)

  // Reverse the reload: debit wallet, credit float.
  const float = await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT)
  await postBalanced({
    type: TransactionType.REVERSAL,
    reference: reference('REV'),
    idempotencyKey: 'orig-reversal',
    amount: 4_000n,
    postings: [
      { ledgerAccountId: u.ledgerAccountId, direction: LedgerSide.DEBIT, amount: 4_000n },
      { ledgerAccountId: float, direction: LedgerSide.CREDIT, amount: 4_000n },
    ],
  })

  assert.equal(await walletBalance(u.userId), 0n)
  const r = await reconcile('MYR')
  assert.equal(r.balanced, true)
})

test('concurrent debits cannot overdraw a wallet', async () => {
  const u = await makeUser()
  await reload(u.ledgerAccountId, 1_000n, 'fund-concurrent')
  const float = await systemAccountId(LedgerAccountType.FLOAT_SETTLEMENT)

  // Two concurrent spends of RM10 each against a RM10 balance — only one may succeed.
  const spend = (key: string) =>
    postBalanced({
      type: TransactionType.QR_PAY,
      reference: reference(),
      idempotencyKey: key,
      amount: 1_000n,
      postings: [
        { ledgerAccountId: u.ledgerAccountId, direction: LedgerSide.DEBIT, amount: 1_000n },
        { ledgerAccountId: float, direction: LedgerSide.CREDIT, amount: 1_000n },
      ],
    }).then(
      () => 'ok',
      () => 'fail',
    )

  const results = await Promise.all([spend('c-1'), spend('c-2')])
  const okCount = results.filter((r) => r === 'ok').length

  assert.equal(okCount, 1, 'exactly one concurrent debit should succeed')
  assert.equal(await walletBalance(u.userId), 0n)
})
