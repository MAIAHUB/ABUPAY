import { prisma } from '@/lib/db'
import { PageHeader } from '@/components/admin/PageHeader'
import { KycClient, type KycRow } from './KycClient'

export const dynamic = 'force-dynamic'

const FILTERS = ['IN_REVIEW', 'APPROVED', 'REJECTED', 'UNVERIFIED', 'ALL'] as const

export default async function KycPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const sp = await searchParams
  const status = (FILTERS as readonly string[]).includes(sp.status ?? '') ? sp.status! : 'IN_REVIEW'

  const profiles = await prisma.kycProfile.findMany({
    where: status === 'ALL' ? {} : { status: status as never },
    orderBy: { updatedAt: 'desc' },
    take: 200,
    include: { user: { select: { phoneE164: true, name: true } } },
  })

  const rows: KycRow[] = profiles.map((p) => ({
    id: p.id,
    phone: p.user.phoneE164,
    name: p.fullName ?? p.user.name ?? null,
    status: p.status,
    nationality: p.nationality ?? null,
    dateOfBirth: p.dateOfBirth ? p.dateOfBirth.toISOString().slice(0, 10) : null,
    idType: p.idType ?? null,
    livenessScore: p.livenessScore,
    faceMatchScore: p.faceMatchScore,
    rejectionReason: p.rejectionReason ?? null,
    updatedAt: p.updatedAt.toISOString(),
  }))

  return (
    <div>
      <PageHeader eyebrow="Compliance" title="KYC review" description="Monitor and override identity verification. Approve, reject, or revoke." />
      <KycClient rows={rows} activeStatus={status} filters={[...FILTERS]} />
    </div>
  )
}
