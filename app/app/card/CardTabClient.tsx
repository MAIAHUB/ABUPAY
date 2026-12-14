'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { CreditCard, Eye, EyeOff, Snowflake, Settings2, Share2, Plus, FileText, Loader2, Wifi, X, Truck } from 'lucide-react'
import toast from 'react-hot-toast'
import { AppTopBar } from '@/components/app/AppTopBar'
import { Modal } from '@/components/app/Modal'
import { Logo } from '@/components/app/Logo'
import { usePinPrompt } from '@/components/app/PinPrompt'
import { FaceLivenessLazy } from '@/components/kyc/useKycVerification'
import type { LivenessResult } from '@/components/kyc/FaceLiveness'
import type { CardDTO } from '@/lib/card/operations'

interface Secure { pan: string; cvv: string; expiry: string }

const noticeKey = (cardId: string) => `abupay:cardNoticeDismissed:${cardId}`

export function CardTabClient({ initialCards }: { initialCards: CardDTO[] }) {
  const { requestPin } = usePinPrompt()
  const [cards, setCards] = useState<CardDTO[]>(initialCards)
  const [busy, setBusy] = useState(false)
  const [revealed, setRevealed] = useState<Record<string, Secure>>({})
  const [faceFor, setFaceFor] = useState<string | null>(null) // cardId awaiting face scan
  const [prefsFor, setPrefsFor] = useState<CardDTO | null>(null)
  const [applyOpen, setApplyOpen] = useState(false)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const hideTimers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  // Load dismissed "card on its way" notices from localStorage.
  useEffect(() => {
    const d = new Set<string>()
    for (const c of cards) {
      if (typeof window !== 'undefined' && window.localStorage.getItem(noticeKey(c.id))) d.add(c.id)
    }
    // Syncing dismissed-notice flags from localStorage into state (external → React).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setDismissed(d)
  }, [cards])

  function dismissNotice(cardId: string) {
    window.localStorage.setItem(noticeKey(cardId), '1')
    setDismissed((s) => new Set(s).add(cardId))
  }

  function startReveal(id: string, secure: Secure) {
    setRevealed((r) => ({ ...r, [id]: secure }))
    clearTimeout(hideTimers.current[id])
    hideTimers.current[id] = setTimeout(() => setRevealed((r) => { const n = { ...r }; delete n[id]; return n }), 25_000)
  }

  // Face-gated reveal (primary). On camera failure the FaceLiveness close button drops to the PIN popup.
  async function revealViaFace(r: LivenessResult) {
    const id = faceFor
    if (!id) return
    setBusy(true)
    try {
      const res = await fetch(`/api/card/${id}/reveal-face`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ livenessScore: r.score }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not reveal')
      startReveal(id, data)
      setFaceFor(null)
    } catch (e) {
      toast.error((e as Error).message)
      setFaceFor(null)
      revealViaPin(id) // fall back to PIN popup
    } finally {
      setBusy(false)
    }
  }

  // PIN fallback via the shared popup (camera unavailable / face failed).
  async function revealViaPin(id: string) {
    const data = await requestPin<Secure>({
      title: 'Enter PIN to reveal',
      subtitle: 'View your full card details',
      submit: async (pin) => {
        const res = await fetch(`/api/card/${id}/reveal`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin }) })
        const d = await res.json()
        if (!res.ok) throw new Error(d.error || 'Could not reveal')
        return d
      },
    })
    if (data) startReveal(id, data)
  }

  // Re-fetch after a mutation. Initial data is server-rendered, so there is no fetch-on-mount.
  const load = useCallback(async () => {
    const res = await fetch('/api/card', { cache: 'no-store' })
    const data = await res.json()
    setCards(data.cards ?? [])
  }, [])

  useEffect(() => {
    const timers = hideTimers.current
    return () => Object.values(timers).forEach(clearTimeout)
  }, [])

  async function act(url: string, body: Record<string, unknown> | undefined, ok: string) {
    setBusy(true)
    try {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success(ok)
      await load()
      return data
    } catch (e) {
      toast.error((e as Error).message)
      return null
    } finally {
      setBusy(false)
    }
  }

  function hide(id: string) {
    clearTimeout(hideTimers.current[id])
    setRevealed((r) => { const n = { ...r }; delete n[id]; return n })
  }

  async function share(c: CardDTO) {
    const text = `MegaPay ${c.network} • ${c.maskedPan} • ${c.expiry} • ${c.cardholderName}`
    try {
      if (navigator.share) await navigator.share({ title: 'My MegaPay card', text })
      else { await navigator.clipboard.writeText(text); toast.success('Card details copied') }
    } catch { /* user cancelled */ }
  }

  return (
    <div className="max-w-md mx-auto px-5 py-6 space-y-5">
      <AppTopBar />

      {/* Dismissable "card on its way" notice (top of page) */}
      {cards.filter((c) => c.status === 'REQUESTED' && !dismissed.has(c.id)).map((c) => (
        <div key={`notice-${c.id}`} className="flex items-start gap-3 rounded-2xl bg-amber-50 border border-amber-200 p-3 text-amber-800">
          <Truck className="w-5 h-5 shrink-0 mt-0.5" />
          <p className="flex-1 text-sm">Physical card ending <span className="font-medium">{c.panLast4}</span> is on its way — activates on receipt.</p>
          <button onClick={() => dismissNotice(c.id)} aria-label="Dismiss" className="text-amber-500 hover:text-amber-700"><X className="w-4 h-4" /></button>
        </div>
      ))}

      {cards.length === 0 ? (
        <div className="card text-center py-8 space-y-4">
          <CreditCard className="w-10 h-10 text-primary-500 mx-auto" />
          <div>
            <div className="font-semibold text-gray-900">Get your MegaPay card</div>
            <p className="text-sm text-gray-500">Create a free virtual VISA to pay online instantly.</p>
          </div>
          <button className="btn btn-primary btn-lg w-full" disabled={busy} onClick={() => act('/api/card/issue', undefined, 'Virtual card created')}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create virtual card'}
          </button>
          <button className="btn btn-outline w-full" disabled={busy} onClick={() => setApplyOpen(true)}>
            Apply for a physical card
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {cards.map((c) => (
            <div key={c.id} className="space-y-3">
              <CardFace card={c} secure={revealed[c.id]} holderName={c.cardholderName} />

              <div className="grid grid-cols-4 gap-2">
                <CardBtn icon={revealed[c.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />} label={revealed[c.id] ? 'Hide' : 'Show'} onClick={() => (revealed[c.id] ? hide(c.id) : setFaceFor(c.id))} disabled={c.status === 'REQUESTED'} />
                <CardBtn icon={<Snowflake className="w-4 h-4" />} label={c.status === 'FROZEN' ? 'Unfreeze' : 'Freeze'} onClick={() => act(`/api/card/${c.id}/freeze`, { frozen: c.status !== 'FROZEN' }, c.status === 'FROZEN' ? 'Card unfrozen' : 'Card frozen')} disabled={c.status === 'REQUESTED'} />
                <CardBtn icon={<Settings2 className="w-4 h-4" />} label="Limits" onClick={() => setPrefsFor(c)} />
                <CardBtn icon={<Share2 className="w-4 h-4" />} label="Share" onClick={() => share(c)} />
              </div>
            </div>
          ))}

          <div className="card divide-y divide-gray-100">
            <Link href="/app/card/statement" className="flex items-center gap-3 py-3 -my-3">
              <FileText className="w-5 h-5 text-primary-600" />
              <span className="flex-1 font-medium text-gray-900">Account statement</span>
              <span className="text-sm text-gray-400">Monthly</span>
            </Link>
          </div>

          {!cards.some((c) => c.formFactor === 'PHYSICAL') && (
            <button className="btn btn-outline w-full" disabled={busy} onClick={() => setApplyOpen(true)}>
              <Plus className="w-4 h-4" /> Apply for a physical card
            </button>
          )}

          <div className="card">
            <h2 className="font-semibold text-gray-900 mb-1">Latest card transactions</h2>
            <p className="text-sm text-gray-400 text-center py-4">No card transactions yet.</p>
          </div>
        </div>
      )}

      {/* Face scan to reveal (full-screen). Close button → PIN popup fallback. */}
      {faceFor && (
        <FaceLivenessLazy
          key={faceFor}
          onCapture={revealViaFace}
          onClose={() => { const id = faceFor; setFaceFor(null); revealViaPin(id) }}
        />
      )}

      {/* Apply for physical card — confirmation + delivery address */}
      {applyOpen && (
        <ApplyPhysicalModal
          busy={busy}
          onClose={() => setApplyOpen(false)}
          onSubmit={async (address) => {
            const ok = await act('/api/card/apply-physical', address, 'Physical card requested')
            if (ok) setApplyOpen(false)
          }}
        />
      )}

      {/* Preferences */}
      {prefsFor && <PreferencesModal card={prefsFor} onClose={() => setPrefsFor(null)} onSaved={async () => { setPrefsFor(null); await load() }} />}
    </div>
  )
}

