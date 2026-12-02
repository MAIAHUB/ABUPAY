import { prisma } from '@/lib/db'
import { formatMYR } from '@/lib/money'
import { PageHeader } from '@/components/admin/PageHeader'
import { TierLimitsClient, type LimitRow } from './TierLimitsClient'

export const dynamic = 'force-dynamic'

export default async function TierLimitsPage() {
  const now = new Date()
  const rows = await prisma.tierLimit.findMany({
    where: { effectiveFrom: { lte: now }, OR: [{ effectiveTo: null }, { effectiveTo: { gt: now } }] },
    orderBy: [{ tier: 'asc' }, { limitType: 'asc' }],
  })

  const limits: LimitRow[] = rows.map((r) => ({
    tier: r.tier,
    limitType: r.limitType,
    amount: formatMYR(r.amount),
    amountRM: (Number(r.amount) / 100).toString(),
    currency: r.currency,
  }))

  return (
    <div>
      <PageHeader eyebrow="Settings" title="Tier limits" description="Compliance ceilings per wallet tier. Edits are effective-dated; history is preserved." />
      <TierLimitsClient limits={limits} />
    </div>
  )
}
