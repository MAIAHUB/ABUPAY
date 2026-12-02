import { WalletTier, AccountOwnerType, AdminRole } from '@prisma/client'
import { prisma } from '../lib/db'
import { ensureSystemAccounts, ensureUserWallet, SYSTEM_ACCOUNT_TYPES } from '../lib/ledger/accounts'
import { hashPassword } from '../lib/admin/passwords'

// Placeholder e-money ceilings (sen) — CONFIRM against current BNM e-money policy before launch.
const TIER_LIMITS = [
  { tier: WalletTier.BASIC, limitType: 'MAX_BALANCE', amount: 150_000n }, // RM1,500
  { tier: WalletTier.BASIC, limitType: 'DAILY_OUT', amount: 100_000n }, // RM1,000
  { tier: WalletTier.STANDARD, limitType: 'MAX_BALANCE', amount: 1_000_000n }, // RM10,000 (per spec)
  { tier: WalletTier.STANDARD, limitType: 'DAILY_OUT', amount: 500_000n }, // RM5,000
  { tier: WalletTier.STANDARD, limitType: 'ANNUAL_REMITTANCE', amount: 6_000_000n }, // RM60,000
]

/**
 * Seed the first SUPER_ADMIN from env (idempotent). Runs on every boot BEFORE the fast-path
 * return so the admin exists even on restarts. Never overwrites an existing admin's password.
 */
async function ensureSeedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const password = process.env.ADMIN_PASSWORD
  if (!email || !password) return
  const existing = await prisma.adminUser.findUnique({ where: { email } })
  if (existing) return // don't clobber a rotated password
  await prisma.adminUser.create({
    data: {
      email,
      passwordHash: await hashPassword(password),
      name: 'Super Admin',
      role: AdminRole.SUPER_ADMIN,
      mustResetPassword: true,
    },
  })
  console.log(`✓ Seeded SUPER_ADMIN: ${email}`)
}

// Demo recipients for Aleey's account: ensure each is a registered user with a wallet (so a
// send-by-phone is actually credited), then add them as Aleey's saved DuitNow recipients.
// Idempotent; runs before the fast-path so it survives restarts.
const ALEEY_PHONE = '+60172619145'
const DEMO_RECIPIENTS = [
  { name: 'Nabil Nahar', phone: '+60147891497' },
  { name: 'Ikhwan Mat Razak', phone: '+60149309413' },
  { name: 'Hanif Gaus', phone: '+60192337298' },
  { name: 'Ashraf Affendi', phone: '+60173790139' },
]

async function ensureDemoRecipients() {
  for (const r of DEMO_RECIPIENTS) {
    const user = await prisma.user.upsert({
      where: { phoneE164: r.phone },
      update: { name: r.name },
      create: { phoneE164: r.phone, name: r.name },
    })
    await ensureUserWallet(user.id, 'MYR')
  }
  const aleey = await prisma.user.findUnique({ where: { phoneE164: ALEEY_PHONE } })
  if (!aleey) return // Aleey hasn't registered on this DB yet — skip wiring favourites.
  for (const r of DEMO_RECIPIENTS) {
    const exists = await prisma.duitNowFavourite.findFirst({ where: { userId: aleey.id, proxyValue: r.phone } })
    if (exists) {
      if (exists.nickname !== r.name) await prisma.duitNowFavourite.update({ where: { id: exists.id }, data: { nickname: r.name } })
    } else {
      await prisma.duitNowFavourite.create({
        data: { userId: aleey.id, nickname: r.name, proxyType: 'MOBILE', proxyValue: r.phone },
      })
    }
  }
  console.log(`✓ Ensured ${DEMO_RECIPIENTS.length} demo recipients + Aleey's saved list`)
}

async function main() {
  await ensureSeedAdmin()
  await ensureDemoRecipients()

  // Fast path for container restarts: if the system accounts + tier limits are already in
  // place, there's nothing to do. Skips the idempotent upserts on every boot (in production,
  // where there's also no demo user to create).
  if (process.env.NODE_ENV === 'production') {
    const [systemCount, limitCount] = await Promise.all([
      prisma.ledgerAccount.count({ where: { ownerType: AccountOwnerType.SYSTEM } }),
      prisma.tierLimit.count(),
    ])
    if (systemCount >= SYSTEM_ACCOUNT_TYPES.length && limitCount > 0) {
      console.log('✓ System accounts + tier limits already present — skipping seed')
      return
    }
  }

  // REQUIRED in every environment (incl. production): system ledger accounts that all
  // money movement references. Idempotent — safe to run on every deploy.
  await ensureSystemAccounts('MYR')
  console.log('✓ System ledger accounts (MYR) ensured')

  // Tier limits (seed once). Idempotent.
  if ((await prisma.tierLimit.count()) === 0) {
    await prisma.tierLimit.createMany({ data: TIER_LIMITS })
    console.log(`✓ Seeded ${TIER_LIMITS.length} tier limits`)
  }

  // Demo user — DEV ONLY. Never create a fake account in production.
  if (process.env.NODE_ENV !== 'production') {
    const phone = '+60123456789'
    const user = await prisma.user.upsert({
      where: { phoneE164: phone },
      update: {},
      create: { phoneE164: phone, name: 'Demo Worker' },
    })
    const wallet = await ensureUserWallet(user.id, 'MYR')
    console.log(`✓ Demo user: ${phone}  wallet=${wallet.id}  tier=${wallet.tier}`)
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e)
    await prisma.$disconnect()
    process.exit(1)
  })
