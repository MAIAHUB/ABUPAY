'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import { DataTable, type Column } from '@/components/admin/DataTable'
import { StatusBadge } from '@/components/admin/StatusBadge'
import { Modal } from '@/components/admin/Modal'
import { tone } from '@/lib/admin/status-tone'
import { approveKyc, rejectKyc, revokeKyc } from '@/lib/admin/kyc'

export interface KycRow {
  id: string
  phone: string
  name: string | null
  status: string
  nationality: string | null
  dateOfBirth: string | null
  idType: string | null
  livenessScore: number | null
  faceMatchScore: number | null
  rejectionReason: string | null
  updatedAt: string
}

function pct(n: number | null): string {
  return n == null ? '—' : `${Math.round(n * 100)}%`
}

export function KycClient({ rows, activeStatus, filters }: { rows: KycRow[]; activeStatus: string; filters: string[] }) {
  const router = useRouter()
  const [selected, setSelected] = useState<KycRow | null>(null)
  const [reason, setReason] = useState('')
  const [pending, startTransition] = useTransition()

  function run(action: () => Promise<{ ok: boolean; error?: string }>, okMsg: string) {
    startTransition(async () => {
      const res = await action()
      if (!res.ok) {
        toast.error(res.error || 'Failed')
        return
      }
      toast.success(okMsg)
      setSelected(null)
      setReason('')
      router.refresh()
    })
  }

  const columns: Column<KycRow>[] = [
    { key: 'name', header: 'Name', render: (r) => r.name ?? <span className="text-gray-400">—</span> },
    { key: 'phone', header: 'Phone' },
    { key: 'nationality', header: 'Nationality', render: (r) => r.nationality ?? '—' },
    { key: 'liveness', header: 'Liveness', render: (r) => pct(r.livenessScore) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge label={r.status} tone={tone(r.status)} /> },
    { key: 'actions', header: '', render: (r) => <button className="btn btn-sm btn-outline" onClick={() => { setSelected(r); setReason('') }}>Review</button> },
  ]

  return (
    <>
      <div className="flex flex-wrap gap-2 mb-4">
        {filters.map((f) => (
          <Link key={f} href={`/admin/kyc?status=${f}`} className={`btn btn-sm ${f === activeStatus ? 'btn-primary' : 'btn-outline'}`}>
            {f.replace('_', ' ')}
          </Link>
        ))}
      </div>

      <DataTable columns={columns} data={rows} searchable searchPlaceholder="Search name / phone…" emptyMessage="No KYC profiles" />

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="KYC review">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Field label="Name" value={selected.name} />
              <Field label="Phone" value={selected.phone} />
              <Field label="Nationality" value={selected.nationality} />
              <Field label="Date of birth" value={selected.dateOfBirth} />
              <Field label="ID type" value={selected.idType} />
              <Field label="Status" value={selected.status} />
              <Field label="Liveness score" value={pct(selected.livenessScore)} />
              <Field label="Face-match score" value={pct(selected.faceMatchScore)} />
            </div>
            {selected.rejectionReason && <p className="text-sm text-red-600">Reason: {selected.rejectionReason}</p>}

            <label className="block">
              <span className="section-label">Reason (for reject / revoke)</span>
              <input className="input mt-1" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. document mismatch" />
            </label>

            <div className="flex flex-wrap gap-2">
              <button className="btn btn-primary" disabled={pending} onClick={() => run(() => approveKyc(selected.id), 'Approved')}>
                {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Approve'}
              </button>
              <button className="btn btn-outline" disabled={pending} onClick={() => run(() => rejectKyc(selected.id, reason), 'Rejected')}>Reject</button>
              <button className="btn btn-danger" disabled={pending} onClick={() => run(() => revokeKyc(selected.id, reason), 'Revoked')}>Revoke</button>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-xs text-gray-500">{label}</p>
      <p className="font-medium text-gray-900">{value ?? '—'}</p>
    </div>
  )
}
