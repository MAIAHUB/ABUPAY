'use client'

import { DataTable, type Column } from '@/components/admin/DataTable'
import { StatusBadge } from '@/components/admin/StatusBadge'

export interface AuditRow {
  id: string
  actorType: string
  actorId: string
  action: string
  entity: string
  createdAt: string
}

export function AuditTable({ rows }: { rows: AuditRow[] }) {
  const columns: Column<AuditRow>[] = [
    { key: 'createdAt', header: 'When' },
    { key: 'actorType', header: 'Actor', render: (r) => <StatusBadge label={r.actorType} tone={r.actorType === 'ADMIN' ? 'info' : 'neutral'} /> },
    { key: 'action', header: 'Action', render: (r) => <span className="font-medium text-gray-900">{r.action}</span> },
    { key: 'entity', header: 'Entity', render: (r) => <span className="font-mono text-xs text-gray-500">{r.entity}</span> },
    { key: 'actorId', header: 'Actor ID', render: (r) => <span className="font-mono text-xs text-gray-400">{r.actorId}</span> },
  ]
  return <DataTable columns={columns} data={rows} searchable searchPlaceholder="Search action / entity / actor…" emptyMessage="No audit entries" />
}
