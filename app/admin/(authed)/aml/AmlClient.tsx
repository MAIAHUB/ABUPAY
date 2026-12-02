'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import { DataTable, type Column } from '@/components/admin/DataTable'
import { Modal } from '@/components/admin/Modal'
import { approveRemittance, rejectRemittance } from '@/lib/admin/aml'

export interface AmlRow {
  id: string
  reference: string
  phone: string
  beneficiary: string
  corridor: string
  sendAmount: string
  fee: string
  purpose: string | null
  sourceOfFunds: string | null
  createdAt: string
}

export function AmlClient({ rows }: { rows: AmlRow[] }) {
  const router = useRouter()
  const [selected, setSelected] = useState<AmlRow | null>(null)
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

  const columns: Column<AmlRow>[] = [
    { key: 'reference', header: 'Reference', render: (r) => <span className="font-mono text-xs">{r.reference}</span> },
    { key: 'phone', header: 'Sender' },
    { key: 'beneficiary', header: 'Beneficiary' },
    { key: 'corridor', header: 'Corridor' },
    { key: 'sendAmount', header: 'Amount', className: 'tabular-nums' },
    { key: 'createdAt', header: 'Submitted' },
    { key: 'actions', header: '', render: (r) => <button className="btn btn-sm btn-outline" onClick={() => { setSelected(r); setReason('') }}>Review</button> },
  ]

  return (
    <>
      <DataTable columns={columns} data={rows} searchable searchPlaceholder="Search reference / sender / beneficiary…" emptyMessage="No remittances awaiting review" />

      <Modal isOpen={!!selected} onClose={() => setSelected(null)} title="Remittance review">
        {selected && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <Field label="Reference" value={selected.reference} />
              <Field label="Sender" value={selected.phone} />
              <Field label="Beneficiary" value={selected.beneficiary} />
              <Field label="Corridor" value={selected.corridor} />
              <Field label="Send amount" value={selected.sendAmount} />
              <Field label="Fee" value={selected.fee} />
              <Field label="Purpose" value={selected.purpose} />
              <Field label="Source of funds" value={selected.sourceOfFunds} />
            </div>

            <label className="block">
              <span className="section-label">Reason (for reject)</span>
              <input className="input mt-1" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. source of funds unclear" />
            </label>

            <div className="flex gap-2">
              <button className="btn btn-primary" disabled={pending} onClick={() => run(() => approveRemittance(selected.id), 'Approved — funds released')}>
                {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Approve & release'}
              </button>
              <button className="btn btn-danger" disabled={pending} onClick={() => run(() => rejectRemittance(selected.id, reason), 'Rejected — refunded')}>Reject & refund</button>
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
