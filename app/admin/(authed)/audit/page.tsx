import { prisma } from '@/lib/db'
import { PageHeader } from '@/components/admin/PageHeader'
import { AuditTable, type AuditRow } from './AuditTable'

export const dynamic = 'force-dynamic'

export default async function AuditPage() {
  const logs = await prisma.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 300 })
  const rows: AuditRow[] = logs.map((l) => ({
    id: l.id,
    actorType: l.actorType,
    actorId: l.actorId ?? '—',
    action: l.action,
    entity: [l.entityType, l.entityId].filter(Boolean).join(':') || '—',
    createdAt: l.createdAt.toISOString().slice(0, 16).replace('T', ' '),
  }))

  return (
    <div>
      <PageHeader eyebrow="Operations" title="Audit log" description="Every privileged action, with actor and timestamp." />
      <AuditTable rows={rows} />
    </div>
  )
}
