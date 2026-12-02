import { cache } from 'react'
import { prisma } from '../db'
import { getSession } from './session'

/**
 * Resolve the current authenticated user with wallet + KYC context, or null.
 * Wrapped in React cache() so the layout and page share a single query per request.
 * Balance uses the wallet account's cached read-model (single indexed read, maintained by postBalanced).
 */
export const getViewer = cache(async () => {
  const session = await getSession()
  if (!session) return null

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    include: { wallet: { include: { ledgerAccount: true } }, kycProfile: true },
  })
  if (!user || user.status === 'SUSPENDED') return null

  const balance = user.wallet?.ledgerAccount?.balanceCached ?? 0n

  return {
    id: user.id,
    phoneE164: user.phoneE164,
    name: user.name,
    email: user.email,
    preferredLanguage: user.preferredLanguage,
    hasPin: !!user.pinHash,
    pinlessEnabled: user.pinlessEnabled,
    pinlessThreshold: user.pinlessThreshold.toString(),
    deviceId: session.deviceId,
    wallet: user.wallet
      ? { id: user.wallet.id, tier: user.wallet.tier, status: user.wallet.status, currency: user.wallet.currency }
      : null,
    balance,
    kycStatus: user.kycProfile?.status ?? 'UNVERIFIED',
  }
})

export type Viewer = NonNullable<Awaited<ReturnType<typeof getViewer>>>
