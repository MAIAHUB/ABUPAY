'use client'

import { useCallback, useState } from 'react'
import { Loader2, Trash2, Plus } from 'lucide-react'
import toast from 'react-hot-toast'
import { BackHeader } from '@/components/app/BackHeader'
import type { FavouriteDTO } from '@/lib/duitnow/favourites'

export function FavouritesClient({ initialFavourites }: { initialFavourites: FavouriteDTO[] }) {
  const [favs, setFavs] = useState<FavouriteDTO[]>(initialFavourites)
  const [nickname, setNickname] = useState('')
  const [proxyType, setProxyType] = useState('MOBILE')
  const [proxyValue, setProxyValue] = useState('')
  const [busy, setBusy] = useState(false)

  // Re-fetch after a mutation. Initial data is server-rendered, so there is no fetch-on-mount.
  const load = useCallback(async () => {
    const d = await fetch('/api/duitnow/favourites', { cache: 'no-store' }).then((r) => r.json())
    setFavs(d.favourites ?? [])
  }, [])

  async function add() {
    if (!nickname.trim() || proxyValue.trim().length < 3) return toast.error('Enter a name and DuitNow ID')
    setBusy(true)
    try {
      const res = await fetch('/api/duitnow/favourites', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nickname, proxyType, proxyValue }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success('Favourite added'); setNickname(''); setProxyValue(''); await load()
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  async function remove(id: string) { await fetch(`/api/duitnow/favourites?id=${id}`, { method: 'DELETE' }); await load() }

  return (
    <div className="max-w-md mx-auto px-5 py-6">
      <BackHeader title="DuitNow Favourites" />
      <div className="card space-y-3">
        <input className="input" placeholder="Nickname (e.g. Mum)" value={nickname} onChange={(e) => setNickname(e.target.value)} />
        <select className="input" value={proxyType} onChange={(e) => setProxyType(e.target.value)}>
          <option value="MOBILE">Mobile number</option>
          <option value="NRIC">NRIC</option>
          <option value="PASSPORT">Passport</option>
          <option value="ACCOUNT">Account number</option>
        </select>
        <input className="input" placeholder="DuitNow ID / account" value={proxyValue} onChange={(e) => setProxyValue(e.target.value)} />
        <button className="btn btn-primary w-full" disabled={busy} onClick={add}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Add favourite</>}
        </button>
      </div>

      <div className="card mt-4">
        {favs.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">No favourites yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {favs.map((f) => (
              <li key={f.id} className="flex items-center gap-3 py-3">
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 truncate">{f.nickname}</div>
                  <div className="text-xs text-gray-400">{f.proxyValue} · {f.proxyType}</div>
                </div>
                <button onClick={() => remove(f.id)} className="p-2 text-gray-400 hover:text-red-600" aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
