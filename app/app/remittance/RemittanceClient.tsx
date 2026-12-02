'use client'

import { useCallback, useState } from 'react'
import { Send, Loader2, UserPlus, ArrowRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { AppTopBar } from '@/components/app/AppTopBar'
import { Modal } from '@/components/app/Modal'
import { usePinPrompt } from '@/components/app/PinPrompt'
import { useNotifications } from '@/components/app/NotificationProvider'
import { formatMYR, formatCurrency } from '@/lib/money'
import { CORRIDORS } from '@/lib/remit/fx'

interface Beneficiary {
  id: string; fullName: string; country: string; countryName: string; currency: string
  payoutMethod: string; bankName?: string | null; accountNo?: string | null; relationship?: string | null
}
interface Remit {
  id: string; reference: string; status: string; beneficiary: string; countryName: string
  sendAmount: string; fee: string; receiveAmount: string; receiveCurrency: string; rate: string; createdAt: string
}
interface QuoteResp { countryName: string; receiveCurrency: string; rate: number; feeSen: string; receiveAmount: string; sendSen: string }

const COUNTRIES = Object.values(CORRIDORS)

export function RemittanceClient({
  initialBeneficiaries,
  initialHistory,
}: {
  initialBeneficiaries: Beneficiary[]
  initialHistory: Remit[]
}) {
  const { refresh } = useNotifications()
  const [beneficiaries, setBeneficiaries] = useState<Beneficiary[]>(initialBeneficiaries)
  const [history, setHistory] = useState<Remit[]>(initialHistory)
  const [addOpen, setAddOpen] = useState(false)
  const [sendTo, setSendTo] = useState<Beneficiary | null>(null)

  // Re-fetch after a mutation. Initial data is server-rendered, so there is no fetch-on-mount.
  const load = useCallback(async () => {
    const [b, h] = await Promise.all([
      fetch('/api/remit/beneficiaries', { cache: 'no-store' }).then((r) => r.json()),
      fetch('/api/remit/history', { cache: 'no-store' }).then((r) => r.json()),
    ])
    setBeneficiaries(b.beneficiaries ?? [])
    setHistory(h.remittances ?? [])
  }, [])

  return (
    <div className="max-w-md mx-auto px-5 py-6 space-y-5">
      <AppTopBar />

      <section className="card space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-gray-900">Recipients</h2>
          <button className="btn btn-outline btn-sm" onClick={() => setAddOpen(true)}><UserPlus className="w-4 h-4" /> Add</button>
        </div>
        {beneficiaries.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">Add a family member or friend abroad to send money.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {beneficiaries.map((b) => (
              <li key={b.id} className="flex items-center gap-3 py-3">
                <span className="grid place-items-center w-9 h-9 rounded-full bg-primary-50 text-primary-700 font-semibold text-sm">{b.fullName.charAt(0)}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-medium text-gray-900 truncate">{b.fullName}</div>
                  <div className="text-xs text-gray-400">{b.countryName} · {b.currency}{b.relationship ? ` · ${b.relationship}` : ''}</div>
                </div>
                <button className="btn btn-primary btn-sm" onClick={() => setSendTo(b)}><Send className="w-4 h-4" /> Send</button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="card">
        <h2 className="font-semibold text-gray-900 mb-1">Transfer history</h2>
        {history.length === 0 ? (
          <p className="text-sm text-gray-400 text-center py-4">No transfers yet.</p>
        ) : (
          <ul className="divide-y divide-gray-100">
            {history.map((r) => (
              <li key={r.id} className="py-3">
                <div className="flex items-center justify-between">
                  <div className="font-medium text-gray-900">{r.beneficiary}</div>
                  <div className="text-sm font-semibold tabular-nums">−{formatMYR(BigInt(r.sendAmount))}</div>
                </div>
                <div className="flex items-center justify-between text-xs text-gray-400">
                  <span>{r.countryName} · {formatCurrency(BigInt(r.receiveAmount), r.receiveCurrency)}</span>
                  <span className="badge badge-success">{r.status === 'PAID_OUT' ? 'Paid out' : r.status}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {addOpen && <AddBeneficiaryModal onClose={() => setAddOpen(false)} onSaved={async () => { setAddOpen(false); await load() }} />}
      {sendTo && <SendModal beneficiary={sendTo} onClose={() => setSendTo(null)} onSent={async () => { setSendTo(null); await refresh(); await load() }} />}
    </div>
  )
}

function AddBeneficiaryModal({ onClose, onSaved }: { onClose: () => void; onSaved: () => void }) {
  const [fullName, setFullName] = useState('')
  const [country, setCountry] = useState(COUNTRIES[0].country)
  const [payoutMethod, setPayoutMethod] = useState('BANK')
  const [bankName, setBankName] = useState('')
  const [accountNo, setAccountNo] = useState('')
  const [relationship, setRelationship] = useState('')
  const [busy, setBusy] = useState(false)

  async function save() {
    if (fullName.trim().length < 2) return toast.error('Enter the recipient name')
    setBusy(true)
    try {
      const res = await fetch('/api/remit/beneficiaries', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, country, payoutMethod, bankName, accountNo, relationship }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success('Recipient added')
      onSaved()
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <Modal title="Add recipient" open onClose={onClose}>
      <div className="space-y-3">
        <input className="input" placeholder="Full name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
        <select className="input" value={country} onChange={(e) => setCountry(e.target.value)}>
          {COUNTRIES.map((c) => <option key={c.country} value={c.country}>{c.countryName} ({c.currency})</option>)}
        </select>
        <select className="input" value={payoutMethod} onChange={(e) => setPayoutMethod(e.target.value)}>
          <option value="BANK">Bank account</option>
          <option value="CASH_PICKUP">Cash pickup</option>
          <option value="WALLET">Mobile wallet</option>
        </select>
        <input className="input" placeholder="Bank / wallet name (optional)" value={bankName} onChange={(e) => setBankName(e.target.value)} />
        <input className="input" placeholder="Account / wallet number (optional)" value={accountNo} onChange={(e) => setAccountNo(e.target.value)} />
        <input className="input" placeholder="Relationship (optional)" value={relationship} onChange={(e) => setRelationship(e.target.value)} />
        <button className="btn btn-primary btn-lg w-full" disabled={busy} onClick={save}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Add recipient'}
        </button>
      </div>
    </Modal>
  )
}

function SendModal({ beneficiary, onClose, onSent }: { beneficiary: Beneficiary; onClose: () => void; onSent: () => void }) {
  const { requestPin, isPinOpen } = usePinPrompt()
  const [step, setStep] = useState<'amount' | 'confirm'>('amount')
  const [amount, setAmount] = useState('')
  const [quote, setQuote] = useState<QuoteResp | null>(null)
  const [busy, setBusy] = useState(false)

  async function getQuote() {
    if (!amount || Number(amount) <= 0) return toast.error('Enter an amount')
    setBusy(true)
    try {
      const res = await fetch('/api/remit/quote', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ beneficiaryId: beneficiary.id, amount }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not get quote')
      setQuote(data); setStep('confirm')
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }

  // Remittance always requires a PIN (no PIN-less), via the shared popup.
  async function send() {
    const ok = await requestPin({
      title: `Send to ${beneficiary.fullName}`,
      subtitle: `Pay ${formatMYR(BigInt(quote!.sendSen) + BigInt(quote!.feeSen))}`,
      submit: async (pin) => {
        const res = await fetch('/api/remit/send', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ beneficiaryId: beneficiary.id, amount, pin }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Send failed')
        return data
      },
    })
    if (!ok) return
    toast.success('Money on its way home')
    onSent()
  }

  return (
    <Modal title={`Send to ${beneficiary.fullName}`} open={!isPinOpen} onClose={onClose}>
      {step === 'amount' ? (
        <div className="space-y-3">
          <div className="text-sm text-gray-500">{beneficiary.countryName} · receive in {beneficiary.currency}</div>
          <div className="relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-medium">RM</span>
            <input className="input pl-12 text-lg font-semibold tabular-nums" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} autoFocus />
          </div>
          <button className="btn btn-primary btn-lg w-full" disabled={busy} onClick={getQuote}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Review <ArrowRight className="w-4 h-4" /></>}
          </button>
        </div>
      ) : quote ? (
        <div className="space-y-4">
          <div className="rounded-xl bg-primary-50 p-4 text-center">
            <div className="text-xs text-primary-700/70 uppercase tracking-wide">They receive</div>
            <div className="text-2xl font-semibold text-primary-900">{formatCurrency(BigInt(quote.receiveAmount), quote.receiveCurrency)}</div>
          </div>
          <dl className="text-sm space-y-1.5">
            <Row label="You send" value={formatMYR(BigInt(quote.sendSen))} />
            <Row label="Fee" value={formatMYR(BigInt(quote.feeSen))} />
            <Row label="Rate" value={`1 MYR = ${quote.rate} ${quote.receiveCurrency}`} />
            <div className="border-t border-gray-100 pt-1.5">
              <Row label="Total to pay" value={formatMYR(BigInt(quote.sendSen) + BigInt(quote.feeSen))} bold />
            </div>
          </dl>
          <button className="btn btn-primary btn-lg w-full" disabled={busy} onClick={send}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send now'}
          </button>
          <button className="btn btn-ghost w-full" onClick={() => setStep('amount')}>Back</button>
        </div>
      ) : null}
    </Modal>
  )
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-gray-500">{label}</dt>
      <dd className={`tabular-nums ${bold ? 'font-semibold text-gray-900' : 'text-gray-700'}`}>{value}</dd>
    </div>
  )
}
