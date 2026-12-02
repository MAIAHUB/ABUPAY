'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Loader2 } from 'lucide-react'
import type { WalletTier } from '@prisma/client'
import { DataTable, type Column } from '@/components/admin/DataTable'
import { Modal } from '@/components/admin/Modal'
import { updateTierLimit } from '@/lib/admin/tier-limits'

export interface LimitRow {
  tier: string
  limitType: string
  amount: string
  amountRM: string
  currency: string
}

export function TierLimitsClient({ limits }: { limits: LimitRow[] }) {
  const router = useRouter()
  const [editing, setEditing] = useState<LimitRow | null>(null)
  const [value, setValue] = useState('')
  const [pending, startTransition] = useTransition()

  function open(row: LimitRow) {
    setEditing(row)
    setValue(row.amountRM)
  }

  function save() {
    if (!editing) return
    startTransition(async () => {
      const res = await updateTierLimit({ tier: editing.tier as WalletTier, limitType: editing.limitType, amount: value, currency: editing.currency })
      if (!res.ok) {
        toast.error(res.error || 'Failed')
        return
      }
      toast.success('Limit updated')
      setEditing(null)
      router.refresh()
    })
  }

  const columns: Column<LimitRow>[] = [
    { key: 'tier', header: 'Tier' },
    { key: 'limitType', header: 'Limit', render: (r) => r.limitType.replace(/_/g, ' ') },
    { key: 'amount', header: 'Amount', className: 'tabular-nums' },
    { key: 'actions', header: '', render: (r) => <button className="btn btn-sm btn-outline" onClick={() => open(r)}>Edit</button> },
  ]

  return (
    <>
      <DataTable columns={columns} data={limits} emptyMessage="No tier limits" pageSize={20} />

      <Modal isOpen={!!editing} onClose={() => setEditing(null)} title="Edit tier limit" size="sm">
        {editing && (
          <div className="space-y-3">
            <p className="text-sm text-gray-500">{editing.tier} · {editing.limitType.replace(/_/g, ' ')}</p>
            <label className="block">
              <span className="section-label">New amount (RM)</span>
              <input className="input mt-1" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.]/g, ''))} autoFocus />
            </label>
            <button className="btn btn-primary btn-lg w-full" disabled={pending} onClick={save}>
              {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
            </button>
          </div>
        )}
      </Modal>
    </>
  )
}
