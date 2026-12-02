'use client'

import { useCallback, useEffect, useState } from 'react'
import { Plus, Loader2, Building2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { MY_BANKS } from '@/lib/banks/malaysia'

interface Account {
  id: string
  bankName: string
  accountNo: string
  accountName: string
}

/** Pick a saved Malaysian bank account for cash-out, or add a new one. Calls onSelect(id). */
export function BankAccountPicker({ selectedId, onSelect }: { selectedId: string | null; onSelect: (id: string | null) => void }) {
  const [accounts, setAccounts] = useState<Account[] | null>(null)
  const [adding, setAdding] = useState(false)
  const [busy, setBusy] = useState(false)
  const [bankCode, setBankCode] = useState(MY_BANKS[0].code)
  const [accountNo, setAccountNo] = useState('')
  const [accountName, setAccountName] = useState('')

  const load = useCallback(async () => {
    const res = await fetch('/api/bank-accounts', { cache: 'no-store' })
    const data = res.ok ? await res.json() : { accounts: [] }
    const list: Account[] = data.accounts ?? []
    setAccounts(list)
    if (list.length === 0) setAdding(true)
    else if (!selectedId) onSelect(list[0].id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    // load() only setStates after an awaited fetch (async), not synchronously.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load()
  }, [load])

  async function add() {
    if (accountNo.replace(/\D/g, '').length < 5) return toast.error('Enter the account number')
    if (accountName.trim().length < 2) return toast.error('Enter the account holder name')
    setBusy(true)
    try {
      const res = await fetch('/api/bank-accounts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bankCode, accountNo, accountName }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not save')
      const res2 = await fetch('/api/bank-accounts', { cache: 'no-store' })
      const list: Account[] = (await res2.json()).accounts ?? []
      setAccounts(list)
      setAdding(false)
      setAccountNo(''); setAccountName('')
      onSelect(data.account?.id ?? list[0]?.id ?? null)
      toast.success('Bank account saved')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  if (accounts === null) return <div className="flex justify-center py-3 text-gray-400"><Loader2 className="w-5 h-5 animate-spin" /></div>

  return (
    <div className="space-y-2">
      {accounts.map((a) => (
        <button
          key={a.id}
          type="button"
          onClick={() => onSelect(a.id)}
          className={`w-full flex items-center gap-3 rounded-xl border p-3 text-left ${selectedId === a.id ? 'border-primary-500 bg-primary-50' : 'border-gray-200'}`}
        >
          <Building2 className="w-5 h-5 text-primary-600 shrink-0" />
          <div className="min-w-0">
            <div className="font-medium text-gray-900 truncate">{a.bankName} · {a.accountNo}</div>
            <div className="text-xs text-gray-500 truncate">{a.accountName}</div>
          </div>
        </button>
      ))}

      {adding ? (
        <div className="space-y-2 rounded-xl border border-gray-200 p-3">
          <select className="input" value={bankCode} onChange={(e) => setBankCode(e.target.value)}>
            {MY_BANKS.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
          </select>
          <input className="input" inputMode="numeric" placeholder="Account number" value={accountNo} onChange={(e) => setAccountNo(e.target.value.replace(/\D/g, ''))} />
          <input className="input" placeholder="Account holder name" value={accountName} onChange={(e) => setAccountName(e.target.value)} />
          <div className="flex gap-2">
            <button type="button" className="btn btn-primary flex-1" disabled={busy} onClick={add}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save account'}</button>
            {accounts.length > 0 && <button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>Cancel</button>}
          </div>
        </div>
      ) : (
        <button type="button" className="btn btn-outline w-full" onClick={() => setAdding(true)}><Plus className="w-4 h-4" /> Add bank account</button>
      )}
    </div>
  )
}
