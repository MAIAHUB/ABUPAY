'use client'

import { useState } from 'react'
import { Plus, Send, HandCoins, Banknote, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Modal } from './Modal'
import { RequestMoneyModal } from './RequestMoneyModal'
import { RecipientPicker } from './RecipientPicker'
import { BankAccountPicker } from './BankAccountPicker'
import { ReceiptScreen } from './ReceiptScreen'
import { usePinPrompt } from './PinPrompt'
import { usePinlessThreshold } from './ViewerProvider'

interface PayResult { ref?: string; to?: string }
interface Receipt { amountSen: string; to: string; ref: string; headline?: string }

type Sheet = null | 'reload' | 'transfer' | 'cashout'

function toSenLocal(amount: string): bigint {
  const n = parseFloat(amount)
  if (!Number.isFinite(n) || n <= 0) return 0n
  return BigInt(Math.round(n * 100))
}

export function ActionBar() {
  const { requestPin, isPinOpen } = usePinPrompt()
  const threshold = usePinlessThreshold()
  const [sheet, setSheet] = useState<Sheet>(null)
  const [requestOpen, setRequestOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const [amount, setAmount] = useState('')
  const [rail, setRail] = useState('DUITNOW')
  const [toPhone, setToPhone] = useState('')
  const [note, setNote] = useState('')
  const [bankAccountId, setBankAccountId] = useState<string | null>(null)
  const [receipt, setReceipt] = useState<Receipt | null>(null)

  const amountSen = toSenLocal(amount)
  const needPin = threshold === null || amountSen <= 0n || amountSen > threshold

  function close() {
    setSheet(null)
    setAmount(''); setToPhone(''); setNote(''); setBankAccountId(null)
  }

  // One fetch helper; throws on error so the PIN popup can show "incorrect PIN" and retry.
  async function submitPay(url: string, body: Record<string, unknown>): Promise<PayResult> {
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, idempotencyKey: crypto.randomUUID() }) })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Failed')
    return data
  }

  // Reload / transfer / cash out: PIN via the shared popup (always for reload; threshold-based for
  // outgoing), then a full-page receipt. opts.alwaysPin forces the PIN; opts.headline labels it.
  async function doPay(url: string, body: Record<string, unknown>, title: string, subtitle: string, opts: { alwaysPin?: boolean; headline?: string } = {}) {
    const sen = amountSen.toString()
    const usePin = opts.alwaysPin || needPin
    try {
      let data: PayResult | null
      if (usePin) {
        data = await requestPin<PayResult>({ title, subtitle, submit: (pin) => submitPay(url, { ...body, pin }) })
        if (!data) return // cancelled
      } else {
        setBusy(true)
        data = await submitPay(url, body)
      }
      setSheet(null)
      setReceipt({ amountSen: sen, to: data.to ?? '', ref: data.ref ?? '', headline: opts.headline })
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <div className="card grid grid-cols-4 gap-1">
        <Action icon={<Plus className="w-5 h-5" />} label="Reload" onClick={() => setSheet('reload')} />
        <Action icon={<Send className="w-5 h-5" />} label="Transfer" onClick={() => setSheet('transfer')} />
        <Action icon={<HandCoins className="w-5 h-5" />} label="Request" onClick={() => setRequestOpen(true)} />
        <Action icon={<Banknote className="w-5 h-5" />} label="Cash out" onClick={() => setSheet('cashout')} />
      </div>

      {/* Reload (money in — PIN-gated) */}
      <Modal title="Reload wallet" open={sheet === 'reload' && !isPinOpen} onClose={close}>
        <div className="space-y-3">
          <MoneyInput value={amount} onChange={setAmount} />
          <select className="input" value={rail} onChange={(e) => setRail(e.target.value)}>
            <option value="DUITNOW">DuitNow</option>
            <option value="FPX">FPX (online banking)</option>
            <option value="CARD">Debit/credit card</option>
          </select>
          <button className="btn btn-primary btn-lg w-full" disabled={busy || amountSen <= 0n} onClick={() => doPay('/api/wallet/reload', { amount, rail }, 'Confirm reload', `Reload RM ${amount || '0'}`, { alwaysPin: true, headline: 'Reload successful' })}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Reload'}
          </button>
        </div>
      </Modal>

      {/* Transfer — PIN auto-submits; PIN-less shows a button */}
      <Modal title="Transfer (DuitNow)" open={sheet === 'transfer' && !isPinOpen} onClose={close}>
        <div className="space-y-3">
          <RecipientPicker onSelect={setToPhone} selectedPhone={toPhone} />
          <input className="input" inputMode="tel" placeholder="Recipient phone (012-345 6789)" value={toPhone} onChange={(e) => setToPhone(e.target.value)} />
          <MoneyInput value={amount} onChange={setAmount} />
          <input className="input" placeholder="Note (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} />
          {!needPin && <PinlessHint />}
          <button className="btn btn-primary btn-lg w-full" disabled={busy || amountSen <= 0n || toPhone.replace(/\D/g, '').length < 8} onClick={() => doPay('/api/wallet/transfer', { toPhone, amount, note }, 'Confirm transfer', `Send RM ${amount || '0'}`)}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send money'}
          </button>
        </div>
      </Modal>

      {/* Cash out to a Malaysian bank account */}
      <Modal title="Cash out to bank" open={sheet === 'cashout' && !isPinOpen} onClose={close}>
        <div className="space-y-3">
          <MoneyInput value={amount} onChange={setAmount} />
          <BankAccountPicker selectedId={bankAccountId} onSelect={setBankAccountId} />
          {!bankAccountId ? (
            <p className="text-xs text-gray-400 text-center">Select or add a bank account to continue.</p>
          ) : (
            <>
              {!needPin && <PinlessHint />}
              <button className="btn btn-primary btn-lg w-full" disabled={busy || amountSen <= 0n} onClick={() => doPay('/api/wallet/cashout', { amount, bankAccountId }, 'Confirm cash out', `Withdraw RM ${amount || '0'}`)}>
                {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Cash out'}
              </button>
            </>
          )}
        </div>
      </Modal>

      {/* Request money */}
      {requestOpen && <RequestMoneyModal onClose={() => setRequestOpen(false)} />}

      {/* Full-page receipt after transfer / cash out (Done → home) */}
      {receipt && <ReceiptScreen amountSen={receipt.amountSen} to={receipt.to} reference={receipt.ref} headline={receipt.headline} onDone={() => setReceipt(null)} />}
    </>
  )
}

function Action({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="flex flex-col items-center gap-1.5 py-2 text-primary-700">
      <span className="grid place-items-center w-10 h-10 rounded-full bg-primary-50">{icon}</span>
      <span className="text-xs font-medium">{label}</span>
    </button>
  )
}

function MoneyInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="relative">
      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">RM</span>
      <input className="input pl-12 text-lg font-semibold tabular-nums" inputMode="decimal" placeholder="0.00" value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ''))} />
    </div>
  )
}

function PinlessHint() {
  return <p className="text-xs text-gray-400 text-center">PIN-less payment — under your set limit.</p>
}
