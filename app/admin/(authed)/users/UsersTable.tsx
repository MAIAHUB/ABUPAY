'use client'

import { useRouter } from 'next/navigation'
import { DataTable, type Column } from '@/components/admin/DataTable'
import { StatusBadge } from '@/components/admin/StatusBadge'
import { tone } from '@/lib/admin/status-tone'

export interface UserRow {
  id: string
  phone: string
  name: string | null
  status: string
  tier: string
  walletStatus: string
  kyc: string
  joined: string
}

export function UsersTable({ rows }: { rows: UserRow[] }) {
  const router = useRouter()
  const columns: Column<UserRow>[] = [
    { key: 'phone', header: 'Phone' },
    { key: 'name', header: 'Name', render: (r) => r.name ?? <span className="text-gray-400">—</span> },
    { key: 'tier', header: 'Tier', render: (r) => <StatusBadge label={r.tier} tone={tone(r.tier)} /> },
    { key: 'kyc', header: 'KYC', render: (r) => <StatusBadge label={r.kyc} tone={tone(r.kyc)} /> },
    { key: 'status', header: 'Account', render: (r) => <StatusBadge label={r.status} tone={tone(r.status)} /> },
    { key: 'joined', header: 'Joined' },
    { key: 'actions', header: '', render: (r) => <button className="btn btn-sm btn-outline" onClick={() => router.push(`/admin/users/${r.id}`)}>View</button> },
  ]

  return <DataTable columns={columns} data={rows} searchable searchPlaceholder="Search phone / name…" emptyMessage="No users" />
}
