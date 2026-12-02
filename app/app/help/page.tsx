import { BackHeader } from '@/components/app/BackHeader'
import { Mail, Phone, MessageCircle } from 'lucide-react'

export const dynamic = 'force-dynamic'

const faqs = [
  { q: 'How do I upgrade to a Standard wallet?', a: 'Go to Home → Upgrade to Standard and complete the face + ID verification.' },
  { q: 'Why can’t I send money abroad?', a: 'Remittance requires a Standard wallet. Verify your identity to unlock it.' },
  { q: 'I forgot my PIN.', a: 'Contact support to reset your PIN after identity re-verification.' },
  { q: 'When does my salary arrive?', a: 'Salary is credited the moment your employer processes payroll — you’ll get a notification.' },
]

export default function Help() {
  return (
    <div className="max-w-md mx-auto px-5 py-6 space-y-4">
      <BackHeader title="Help Centre" />

      <div className="card grid grid-cols-3 gap-2 text-center">
        <a href="tel:+60300000000" className="flex flex-col items-center gap-1 py-2 text-primary-700"><span className="grid place-items-center w-10 h-10 rounded-full bg-primary-50"><Phone className="w-4 h-4" /></span><span className="text-[11px]">Call</span></a>
        <a href="mailto:support@abupay.my" className="flex flex-col items-center gap-1 py-2 text-primary-700"><span className="grid place-items-center w-10 h-10 rounded-full bg-primary-50"><Mail className="w-4 h-4" /></span><span className="text-[11px]">Email</span></a>
        <div className="flex flex-col items-center gap-1 py-2 text-primary-700"><span className="grid place-items-center w-10 h-10 rounded-full bg-primary-50"><MessageCircle className="w-4 h-4" /></span><span className="text-[11px]">Chat</span></div>
      </div>

      <div className="card divide-y divide-gray-100">
        {faqs.map((f) => (
          <details key={f.q} className="py-3">
            <summary className="font-medium text-gray-900 cursor-pointer list-none">{f.q}</summary>
            <p className="text-sm text-gray-500 mt-1.5">{f.a}</p>
          </details>
        ))}
      </div>
    </div>
  )
}
