'use client'

import { useCallback, useState } from 'react'
import { Loader2, ArrowDownLeft, ArrowUpRight, HandCoins } from 'lucide-react'
import toast from 'react-hot-toast'
import { Modal } from '@/components/app/Modal'
import { BackHeader } from '@/components/app/BackHeader'
import { RequestMoneyModal } from '@/components/app/RequestMoneyModal'
import { usePinPrompt } from '@/components/app/PinPrompt'
import { useNotifications } from '@/components/app/NotificationProvider'
import { usePinlessThreshold } from '@/components/app/ViewerProvider'
import { formatMYR } from '@/lib/money'
import type { getRequests } from '@/lib/wallet/requests'

type RequestsData = Awaited<ReturnType<typeof getRequests>>
type Incoming = RequestsData['incoming'][number]
type Outgoing = RequestsData['outgoing'][number]

export function RequestsClient({ initialIncoming, initialOutgoing }: { initialIncoming: Incoming[]; initialOutgoing: Outgoing[] }) {
  const { refresh } = useNotifications()
  const [incoming, setIncoming] = useState<Incoming[]>(initialIncoming)
  const [outgoing, setOutgoing] = useState<Outgoing[]>(initialOutgoing)
  const [payReq, setPayReq] = useState<Incoming | null>(null)
  const [requestOpen, setRequestOpen] = useState(false)

  // Re-fetch after a mutation. Initial data is server-rendered, so there is no fetch-on-mount.
  const load = useCallback(async () => {
    const d = await fetch('/api/requests', { cache: 'no-store' }).then((r) => r.json())
    setIncoming(d.incoming ?? []); setOutgoing(d.outgoing ?? [])
  }, [])

  async function decline(id: string) {
    await fetch(`/api/requests/${id}/decline`, { method: 'POST' })
    toast.success('Request declined'); await load()
  }

  return (
    <div className="max-w-md mx-auto px-5 py-6">
      <BackHeader href="/app" />
      <button className="btn btn-outline w-full mb-4" onClick={() => setRequestOpen(true)}><HandCoins className="w-4 h-4" /> Request money</button>

      <div className="space-y-4">
        <section className="card">
          <h2 className="font-semibold text-gray-900 mb-1">To pay</h2>
          {incoming.length === 0 ? <p className="text-sm text-gray-400 text-center py-4">No incoming requests.</p> : (
            <ul className="divide-y divide-gray-100">
              {incoming.map((r) => (
                <li key={r.id} className="py-3">
                  <div className="flex items-center gap-2">
                    <span className="grid place-items-center w-9 h-9 rounded-full bg-amber-50 text-amber-600"><ArrowUpRight className="w-4 h-4" /></span>
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-900">{r.from}</div>
                      <div className="text-xs text-gray-400">{r.note || 'Money request'}</div>
                    </div>
                    <div className="font-semibold tabular-nums">{formatMYR(BigInt(r.amount))}</div>
                  </div>
                  {r.status === 'PENDING' ? (
                    <div className="flex gap-2 mt-2">
                      <button className="btn btn-primary btn-sm flex-1" onClick={() => setPayReq(r)}>Pay</button>
                      <button className="btn btn-outline btn-sm flex-1" onClick={() => decline(r.id)}>Decline</button>
                    </div>
                  ) : <div className="mt-1"><span className="badge badge-ink">{r.status}</span></div>}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="card">
          <h2 className="font-semibold text-gray-900 mb-1">You requested</h2>
          {outgoing.length === 0 ? <p className="text-sm text-gray-400 text-center py-4">No requests sent.</p> : (
            <ul className="divide-y divide-gray-100">
              {outgoing.map((r) => (
                <li key={r.id} className="flex items-center gap-2 py-3">
                  <span className="grid place-items-center w-9 h-9 rounded-full bg-green-50 text-green-600"><ArrowDownLeft className="w-4 h-4" /></span>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-900">{r.to}</div>
                    <div className="text-xs text-gray-400">{r.note || 'Money request'}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold tabular-nums">{formatMYR(BigInt(r.amount))}</div>
                    <span className={`badge ${r.status === 'PAID' ? 'badge-success' : 'badge-ink'}`}>{r.status}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {payReq && <PayRequestModal req={payReq} onClose={() => setPayReq(null)} onPaid={async () => { setPayReq(null); await refresh(); await load() }} />}
      {requestOpen && <RequestMoneyModal onClose={() => setRequestOpen(false)} />}
    </div>
  )
}


function PayRequestModal({ req, onClose, onPaid }: { req: Incoming; onClose: () => void; onPaid: () => void }) {
  const threshold = usePinlessThreshold()
  const { requestPin, isPinOpen } = usePinPrompt()
  const [busy, setBusy] = useState(false)
  const needPin = threshold === null || BigInt(req.amount) > threshold

  async function submitPay(pin?: string) {
    const res = await fetch(`/api/requests/${req.id}/pay`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(pin ? { pin } : {}) })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Payment failed')
    return data
  }

  async function pay() {
    try {
      if (needPin) {
        const ok = await requestPin({ title: `Pay ${req.from}`, subtitle: `Pay ${formatMYR(BigInt(req.amount))}`, submit: (pin) => submitPay(pin) })
        if (!ok) return
      } else {
        setBusy(true)
        await submitPay()
      }
      toast.success('Paid')
      onPaid()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title={`Pay ${req.from}`} open={!isPinOpen} onClose={onClose}>
      <div className="space-y-3">
        <div className="rounded-xl bg-primary-50 p-4 text-center">
          <div className="text-xs text-primary-700/70 uppercase tracking-wide">Amount</div>
          <div className="text-2xl font-semibold text-primary-900">{formatMYR(BigInt(req.amount))}</div>
        </div>
        <button className="btn btn-primary btn-lg w-full" disabled={busy} onClick={pay}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Pay now'}</button>
      </div>
    </Modal>
  )
}
