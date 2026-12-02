import { prisma } from './db'

export interface DuitNowIdDTO {
  id: string
  proxyType: string
  proxyValue: string
  isPrimary: boolean
}

/** List a user's registered DuitNow IDs, primary first then oldest. */
export async function getDuitNowIds(userId: string): Promise<DuitNowIdDTO[]> {
  const ids = await prisma.duitNowId.findMany({
    where: { userId },
    orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
  })
  return ids.map((d) => ({ id: d.id, proxyType: d.proxyType, proxyValue: d.proxyValue, isPrimary: d.isPrimary }))
}
