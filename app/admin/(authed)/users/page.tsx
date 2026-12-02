import { prisma } from '@/lib/db'
import { PageHeader } from '@/components/admin/PageHeader'
import { UsersTable, type UserRow } from './UsersTable'

export const dynamic = 'force-dynamic'

export default async function UsersPage() {
  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    take: 300,
    select: {
      id: true,
      phoneE164: true,
      name: true,
      status: true,
      createdAt: true,
      wallet: { select: { tier: true, status: true } },
      kycProfile: { select: { status: true } },
    },
  })

  const rows: UserRow[] = users.map((u) => ({
    id: u.id,
    phone: u.phoneE164,
    name: u.name ?? null,
    status: u.status,
    tier: u.wallet?.tier ?? '—',
    walletStatus: u.wallet?.status ?? '—',
    kyc: u.kycProfile?.status ?? 'UNVERIFIED',
    joined: u.createdAt.toISOString().slice(0, 10),
  }))

  return (
    <div>
      <PageHeader eyebrow="Operations" title="Users" description="Search and manage customer accounts." />
      <UsersTable rows={rows} />
    </div>
  )
}
