import { prisma } from '@/lib/db'
import { formatMYR } from '@/lib/money'
import { PageHeader } from '@/components/admin/PageHeader'
import { AmlClient, type AmlRow } from './AmlClient'

export const dynamic = 'force-dynamic'

export default async function AmlPage() {
  const rems = await prisma.remittance.findMany({
    where: { status: 'COMPLIANCE_REVIEW' },
    orderBy: { createdAt: 'asc' },
    take: 200,
    include: { beneficiary: { select: { fullName: true, country: true } } },
  })
  const senders = await prisma.user.findMany({ where: { id: { in: rems.map((r) => r.userId) } }, select: { id: true, phoneE164: true } })
  const phoneById = new Map(senders.map((u) => [u.id, u.phoneE164]))

  const rows: AmlRow[] = rems.map((r) => ({
    id: r.id,
    reference: r.reference,
    phone: phoneById.get(r.userId) ?? '—',
    beneficiary: r.beneficiary.fullName,
    corridor: r.corridor,
    sendAmount: formatMYR(r.sendAmount),
    fee: formatMYR(r.fee),
    purpose: r.purpose ?? null,
    sourceOfFunds: r.sourceOfFunds ?? null,
    createdAt: r.createdAt.toISOString().slice(0, 16).replace('T', ' '),
  }))

  return (
    <div>
      <PageHeader eyebrow="Compliance" title="AML / Remittance review" description="High-value remittances held for compliance. Approve to release funds, or reject to refund." />
      <AmlClient rows={rows} />
    </div>
  )
}
