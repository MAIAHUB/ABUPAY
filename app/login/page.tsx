'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { getDeviceFingerprint, getDeviceLabel } from '@/lib/client/device'
import { Logo } from '@/components/app/Logo'
import { PinInput } from '@/components/app/PinInput'

export default function Login() {
  const router = useRouter()
  const [phone, setPhone] = useState('')
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)

  async function login(pinValue: string) {
    if (phone.replace(/\D/g, '').length < 8) {
      setPin('')
      return toast.error('Enter your phone number first')
    }
    if (!/^\d{6}$/.test(pinValue)) return
    setBusy(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          pin: pinValue,
          deviceFingerprint: getDeviceFingerprint(),
          deviceLabel: getDeviceLabel(),
          platform: 'web',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      router.push('/app')
    } catch (e) {
      toast.error((e as Error).message)
      setPin('') // clear so the PIN can be re-entered (auto-submits again)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-brand-bg flex flex-col">
      <div className="w-full max-w-md mx-auto px-5 py-10 flex-1 flex flex-col justify-center">
        <div className="flex flex-col items-center gap-3 mb-6">
          <Logo className="h-12 w-auto" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/illustrations/welcome.svg" alt="" decoding="async" className="h-36 w-auto" />
        </div>

        <div className="card space-y-4 animate-slide-up">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Welcome back</h1>
            <p className="text-sm text-gray-500 mt-1">Enter your phone, then your PIN to log in.</p>
          </div>
          <input
            className="input"
            inputMode="tel"
            placeholder="012-345 6789"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            autoFocus
          />
          <PinInput value={pin} onChange={setPin} onComplete={login} disabled={busy} />
          {busy && <div className="flex justify-center text-gray-400"><Loader2 className="w-5 h-5 animate-spin" /></div>}
          <p className="text-center text-sm text-gray-500">
            New to MegaPay? <Link href="/onboarding" className="text-primary-600 font-medium">Create an account</Link>
          </p>
        </div>
      </div>
    </main>
  )
}
