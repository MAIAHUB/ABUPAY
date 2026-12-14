import { BackHeader } from '@/components/app/BackHeader'

export const dynamic = 'force-dynamic'

export default function Terms() {
  return (
    <div className="max-w-md mx-auto px-5 py-6">
      <BackHeader title="Terms & Conditions" />
      <div className="card prose prose-sm text-gray-600 space-y-3">
        <p>MegaPay (operated by Aleey Innovation) is an e-money service provided under a licence issued by Bank Negara Malaysia.</p>
        <p>By using MegaPay you agree to hold e-money within the limits of your wallet tier, to provide accurate identity information for KYC, and to keep your PIN and device secure.</p>
        <p>Funds held in your wallet are safeguarded in a trust account. Remittance and FX rates are indicative until a transfer is confirmed.</p>
        <p className="text-xs text-gray-400">This is placeholder copy for development. Final T&amp;C will be provided by the operator&apos;s legal/compliance team.</p>
      </div>
    </div>
  )
}
