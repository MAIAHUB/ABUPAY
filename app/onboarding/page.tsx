'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Phone, ShieldCheck, KeyRound, CheckCircle2, XCircle, Loader2, ArrowRight, UserCheck } from 'lucide-react'
import toast from 'react-hot-toast'
import { getDeviceFingerprint, getDeviceLabel } from '@/lib/client/device'
import { OnboardingSlide } from '@/components/app/OnboardingSlide'
import { useKycVerification, FaceLivenessLazy } from '@/components/kyc/useKycVerification'

// 'verify' delegates to the shared eKYC state machine (kyc.substep: liveness → details → approved/rejected).
type Step = 'phone' | 'otp' | 'pin' | 'verify' | 'done'

const STEP_COUNT = 6 // phone · otp · pin · face · details · done (for the progress dots)

export default function Onboarding() {
  const router = useRouter()
  const [step, setStep] = useState<Step>('phone')
  const [busy, setBusy] = useState(false)
  const [phone, setPhone] = useState('')
  const [otp, setOtp] = useState('')
  const [devCode, setDevCode] = useState<string | null>(null)
  const [pin, setPin] = useState('')
  const [pin2, setPin2] = useState('')

  // Mandatory eKYC is part of signup. The user is authenticated after verify-otp, so the
  // KYC endpoints work here. On approval, advance to the terminal "done" slide.
  const kyc = useKycVerification({ onApproved: () => setStep('done') })

  async function sendCode() {
    if (phone.replace(/\D/g, '').length < 8) return toast.error('Enter a valid phone number')
    setBusy(true)
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not send code')
      setDevCode(data.devCode ?? null)
      setStep('otp')
      toast.success('Code sent')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function verifyCode() {
    if (otp.length !== 6) return toast.error('Enter the 6-digit code')
    setBusy(true)
    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phone,
          code: otp,
          deviceFingerprint: getDeviceFingerprint(),
          deviceLabel: getDeviceLabel(),
          platform: 'web',
        }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Verification failed')
      // Returning users (PIN already set) skip straight to identity verification.
      setStep(data.hasPin ? 'verify' : 'pin')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  async function savePin() {
    if (!/^\d{6}$/.test(pin)) return toast.error('PIN must be 6 digits')
    if (pin !== pin2) return toast.error('PINs do not match')
    setBusy(true)
    try {
      const res = await fetch('/api/auth/set-pin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Could not set PIN')
      setStep('verify')
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  // ── phone ──
  if (step === 'phone') {
    return (
      <OnboardingSlide
        illustration="/illustrations/welcome.svg"
        icon={<Phone className="w-8 h-8" />}
        title="Enter your phone"
        subtitle="We'll text you a 6-digit code to get started."
        stepIndex={0}
        stepCount={STEP_COUNT}
        cta={{ label: busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Send code <ArrowRight className="w-4 h-4" /></>, onClick: sendCode, disabled: busy }}
        footer={<p className="text-sm text-gray-500">Already have an account? <Link href="/login" className="text-primary-600 font-medium">Log in</Link></p>}
      >
        <input className="input" inputMode="tel" placeholder="012-345 6789" value={phone} onChange={(e) => setPhone(e.target.value)} autoFocus />
      </OnboardingSlide>
    )
  }

  // ── otp ──
  if (step === 'otp') {
    return (
      <OnboardingSlide
        icon={<ShieldCheck className="w-8 h-8" />}
        title="Verify your number"
        subtitle={`Enter the code sent to ${phone}.`}
        stepIndex={1}
        stepCount={STEP_COUNT}
        onBack={() => setStep('phone')}
        cta={{ label: busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify', onClick: verifyCode, disabled: busy }}
        footer={<button className="text-sm text-gray-500" onClick={() => setStep('phone')} disabled={busy}>Change number</button>}
      >
        <input
          className="input text-center tracking-[0.4em] text-lg font-mono"
          inputMode="numeric"
          maxLength={6}
          placeholder="••••••"
          value={otp}
          onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
          autoFocus
        />
        {devCode && (
          <p className="mt-3 text-center text-xs text-amber-700 bg-amber-50 rounded-lg py-1.5">
            Dev code: <span className="font-mono font-semibold">{devCode}</span>
          </p>
        )}
      </OnboardingSlide>
    )
  }

  // ── pin ──
  if (step === 'pin') {
    return (
      <OnboardingSlide
        icon={<KeyRound className="w-8 h-8" />}
        title="Create your PIN"
        subtitle="A 6-digit PIN secures your wallet."
        stepIndex={2}
        stepCount={STEP_COUNT}
        onBack={() => setStep('otp')}
        cta={{ label: busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Set PIN', onClick: savePin, disabled: busy }}
      >
        <div className="space-y-3">
          <input className="input text-center tracking-[0.4em] text-lg font-mono pin-mask" inputMode="numeric" type="text" autoComplete="off" data-1p-ignore data-lpignore="true" maxLength={6} placeholder="New PIN" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))} autoFocus />
          <input className="input text-center tracking-[0.4em] text-lg font-mono pin-mask" inputMode="numeric" type="text" autoComplete="off" data-1p-ignore data-lpignore="true" maxLength={6} placeholder="Confirm PIN" value={pin2} onChange={(e) => setPin2(e.target.value.replace(/\D/g, '').slice(0, 6))} />
        </div>
      </OnboardingSlide>
    )
  }

  // ── verify: face liveness (full-screen, breaks out of the slide) ──
  if (step === 'verify' && (kyc.substep === 'liveness')) {
    return <FaceLivenessLazy key={kyc.livenessAttempt} onCapture={kyc.onCapture} onClose={() => setStep('pin')} />
  }

  // ── verify: ID details ──
  if (step === 'verify' && kyc.substep === 'details') {
    return (
      <OnboardingSlide
        icon={<UserCheck className="w-8 h-8" />}
        title="Your details"
        subtitle="Verify your identity to unlock the Standard wallet (up to RM10,000) and remittance."
        stepIndex={4}
        stepCount={STEP_COUNT}
        onBack={kyc.retry}
        cta={{ label: kyc.busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit verification', onClick: kyc.submit, disabled: kyc.busy }}
      >
        <div className="space-y-3">
          <input className="input" placeholder="Full name (as in passport)" value={kyc.fields.fullName} onChange={(e) => kyc.set.fullName(e.target.value)} />
          <input className="input" placeholder="Nationality (ISO code, e.g. BGD)" maxLength={3} value={kyc.fields.nationality} onChange={(e) => kyc.set.nationality(e.target.value)} />
          <label className="block text-xs text-gray-500 text-left">Date of birth
            <input className="input mt-1" type="date" value={kyc.fields.dateOfBirth} onChange={(e) => kyc.set.dateOfBirth(e.target.value)} />
          </label>
          <select className="input" value={kyc.fields.idType} onChange={(e) => kyc.set.idType(e.target.value)}>
            <option value="PASSPORT">Passport</option>
            <option value="MYKAD">MyKad</option>
            <option value="MYPR">MyPR</option>
            <option value="MYKAS">MyKAS</option>
          </select>
          <input className="input" placeholder="ID / passport number" value={kyc.fields.idNumber} onChange={(e) => kyc.set.idNumber(e.target.value)} />
        </div>
      </OnboardingSlide>
    )
  }

  // ── verify: rejected ──
  if (step === 'verify' && kyc.substep === 'rejected') {
    return (
      <OnboardingSlide
        icon={<XCircle className="w-12 h-12 text-red-500" />}
        title="Verification needs another try"
        subtitle="We couldn't confirm your details. Please retry in good lighting with a clear ID."
        stepIndex={4}
        stepCount={STEP_COUNT}
        cta={{ label: 'Try again', onClick: kyc.retry }}
      />
    )
  }

  // ── done ──
  return (
    <OnboardingSlide
      icon={<CheckCircle2 className="w-12 h-12 text-green-500" />}
      title="You're all set"
      subtitle="Your MegaPay wallet is verified and ready — Standard limits unlocked."
      stepIndex={5}
      stepCount={STEP_COUNT}
      cta={{ label: 'Go to wallet', onClick: () => router.push('/app') }}
    />
  )
}
