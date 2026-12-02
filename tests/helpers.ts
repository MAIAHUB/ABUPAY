import { prisma } from '../lib/db'
import { ensureSystemAccounts, ensureUserWallet } from '../lib/ledger/accounts'

/**
 * Wipe all ledger + identity data and re-seed system accounts.
 * Guard: never run against a production database.
 */
export async function resetDb() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('resetDb() must never run with NODE_ENV=production')
  }
  // Order matters: postings → transactions → wallets → ledger accounts → users.
  await prisma.posting.deleteMany()
  await prisma.transaction.deleteMany()
  await prisma.wallet.deleteMany()
  await prisma.ledgerAccount.deleteMany()
  await prisma.user.deleteMany()
  await ensureSystemAccounts('MYR')
}

let counter = 0
/** Create a fresh user + BASIC wallet. Returns { userId, walletId, ledgerAccountId }. */
export async function makeUser(name = 'Test User') {
  counter += 1
  const user = await prisma.user.create({
    data: { phoneE164: `+601000000${String(counter).padStart(3, '0')}`, name },
  })
  const wallet = await ensureUserWallet(user.id, 'MYR')
  return { userId: user.id, walletId: wallet.id, ledgerAccountId: wallet.ledgerAccountId }
}
