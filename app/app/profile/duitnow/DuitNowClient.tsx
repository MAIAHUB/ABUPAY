'use client'

import { useCallback, useState } from 'react'
import { Loader2, Trash2, Star, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import { BackHeader } from '@/components/app/BackHeader'
import type { DuitNowIdDTO } from '@/lib/duitnow'

export function DuitNowClient({ initialIds }: { initialIds: DuitNowIdDTO[] }) {
  const [ids, setIds] = useState<DuitNowIdDTO[]>(initialIds)
  const [proxyType, setProxyType] = useState('MOBILE')
  const [proxyValue, setProxyValue] = useState('')
  const [busy, setBusy] = useState(false)

  // Re-fetch after a mutation. Initial data is server-rendered, so there is no fetch-on-mount.
  const load = useCallback(async () => {
    const d = await fetch('/api/duitnow', { cache: 'no-store' }).then((r) => r.json())
    setIds(d.ids ?? [])
  }, [])

  async function add() {
    if (proxyValue.trim().length < 3) return toast.error('Enter your DuitNow ID')
    setBusy(true)
    try {
      const res = await fetch('/api/duitnow', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ proxyType, proxyValue }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success('DuitNow ID registered'); setProxyValue(''); await load()
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  async function setPrimary(id: string) { await fetch(`/api/duitnow/${id}/primary`, { method: 'POST' }); await load() }
  async function remove(id: string) { await fetch(`/api/duitnow?id=${id}`, { method: 'DELETE' }); await load() }

  return (
    <div className="max-w-md mx-auto px-5 py-6">
      <BackHeader title="My DuitNow" />
      <div className="card space-y-3">
        <p className="text-sm text-gray-500">Register IDs so others can pay you with DuitNow.</p>
        <select className="input" value={proxyType} onChange={(e) => setProxyType(e.target.value)}>
          <option value="MOBILE">Mobile number</option>
          <option value="PASSPORT">Passport</option>
          <option value="NRIC">NRIC</option>
          <option value="ARMY">Army / Police ID</option>
        </select>
        <input className="input" placeholder="DuitNow ID value" value={proxyValue} onChange={(e) => setProxyValue(e.target.value)} />
        <button className="btn btn-primary w-full" disabled={busy} onClick={add}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Register ID</>}
        </button>
      </div>

      <div className="card mt-4">
        {ids.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">No DuitNow IDs yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {ids.map((d) => (
              <li key={d.id} className="flex items-center gap-3 py-3">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 flex items-center gap-2">{d.proxyValue} {d.isPrimary && <span className="badge badge-primary">Primary</span>}</div>
                  <div className="text-xs text-gray-400">{d.proxyType}</div>
                </div>
                {!d.isPrimary && <button onClick={() => setPrimary(d.id)} className="p-2 text-gray-400 hover:text-primary-600" aria-label="Set primary"><Star className="w-4 h-4" /></button>}
                <button onClick={() => remove(d.id)} className="p-2 text-gray-400 hover:text-red-600" aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
