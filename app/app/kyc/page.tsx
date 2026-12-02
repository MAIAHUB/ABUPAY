'use client'

import { useRouter } from 'next/navigation'
import { Loader2, ShieldCheck, CheckCircle2, XCircle } from 'lucide-react'
import { BackHeader } from '@/components/app/BackHeader'
import { useKycVerification, FaceLivenessLazy } from '@/components/kyc/useKycVerification'

export default function KycPage() {
  const router = useRouter()
  const kyc = useKycVerification()

  // Liveness is a full-screen immersive camera (like the QR scanner) — render it on its own.
  if (kyc.substep === 'liveness') {
    return <FaceLivenessLazy key={kyc.livenessAttempt} onCapture={kyc.onCapture} onClose={() => router.push('/app')} />
  }

  return (
    <main className="min-h-screen bg-brand-bg">
      <div className="max-w-md mx-auto px-5 py-6">
        <BackHeader href="/app" />

        <div className="card space-y-5">
          <div className="flex items-center gap-3">
            <span className="grid place-items-center w-10 h-10 rounded-xl bg-primary-50 text-primary-600">
              <ShieldCheck className="w-5 h-5" />
            </span>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">Verify your identity</h1>
              <p className="text-sm text-gray-500">Unlock the Standard wallet (up to RM10,000) and remittance.</p>
            </div>
          </div>

          {kyc.substep === 'details' && (
            <div className="space-y-3">
              <p className="text-sm text-gray-500">Step 2 of 2 · Your details</p>
              <input className="input" placeholder="Full name (as in passport)" value={kyc.fields.fullName} onChange={(e) => kyc.set.fullName(e.target.value)} />
              <input className="input" placeholder="Nationality (ISO code, e.g. BGD)" maxLength={3} value={kyc.fields.nationality} onChange={(e) => kyc.set.nationality(e.target.value)} />
              <label className="block text-xs text-gray-500">Date of birth
                <input className="input mt-1" type="date" value={kyc.fields.dateOfBirth} onChange={(e) => kyc.set.dateOfBirth(e.target.value)} />
              </label>
              <select className="input" value={kyc.fields.idType} onChange={(e) => kyc.set.idType(e.target.value)}>
                <option value="PASSPORT">Passport</option>
                <option value="MYKAD">MyKad</option>
                <option value="MYPR">MyPR</option>
                <option value="MYKAS">MyKAS</option>
              </select>
              <input className="input" placeholder="ID / passport number" value={kyc.fields.idNumber} onChange={(e) => kyc.set.idNumber(e.target.value)} />
              <button className="btn btn-primary btn-lg w-full" onClick={kyc.submit} disabled={kyc.busy}>
                {kyc.busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Submit verification'}
              </button>
            </div>
          )}

          {kyc.substep === 'approved' && (
            <div className="text-center space-y-3 py-2">
              <CheckCircle2 className="w-14 h-14 text-green-500 mx-auto" />
              <h2 className="text-lg font-semibold text-gray-900">You&apos;re verified</h2>
              <p className="text-sm text-gray-500">Your wallet is now Standard. You can hold up to RM10,000 and send money home.</p>
              <button className="btn btn-primary w-full" onClick={() => router.push('/app')}>Go to wallet</button>
            </div>
          )}

          {kyc.substep === 'rejected' && (
            <div className="text-center space-y-3 py-2">
              <XCircle className="w-14 h-14 text-red-500 mx-auto" />
              <h2 className="text-lg font-semibold text-gray-900">Verification needs another try</h2>
              <p className="text-sm text-gray-500">We couldn&apos;t confirm your details. Please retry in good lighting with a clear ID.</p>
              <button className="btn btn-outline w-full" onClick={kyc.retry}>Try again</button>
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
