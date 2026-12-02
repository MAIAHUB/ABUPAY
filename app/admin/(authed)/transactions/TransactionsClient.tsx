'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Loader2, Plus } from 'lucide-react'
import { DataTable, type Column } from '@/components/admin/DataTable'
import { StatusBadge } from '@/components/admin/StatusBadge'
import { Modal } from '@/components/admin/Modal'
import { tone } from '@/lib/admin/status-tone'
import { postAdjustment } from '@/lib/admin/ledger'

export interface TxnRow {
  id: string
  reference: string
  type: string
  status: string
  amount: string
  description: string | null
  createdAt: string
}

export function TransactionsClient({ rows, canAdjust }: { rows: TxnRow[]; canAdjust: boolean }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [phone, setPhone] = useState('')
  const [direction, setDirection] = useState<'CREDIT' | 'DEBIT'>('CREDIT')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [pending, startTransition] = useTransition()

  function submit() {
    startTransition(async () => {
      const res = await postAdjustment({ phone, direction, amount, reason })
      if (!res.ok) {
        toast.error(res.error || 'Failed')
        return
      }
      toast.success('Adjustment posted')
      setOpen(false)
      setPhone(''); setAmount(''); setReason('')
      router.refresh()
    })
  }

  const columns: Column<TxnRow>[] = [
    { key: 'reference', header: 'Reference', render: (r) => <span className="font-mono text-xs">{r.reference}</span> },
    { key: 'type', header: 'Type' },
    { key: 'amount', header: 'Amount', className: 'tabular-nums' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge label={r.status} tone={tone(r.status)} /> },
    { key: 'description', header: 'Description', render: (r) => <span className="text-gray-500">{r.description ?? '—'}</span> },
    { key: 'createdAt', header: 'When' },
  ]

  return (
    <>
      {canAdjust && (
        <div className="flex justify-end mb-4">
          <button className="btn btn-primary btn-sm" onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Manual adjustment</button>
        </div>
      )}

      <DataTable columns={columns} data={rows} searchable searchPlaceholder="Search reference / type / description…" emptyMessage="No transactions" />

      <Modal isOpen={open} onClose={() => setOpen(false)} title="Manual adjustment">
        <div className="space-y-3">
          <p className="text-sm text-gray-500">Credit or debit a wallet against the SUSPENSE account (refunds / corrections). This is recorded in the audit log.</p>
          <label className="block">
            <span className="section-label">User phone</span>
            <input className="input mt-1" inputMode="tel" placeholder="012-345 6789" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="section-label">Direction</span>
              <select className="input mt-1" value={direction} onChange={(e) => setDirection(e.target.value as 'CREDIT' | 'DEBIT')}>
                <option value="CREDIT">Credit (add to wallet)</option>
                <option value="DEBIT">Debit (remove from wallet)</option>
              </select>
            </label>
            <label className="block">
              <span className="section-label">Amount (RM)</span>
              <input className="input mt-1" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
            </label>
          </div>
          <label className="block">
            <span className="section-label">Reason</span>
            <input className="input mt-1" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. goodwill refund for failed reload" />
          </label>
          <button className="btn btn-primary btn-lg w-full" disabled={pending} onClick={submit}>
            {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Post adjustment'}
          </button>
        </div>
      </Modal>
    </>
  )
}
