'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Modal } from './Modal'
import { RecipientPicker } from './RecipientPicker'
import { ReceiptScreen } from './ReceiptScreen'
import { Processing } from './Processing'

/** Create a money request from another MegaPay user. Used by Home quick-action and the Requests page. */
export function RequestMoneyModal({ onClose }: { onClose: () => void }) {
  const [payerPhone, setPayerPhone] = useState('')
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState<{ amountSen: string; to: string } | null>(null)

  async function send() {
    if (payerPhone.replace(/\D/g, '').length < 8) return toast.error('Enter their phone number')
    if (!amount || Number(amount) <= 0) return toast.error('Enter an amount')
    setBusy(true)
    const startedAt = Date.now()
    try {
      const res = await fetch('/api/wallet/request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ payerPhone, amount, note }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      const elapsed = Date.now() - startedAt
      if (elapsed < 1500) await new Promise((r) => setTimeout(r, 1500 - elapsed)) // hold the animation
      const n = parseFloat(amount)
      setSent({ amountSen: (Number.isFinite(n) ? BigInt(Math.round(n * 100)) : 0n).toString(), to: data.to ?? payerPhone })
    } catch (e) {
      toast.error((e as Error).message)
      setBusy(false)
    }
  }

  // Full-page confirmation; Done → home.
  if (sent) return <ReceiptScreen amountSen={sent.amountSen} to={sent.to} headline="Request sent" onDone={() => setSent(null)} />

  return (
    <Modal title={busy ? 'Processing' : 'Request money'} open onClose={busy ? () => {} : onClose}>
      {busy ? (
        <Processing label="Sending request…" />
      ) : (
      <div className="space-y-3">
        <RecipientPicker onSelect={setPayerPhone} selectedPhone={payerPhone} />
        <input className="input" inputMode="tel" placeholder="Their phone (012-345 6789)" value={payerPhone} onChange={(e) => setPayerPhone(e.target.value)} />
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">RM</span>
          <input className="input pl-12 text-lg font-semibold tabular-nums" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
        </div>
        <input className="input" placeholder="What's it for? (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} />
        <button className="btn btn-primary btn-lg w-full" disabled={busy} onClick={send}>{busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send request'}</button>
      </div>
      )}
    </Modal>
  )
}