function ApplyPhysicalModal({ busy, onClose, onSubmit }: { busy: boolean; onClose: () => void; onSubmit: (a: { recipient: string; line: string; city: string; state: string; postcode: string; phone: string }) => void }) {
  const [recipient, setRecipient] = useState('')
  const [line, setLine] = useState('')
  const [city, setCity] = useState('')
  const [stateV, setStateV] = useState('')
  const [postcode, setPostcode] = useState('')
  const [phone, setPhone] = useState('')

  const valid = recipient.trim().length >= 2 && line.trim().length >= 3 && city.trim() && stateV.trim() && postcode.trim().length >= 4 && phone.replace(/\D/g, '').length >= 6

  return (
    <Modal title="Apply for a physical card" open onClose={onClose}>
      <div className="space-y-3">
        <p className="text-sm text-gray-500">Free VISA card, delivered to you. Enter your delivery address.</p>
        <input className="input" placeholder="Recipient name" value={recipient} onChange={(e) => setRecipient(e.target.value)} />
        <input className="input" placeholder="Address line" value={line} onChange={(e) => setLine(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <input className="input" placeholder="City" value={city} onChange={(e) => setCity(e.target.value)} />
          <input className="input" placeholder="State" value={stateV} onChange={(e) => setStateV(e.target.value)} />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <input className="input" inputMode="numeric" placeholder="Postcode" value={postcode} onChange={(e) => setPostcode(e.target.value.replace(/\D/g, '').slice(0, 5))} />
          <input className="input" inputMode="tel" placeholder="Contact phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </div>
        <button className="btn btn-primary btn-lg w-full" disabled={busy || !valid} onClick={() => onSubmit({ recipient, line, city, state: stateV, postcode, phone })}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Confirm & request card'}
        </button>
      </div>
    </Modal>
  )
}

function CardFace({ card, secure, holderName }: { card: CardDTO; secure?: Secure; holderName?: string | null }) {
  const frozen = card.status === 'FROZEN'
  const holder = (holderName || 'MegaPay Member').toUpperCase()
  return (
    <div className={`relative rounded-2xl border border-accent-500 p-6 text-white shadow-md bg-gradient-to-br from-primary-800 to-primary-500 overflow-hidden ${frozen ? 'opacity-60' : ''}`}>
      {/* subtle brand watermark */}
      <div className="pointer-events-none absolute -right-8 -top-10 w-40 h-40 rounded-full bg-white/5" />
      <div className="pointer-events-none absolute -right-2 top-10 w-28 h-28 rounded-full bg-white/5" />

      <div className="flex items-center justify-between">
        <Logo variant="white" className="h-8 w-auto" />
        <span className="text-base font-semibold italic">{card.network}</span>
      </div>

      {/* chip + contactless */}
      <div className="mt-5 flex items-center gap-3">
        <span className="block w-10 h-7 rounded-md bg-gradient-to-br from-yellow-200 to-yellow-400 ring-1 ring-yellow-500/40" aria-hidden />
        <Wifi className="w-5 h-5 rotate-90 text-white/80" aria-hidden />
      </div>

      <div className="mt-5 font-mono text-xl tracking-widest">
        {secure ? secure.pan.replace(/(.{4})/g, '$1 ').trim() : card.maskedPan}
      </div>

      <div className="mt-5 flex items-end justify-between text-xs">
        <div className="min-w-0">
          <div className="text-white/50 uppercase">Card holder</div>
          <div className="font-medium tracking-wide truncate">{holder}</div>
        </div>
        <div className="text-right">
          <div className="text-white/50 uppercase">Expiry</div>
          <div className="font-medium">{secure ? secure.expiry : card.expiry}</div>
        </div>
        {secure && (
          <div className="text-right">
            <div className="text-white/50 uppercase">CVV</div>
            <div className="font-medium font-mono">{secure.cvv}</div>
          </div>
        )}
      </div>

      {frozen && <span className="absolute top-3 right-3 badge bg-white/20 text-white">Frozen</span>}
    </div>
  )
}

function CardBtn({ icon, label, onClick, disabled }: { icon: React.ReactNode; label: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className="flex flex-col items-center gap-1.5 py-2 text-primary-700 disabled:opacity-40">
      <span className="grid place-items-center w-10 h-10 rounded-full bg-primary-50">{icon}</span>
      <span className="text-[11px] font-medium">{label}</span>
    </button>
  )
}

function PreferencesModal({ card, onClose, onSaved }: { card: CardDTO; onClose: () => void; onSaved: () => void }) {
  const [online, setOnline] = useState(card.onlineEnabled)
  const [contactless, setContactless] = useState(card.contactlessEnabled)
  const [overseas, setOverseas] = useState(card.overseasEnabled)
  const [ecommerce, setEcommerce] = useState(card.ecommerceEnabled)
  const [perTxn, setPerTxn] = useState(card.perTxnLimit ? (Number(card.perTxnLimit) / 100).toString() : '')
  const [daily, setDaily] = useState(card.dailyLimit ? (Number(card.dailyLimit) / 100).toString() : '')
  const [busy, setBusy] = useState(false)

  async function save() {
    setBusy(true)
    try {
      const res = await fetch(`/api/card/${card.id}/preferences`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          onlineEnabled: online, contactlessEnabled: contactless, overseasEnabled: overseas, ecommerceEnabled: ecommerce,
          perTxnLimit: perTxn === '' ? null : perTxn, dailyLimit: daily === '' ? null : daily,
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success('Preferences saved')
      onSaved()
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal title="Card usage" open onClose={onClose}>
      <div className="space-y-3">
        <div className="space-y-1">
          <Toggle label="Online payments" checked={online} onChange={setOnline} />
          <Toggle label="Contactless" checked={contactless} onChange={setContactless} />
          <Toggle label="Overseas use" checked={overseas} onChange={setOverseas} />
          <Toggle label="E-commerce" checked={ecommerce} onChange={setEcommerce} />
        </div>
        <LimitInput label="Per-transaction limit (RM)" value={perTxn} onChange={setPerTxn} />
        <LimitInput label="Daily limit (RM)" value={daily} onChange={setDaily} />
        <button className="btn btn-primary btn-lg w-full" disabled={busy} onClick={save}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
        </button>
      </div>
    </Modal>
  )
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center justify-between py-2.5 cursor-pointer">
      <span className="text-sm text-gray-700">{label}</span>
      <button
        type="button"
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors ${checked ? 'bg-primary-500' : 'bg-gray-300'}`}
        aria-pressed={checked}
      >
        <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </button>
    </label>
  )
}

function LimitInput({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block text-xs text-gray-500">
      {label}
      <input className="input mt-1" inputMode="decimal" placeholder="No limit" value={value} onChange={(e) => onChange(e.target.value.replace(/[^\d.]/g, ''))} />
    </label>
  )
}
