import { prisma } from './db'

/** Award (or redeem, if negative) loyalty points. No-op for zero. */
export async function awardPoints(userId: string, points: number, reason: string): Promise<void> {
  if (!points) return
  await prisma.pointsTxn.create({ data: { userId, points, reason } })
}

export async function getPoints(userId: string) {
  const [agg, txns] = await Promise.all([
    prisma.pointsTxn.aggregate({ where: { userId }, _sum: { points: true } }),
    prisma.pointsTxn.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 30 }),
  ])
  return {
    balance: agg._sum.points ?? 0,
    history: txns.map((t) => ({ id: t.id, points: t.points, reason: t.reason, createdAt: t.createdAt.toISOString() })),
  }
}
