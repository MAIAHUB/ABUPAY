import { prisma } from '@/lib/db'
import { formatMYR } from '@/lib/money'
import { PageHeader } from '@/components/admin/PageHeader'
import { StatusBadge } from '@/components/admin/StatusBadge'
import { tone } from '@/lib/admin/status-tone'
import { SalaryForms } from './SalaryForms'

export const dynamic = 'force-dynamic'

export default async function SalaryPage() {
  const batches = await prisma.salaryBatch.findMany({
    orderBy: { createdAt: 'desc' },
    take: 50,
    include: { employer: { select: { name: true } } },
  })

  return (
    <div>
      <PageHeader eyebrow="Operations" title="Salary disbursement" description="Pay workers individually or upload a batch. Matched workers are credited instantly." />

      <SalaryForms />

      <div className="card mt-6">
        <h2 className="font-semibold text-gray-900 mb-3">Recent batches</h2>
        {batches.length === 0 ? (
          <p className="text-sm text-gray-400">No batches yet.</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="table">
              <thead><tr><th>Reference</th><th>Employer</th><th>Workers</th><th>Total</th><th>Status</th><th>When</th></tr></thead>
              <tbody>
                {batches.map((b) => (
                  <tr key={b.id}>
                    <td className="font-mono text-xs">{b.reference}</td>
                    <td>{b.employer.name}</td>
                    <td>{b.employeeCount}</td>
                    <td className="tabular-nums">{formatMYR(b.totalAmount)}</td>
                    <td><StatusBadge label={b.status} tone={tone(b.status)} /></td>
                    <td>{b.createdAt.toISOString().slice(0, 16).replace('T', ' ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
