import { WalletTier } from '@prisma/client'
import { prisma } from '../db'

/** Current effective limit (sen) for a tier + type, or null if unset. */
export async function getLimit(tier: WalletTier, limitType: string, currency = 'MYR'): Promise<bigint | null> {
  const now = new Date()
  const row = await prisma.tierLimit.findFirst({
    where: {
      tier,
      limitType,
      currency,
      effectiveFrom: { lte: now },
      OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }],
    },
    orderBy: { effectiveFrom: 'desc' },
  })
  return row?.amount ?? null
}

/** Throws if crediting `incoming` sen would push the wallet over its tier MAX_BALANCE. */
export async function assertWithinMaxBalance(tier: WalletTier, currentBalance: bigint, incoming: bigint): Promise<void> {
  const max = await getLimit(tier, 'MAX_BALANCE')
  if (max !== null && currentBalance + incoming > max) {
    throw new WalletLimitError(`This would exceed your ${tier} wallet limit. Upgrade to hold more.`)
  }
}

export class WalletLimitError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'WalletLimitError'
  }
}
