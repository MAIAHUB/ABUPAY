'use client'

import { useCallback, useState } from 'react'
import { Loader2, Plus, Repeat, Play, Pause, Trash2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Modal } from '@/components/app/Modal'
import { BackHeader } from '@/components/app/BackHeader'
import { useNotifications } from '@/components/app/NotificationProvider'
import { formatMYR } from '@/lib/money'
import type { MandateDTO } from '@/lib/wallet/autodebit'

export function AutodebitClient({ initialMandates }: { initialMandates: MandateDTO[] }) {
  const { refresh } = useNotifications()
  const [mandates, setMandates] = useState<MandateDTO[]>(initialMandates)
  const [addOpen, setAddOpen] = useState(false)

  // Re-fetch after a mutation. Initial data is server-rendered, so there is no fetch-on-mount.
  const load = useCallback(async () => {
    const d = await fetch('/api/autodebit', { cache: 'no-store' }).then((r) => r.json())
    setMandates(d.mandates ?? [])
  }, [])

  async function setStatus(id: string, status: string) {
    await fetch(`/api/autodebit/${id}/status`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
    await load()
  }
  async function run(id: string) {
    const res = await fetch(`/api/autodebit/${id}/run`, { method: 'POST' })
    const data = await res.json()
    if (!res.ok) return toast.error(data.error || 'Failed')
    toast.success('Charged'); await refresh(); await load()
  }

  return (
    <div className="max-w-md mx-auto px-5 py-6">
      <BackHeader href="/app/profile" />
      <button className="btn btn-outline w-full mb-4" onClick={() => setAddOpen(true)}><Plus className="w-4 h-4" /> New auto debit</button>

      {mandates.length === 0 ? (
        <div className="card text-center py-10">
          <Repeat className="w-8 h-8 text-primary-500 mx-auto mb-2" />
          <p className="text-sm text-gray-500">Set up recurring payments to billers and subscriptions.</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {mandates.map((m) => (
            <li key={m.id} className="card">
              <div className="flex items-center gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-full bg-primary-50 text-primary-600"><Repeat className="w-4 h-4" /></span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900">{m.billerName}</div>
                  <div className="text-xs text-gray-400">{formatMYR(BigInt(m.maxAmount))} · {m.frequency.toLowerCase()} · next {new Date(m.nextRunAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}</div>
                </div>
                <span className={`badge ${m.status === 'ACTIVE' ? 'badge-success' : m.status === 'PAUSED' ? 'badge-warning' : 'badge-ink'}`}>{m.status}</span>
              </div>
              {m.status !== 'CANCELLED' && (
                <div className="flex gap-2 mt-3">
                  {m.status === 'ACTIVE' ? (
                    <>
                      <button className="btn btn-outline btn-sm flex-1" onClick={() => run(m.id)}><Play className="w-3.5 h-3.5" /> Run now</button>
                      <button className="btn btn-outline btn-sm flex-1" onClick={() => setStatus(m.id, 'PAUSED')}><Pause className="w-3.5 h-3.5" /> Pause</button>
                    </>
                  ) : (
                    <button className="btn btn-outline btn-sm flex-1" onClick={() => setStatus(m.id, 'ACTIVE')}><Play className="w-3.5 h-3.5" /> Resume</button>
                  )}
                  <button className="btn btn-outline btn-sm text-red-600 border-red-200" onClick={() => setStatus(m.id, 'CANCELLED')}><Trash2 className="w-3.5 h-3.5" /></button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      {addOpen && <AddMandateModal onClose={() => setAddOpen(false)} onSaved={async () => { setAddOpen(false); await load() }} />}
    </div>
  )
}

function AddMandateModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [billerName, setBillerName] = useState('')
  const [amount, setAmount] = useState('')
  const [frequency, setFrequency] = useState('MONTHLY')
  const [busy, setBusy] = useState(false)

  async function save() {
    if (billerName.trim().length < 2) return toast.error('Enter the biller name')
    if (!amount || Number(amount) <= 0) return toast.error('Enter an amount')
    setBusy(true)
    try {
      const res = await fetch('/api/autodebit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ billerName, amount, frequency }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success('Auto debit created'); onSaved()
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <Modal title="New auto debit" open onClose={onClose}>
      <div className="space-y-3">
        <input className="input" placeholder="Biller name (e.g. TNB, Astro)" value={billerName} onChange={(e) => setBillerName(e.target.value)} />
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">RM</span>
          <input className="input pl-12 text-lg font-semibold tabular-nums" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
        </div>
        <select className="input" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
          <option value="MONTHLY">Monthly</option>
          <option value="WEEKLY">Weekly</option>
        </select>
        <button className="btn btn-primary btn-lg w-full" disabled={busy} onClick={save}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}</button>
      </div>
    </Modal>
  )
}
