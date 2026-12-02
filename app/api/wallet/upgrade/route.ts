import { NextResponse } from 'next/server'
import { KycStatus, WalletTier } from '@prisma/client'
import { prisma } from '@/lib/db'
import { getSession } from '@/lib/auth/session'

export const dynamic = 'force-dynamic'

/** Upgrade BASIC → STANDARD. Requires an APPROVED KYC profile. */
export async function POST() {
  const session = await getSession()
  if (!session) return NextResponse.json({ error: 'Not signed in.' }, { status: 401 })

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { wallet: true, kycProfile: true },
  })
  if (!user?.wallet) return NextResponse.json({ error: 'No wallet found.' }, { status: 400 })

  if (user.kycProfile?.status !== KycStatus.APPROVED) {
    return NextResponse.json({ error: 'Identity verification required first.' }, { status: 403 })
  }
  if (user.wallet.tier === WalletTier.STANDARD) {
    return NextResponse.json({ tier: WalletTier.STANDARD })
  }

  await prisma.wallet.update({ where: { id: user.wallet.id }, data: { tier: WalletTier.STANDARD } })
  await prisma.auditLog.create({
    data: {
      actorType: 'USER',
      actorId: user.id,
      action: 'WALLET_UPGRADE',
      entityType: 'Wallet',
      entityId: user.wallet.id,
      before: { tier: WalletTier.BASIC },
      after: { tier: WalletTier.STANDARD },
    },
  })

  return NextResponse.json({ tier: WalletTier.STANDARD })
}
