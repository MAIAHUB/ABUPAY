import Link from 'next/link'
import { ShieldCheck, Globe, Users, AlertTriangle, Banknote, CheckCircle2, XCircle } from 'lucide-react'
import { getDashboardMetrics } from '@/lib/admin/metrics'
import { formatMYR } from '@/lib/money'
import { PageHeader } from '@/components/admin/PageHeader'

export const dynamic = 'force-dynamic'

export default async function AdminDashboard() {
  const m = await getDashboardMetrics()

  return (
    <div>
      <PageHeader eyebrow="Overview" title="Dashboard" description="Ledger health and operational queues at a glance." />

      {/* Ledger reconciliation */}
      <section className="card mb-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-gray-900">Ledger reconciliation (MYR)</h2>
          <span className={`badge ${m.recon.balanced ? 'badge-success' : 'badge-error'}`}>
            {m.recon.balanced ? <><CheckCircle2 className="w-3.5 h-3.5" /> Balanced</> : <><XCircle className="w-3.5 h-3.5" /> Out of balance</>}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <Stat label="Customer e-money" value={formatMYR(m.recon.customerMoney)} />
          <Stat label="Float (backing)" value={formatMYR(m.recon.float)} />
          <Stat label="Debit-normal total" value={formatMYR(m.recon.debitNormalTotal)} />
          <Stat label="Credit-normal total" value={formatMYR(m.recon.creditNormalTotal)} />
        </div>
      </section>

      {/* Queues + counts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <MetricCard href="/admin/kyc" icon={<ShieldCheck className="w-5 h-5" />} label="KYC in review" value={m.kycInReview} tone={m.kycInReview > 0 ? 'amber' : 'gray'} />
        <MetricCard href="/admin/aml" icon={<Globe className="w-5 h-5" />} label="AML / remittance queue" value={m.amlQueue} tone={m.amlQueue > 0 ? 'amber' : 'gray'} />
        <MetricCard href="/admin/users" icon={<Users className="w-5 h-5" />} label="Total users" value={m.users} tone="gray" />
        <MetricCard href="/admin/users" icon={<AlertTriangle className="w-5 h-5" />} label="Locked / suspended" value={m.flaggedUsers} tone={m.flaggedUsers > 0 ? 'red' : 'gray'} />
        <MetricCard href="/admin/transactions" icon={<XCircle className="w-5 h-5" />} label="Failed txns today" value={m.failedToday} tone={m.failedToday > 0 ? 'red' : 'gray'} />
        <MetricCard href="/admin/salary" icon={<Banknote className="w-5 h-5" />} label="Active salary batches" value={m.salaryActive} tone="gray" />
      </div>
      <p className="text-xs text-gray-400 mt-4">Transactions today: {m.txToday}</p>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="text-lg font-semibold text-gray-900 tabular-nums">{value}</p>
    </div>
  )
}

const TONES = { gray: 'bg-gray-100 text-gray-600', amber: 'bg-amber-100 text-amber-700', red: 'bg-red-100 text-red-700' } as const

function MetricCard({ href, icon, label, value, tone }: { href: string; icon: React.ReactNode; label: string; value: number; tone: keyof typeof TONES }) {
  return (
    <Link href={href} className="card flex items-center gap-4 hover:shadow-md transition-all">
      <span className={`grid place-items-center w-11 h-11 rounded-xl ${TONES[tone]}`}>{icon}</span>
      <div>
        <p className="text-2xl font-semibold text-gray-900 tabular-nums">{value}</p>
        <p className="text-sm text-gray-500">{label}</p>
      </div>
    </Link>
  )
}
