import { prisma } from '@/lib/db'
import { reconcile } from '@/lib/ledger/balance'

/** Operator dashboard metrics: ledger reconciliation + key counts. */
export async function getDashboardMetrics() {
  const startOfDay = new Date()
  startOfDay.setHours(0, 0, 0, 0)

  const [recon, users, kycInReview, amlQueue, flaggedUsers, failedToday, txToday, salaryActive] = await Promise.all([
    reconcile('MYR'),
    prisma.user.count(),
    prisma.kycProfile.count({ where: { status: 'IN_REVIEW' } }),
    prisma.remittance.count({ where: { status: 'COMPLIANCE_REVIEW' } }),
    prisma.user.count({ where: { status: { in: ['LOCKED', 'SUSPENDED'] } } }),
    prisma.transaction.count({ where: { status: 'FAILED', createdAt: { gte: startOfDay } } }),
    prisma.transaction.count({ where: { createdAt: { gte: startOfDay } } }),
    prisma.salaryBatch.count({ where: { status: { in: ['DRAFT', 'PROCESSING', 'PARTIALLY_FAILED'] } } }),
  ])

  return { recon, users, kycInReview, amlQueue, flaggedUsers, failedToday, txToday, salaryActive }
}
