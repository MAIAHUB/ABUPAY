'use client'

import { CheckCircle2 } from 'lucide-react'
import { Logo } from '@/components/app/Logo'
import { formatMYR } from '@/lib/money'

/** Payment receipt — MegaPay logo + amount + party + reference + time. */
export function Receipt({
  amountSen,
  to,
  reference,
  note,
  headline = 'Payment successful',
}: {
  amountSen: string
  to: string
  reference?: string
  note?: string
  headline?: string
}) {
  const when = new Date().toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  return (
    <div className="text-center">
      <div className="flex justify-center mb-3"><Logo className="h-7 w-auto" /></div>
      <CheckCircle2 className="w-12 h-12 text-green-500 mx-auto" />
      <p className="mt-2 text-sm text-gray-500">{headline}</p>
      <p className="text-3xl font-bold text-gray-900 tabular-nums mt-1">{formatMYR(BigInt(amountSen))}</p>

      <dl className="mt-5 text-left text-sm border-t border-gray-100 divide-y divide-gray-100">
        <Row label="To" value={to} />
        {note ? <Row label="Note" value={note} /> : null}
        {reference ? <Row label="Reference" value={reference} mono /> : null}
        <Row label="Date" value={when} />
        <Row label="Status" value="Completed" />
      </dl>
    </div>
  )
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2.5">
      <dt className="text-gray-500">{label}</dt>
      <dd className={`font-medium text-gray-900 ${mono ? 'font-mono text-xs' : ''}`}>{value}</dd>
    </div>
  )
}
