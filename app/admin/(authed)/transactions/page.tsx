import { prisma } from '@/lib/db'
import { formatMYR } from '@/lib/money'
import { getAdmin } from '@/lib/admin/auth'
import { PageHeader } from '@/components/admin/PageHeader'
import { TransactionsClient, type TxnRow } from './TransactionsClient'

export const dynamic = 'force-dynamic'

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<{ status?: string; type?: string }> }) {
  const sp = await searchParams
  const where: Record<string, unknown> = {}
  if (sp.status) where.status = sp.status
  if (sp.type) where.type = sp.type

  const [admin, txns] = await Promise.all([
    getAdmin(),
    prisma.transaction.findMany({ where, orderBy: { createdAt: 'desc' }, take: 200 }),
  ])

  const rows: TxnRow[] = txns.map((t) => ({
    id: t.id,
    reference: t.reference,
    type: t.type,
    status: t.status,
    amount: formatMYR(t.amount),
    description: t.description ?? null,
    createdAt: t.createdAt.toISOString().slice(0, 16).replace('T', ' '),
  }))

  const canAdjust = admin?.role === 'SUPER_ADMIN' || admin?.role === 'COMPLIANCE'

  return (
    <div>
      <PageHeader eyebrow="Operations" title="Transactions" description="Money movement across the ledger." />
      <TransactionsClient rows={rows} canAdjust={canAdjust} />
    </div>
  )
}
