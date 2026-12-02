import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
import { prisma } from '@/lib/db'
import { getActivities } from '@/lib/wallet/operations'
import { formatMYR } from '@/lib/money'
import { PageHeader } from '@/components/admin/PageHeader'
import { StatusBadge } from '@/components/admin/StatusBadge'
import { tone } from '@/lib/admin/status-tone'
import { UserActions, DeviceActions } from './UserActions'

export const dynamic = 'force-dynamic'

export default async function UserDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      wallet: { include: { ledgerAccount: { select: { balanceCached: true } } } },
      kycProfile: true,
      devices: { orderBy: { lastSeenAt: 'desc' } },
    },
  })
  if (!user) notFound()

  const activities = await getActivities(user.id, 10)
  const balance = user.wallet?.ledgerAccount?.balanceCached ?? 0n

  return (
    <div>
      <Link href="/admin/users" className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-700 mb-3"><ChevronLeft className="w-4 h-4" /> Users</Link>
      <PageHeader
        eyebrow="User"
        title={user.name ?? user.phoneE164}
        description={user.phoneE164}
        action={<UserActions userId={user.id} status={user.status} />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Account</h2>
          <dl className="space-y-2 text-sm">
            <Row label="Status"><StatusBadge label={user.status} tone={tone(user.status)} /></Row>
            <Row label="Wallet tier"><StatusBadge label={user.wallet?.tier ?? '—'} tone={tone(user.wallet?.tier)} /></Row>
            <Row label="Wallet status"><StatusBadge label={user.wallet?.status ?? '—'} tone={tone(user.wallet?.status)} /></Row>
            <Row label="KYC"><StatusBadge label={user.kycProfile?.status ?? 'UNVERIFIED'} tone={tone(user.kycProfile?.status)} /></Row>
            <Row label="Email">{user.email ?? '—'}</Row>
          </dl>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Wallet</h2>
          <p className="text-xs text-gray-500">Balance</p>
          <p className="text-2xl font-semibold text-gray-900 tabular-nums">{formatMYR(balance)}</p>
        </div>

        <div className="card">
          <h2 className="font-semibold text-gray-900 mb-3">Devices</h2>
          {user.devices.length === 0 ? (
            <p className="text-sm text-gray-400">No devices</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {user.devices.map((d) => (
                <li key={d.id} className="flex items-center justify-between gap-2">
                  <span className="min-w-0 truncate">{d.label ?? d.platform ?? 'Device'} <span className="text-gray-400">· {d.status}</span></span>
                  {d.status !== 'REVOKED' && <DeviceActions deviceId={d.id} userId={user.id} />}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="card mt-4">
        <h2 className="font-semibold text-gray-900 mb-3">Recent activity</h2>
        {activities.length === 0 ? (
          <p className="text-sm text-gray-400">No activity</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-sm">
            {activities.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-2">
                <span>{a.description ?? a.type}</span>
                <span className={`tabular-nums font-medium ${a.direction === 'CREDIT' ? 'text-green-600' : 'text-gray-900'}`}>
                  {a.direction === 'CREDIT' ? '+' : '−'}{formatMYR(BigInt(a.amount))}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium text-gray-900">{children}</dd>
    </div>
  )
}
