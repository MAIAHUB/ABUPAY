'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Loader2, Smartphone, ChevronRight } from 'lucide-react'
import toast from 'react-hot-toast'
import { BackHeader } from '@/components/app/BackHeader'

export function SecurityClient({ initialPinlessEnabled, initialThreshold }: { initialPinlessEnabled: boolean; initialThreshold: string }) {
  const [oldPin, setOldPin] = useState('')
  const [newPin, setNewPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [busyPin, setBusyPin] = useState(false)

  const [pinless, setPinless] = useState(initialPinlessEnabled)
  const [threshold, setThreshold] = useState(initialThreshold)
  const [busyPl, setBusyPl] = useState(false)

  async function changePin() {
    if (![oldPin, newPin, confirmPin].every((p) => /^\d{6}$/.test(p))) return toast.error('PINs must be 6 digits')
    if (newPin !== confirmPin) return toast.error('New PINs do not match')
    setBusyPin(true)
    try {
      const res = await fetch('/api/auth/change-pin', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ oldPin, newPin }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success('PIN changed'); setOldPin(''); setNewPin(''); setConfirmPin('')
    } catch (e) { toast.error((e as Error).message) } finally { setBusyPin(false) }
  }

  async function savePinless() {
    setBusyPl(true)
    try {
      const res = await fetch('/api/security/pinless', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ enabled: pinless, threshold }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success('Security preferences saved')
    } catch (e) { toast.error((e as Error).message) } finally { setBusyPl(false) }
  }

  return (
    <div className="max-w-md mx-auto px-5 py-6 space-y-4">
      <BackHeader title="Set Security" />

      <div className="card space-y-3">
        <h2 className="font-semibold text-gray-900">Change PIN</h2>
        <PinField placeholder="Current PIN" value={oldPin} onChange={setOldPin} />
        <PinField placeholder="New PIN" value={newPin} onChange={setNewPin} />
        <PinField placeholder="Confirm new PIN" value={confirmPin} onChange={setConfirmPin} />
        <button className="btn btn-primary w-full" disabled={busyPin} onClick={changePin}>
          {busyPin ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Update PIN'}
        </button>
      </div>

      <div className="card space-y-3">
        <h2 className="font-semibold text-gray-900">PIN-less Payment</h2>
        <label className="flex items-center justify-between py-1 cursor-pointer">
          <span className="text-sm text-gray-700">Allow payments without a PIN</span>
          <button type="button" onClick={() => setPinless((v) => !v)} className={`relative w-11 h-6 rounded-full transition-colors ${pinless ? 'bg-primary-500' : 'bg-gray-300'}`} aria-pressed={pinless}>
            <span className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white transition-transform ${pinless ? 'translate-x-5' : ''}`} />
          </button>
        </label>
        {pinless && (
          <label className="block text-xs text-gray-500">Skip PIN for payments up to (RM)
            <input className="input mt-1" inputMode="decimal" placeholder="e.g. 100" value={threshold} onChange={(e) => setThreshold(e.target.value.replace(/[^\d.]/g, ''))} />
          </label>
        )}
        <p className="text-xs text-gray-400">Applies to transfers, QR pay and cash out on this trusted device. Larger amounts and remittance always need your PIN.</p>
        <button className="btn btn-primary w-full" disabled={busyPl} onClick={savePinless}>
          {busyPl ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
        </button>
      </div>

      <Link href="/app/profile/devices" className="card flex items-center gap-3">
        <span className="grid place-items-center w-9 h-9 rounded-full bg-primary-50 text-primary-600"><Smartphone className="w-4 h-4" /></span>
        <span className="flex-1 font-medium text-gray-900">Trusted devices</span>
        <ChevronRight className="w-4 h-4 text-gray-300" />
      </Link>
    </div>
  )
}

function PinField({ placeholder, value, onChange }: { placeholder: string; value: string; onChange: (v: string) => void }) {
  return (
    <input className="input text-center tracking-[0.4em] font-mono pin-mask" inputMode="numeric" type="text" autoComplete="off" data-1p-ignore data-lpignore="true" maxLength={6} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value.replace(/\D/g, '').slice(0, 6))} />
  )
}
