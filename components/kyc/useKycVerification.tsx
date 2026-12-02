'use client'

import { useState } from 'react'
import dynamic from 'next/dynamic'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import type { LivenessResult } from '@/components/kyc/FaceLiveness'

// Human uses browser/WebGL APIs — never render on the server. Shared SSR-safe wrapper so
// both the signup flow and /app/kyc import one lazy FaceLiveness.
export const FaceLivenessLazy = dynamic(
  () => import('@/components/kyc/FaceLiveness').then((m) => m.FaceLiveness),
  {
    ssr: false,
    loading: () => (
      <div className="fixed inset-0 z-50 bg-black grid place-items-center text-white/60">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    ),
  },
)

export type KycSubstep = 'liveness' | 'details' | 'approved' | 'rejected'

export interface KycFields {
  fullName: string
  nationality: string
  dateOfBirth: string
  idType: string
  idNumber: string
}

export interface KycVerification {
  substep: KycSubstep
  busy: boolean
  livenessAttempt: number // bump → remount FaceLiveness to retry
  fields: KycFields
  set: {
    fullName: (v: string) => void
    nationality: (v: string) => void
    dateOfBirth: (v: string) => void
    idType: (v: string) => void
    idNumber: (v: string) => void
  }
  onCapture: (r: LivenessResult) => Promise<void>
  submit: () => Promise<void>
  retry: () => void
}

/**
 * Shared eKYC state machine + API calls (liveness gate → details → submit → upgrade).
 * Presentation-independent: each consumer renders its own UI off `substep`/`fields`.
 * `onApproved` lets a consumer (e.g. signup) advance its own flow on approval; if omitted,
 * the hook simply lands on substep 'approved'.
 */
export function useKycVerification(opts?: { onApproved?: () => void }): KycVerification {
  const [substep, setSubstep] = useState<KycSubstep>('liveness')
  const [busy, setBusy] = useState(false)
  const [livenessAttempt, setLivenessAttempt] = useState(0)

  const [fullName, setFullName] = useState('')
  const [nationality, setNationality] = useState('')
  const [dateOfBirth, setDateOfBirth] = useState('')
  const [idType, setIdType] = useState('PASSPORT')
  const [idNumber, setIdNumber] = useState('')

  // Liveness GATE: validate + record server-side. Below threshold → cannot continue; retry.
  async function onCapture(r: LivenessResult) {
    setBusy(true)
    try {
      const res = await fetch('/api/kyc/liveness', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ livenessScore: r.score }),
      })
      const data = await res.json()
      if (!res.ok) {
        toast.error(data.error || 'Liveness check failed')
        setLivenessAttempt((n) => n + 1) // remount the camera to retry
        return
      }
      toast.success('Liveness confirmed')
      setSubstep('details')
    } catch {
      toast.error('Network error — please retry')
      setLivenessAttempt((n) => n + 1)
    } finally {
      setBusy(false)
    }
  }

  async function submit() {
    if (fullName.trim().length < 2) { toast.error('Enter your full name'); return }
    if (nationality.trim().length < 2) { toast.error('Enter nationality (e.g. BGD, IDN, NPL)'); return }
    if (!dateOfBirth) { toast.error('Enter date of birth'); return }
    if (idNumber.trim().length < 3) { toast.error('Enter your ID/passport number'); return }
    setBusy(true)
    try {
      const res = await fetch('/api/kyc/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          nationality: nationality.toUpperCase(),
          dateOfBirth,
          idType,
          idNumber,
        }),
      })
      const data = await res.json()
      if (res.status === 403 && data.code === 'LIVENESS_REQUIRED') {
        toast.error('Please complete the face check again.')
        setSubstep('liveness')
        setLivenessAttempt((n) => n + 1)
        return
      }
      if (!res.ok) throw new Error(data.error || 'Submission failed')

      if (data.status === 'APPROVED') {
        // Auto-upgrade to Standard on approval.
        await fetch('/api/wallet/upgrade', { method: 'POST' })
        setSubstep('approved')
        opts?.onApproved?.()
      } else {
        setSubstep('rejected')
      }
    } catch (e) {
      toast.error((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  function retry() {
    setSubstep('liveness')
    setLivenessAttempt((n) => n + 1)
  }

  return {
    substep,
    busy,
    livenessAttempt,
    fields: { fullName, nationality, dateOfBirth, idType, idNumber },
    set: {
      fullName: setFullName,
      nationality: setNationality,
      dateOfBirth: setDateOfBirth,
      idType: setIdType,
      idNumber: setIdNumber,
    },
    onCapture,
    submit,
    retry,
  }
}
