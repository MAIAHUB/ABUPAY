'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Loader2, Banknote, Upload } from 'lucide-react'
import { runSalaryBatch, type SalaryResult } from '@/lib/admin/salary'

export function SalaryForms() {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <PayOneWorker />
      <BatchUpload />
    </div>
  )
}

function useRun() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [result, setResult] = useState<SalaryResult | null>(null)
  const run = (input: { employerName: string; lines: { phone: string; amount: string }[] }, onDone?: () => void) =>
    startTransition(async () => {
      const res = await runSalaryBatch(input)
      setResult(res)
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      toast.success(`Credited ${res.credited}, unmatched ${res.unmatched}`)
      onDone?.()
      router.refresh()
    })
  return { pending, result, run }
}

function PayOneWorker() {
  const { pending, result, run } = useRun()
  const [employer, setEmployer] = useState('')
  const [phone, setPhone] = useState('')
  const [amount, setAmount] = useState('')

  return (
    <div className="card">
      <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-3"><Banknote className="w-5 h-5 text-primary-500" /> Pay one worker</h2>
      <div className="space-y-3">
        <label className="block"><span className="section-label">Employer</span>
          <input className="input mt-1" placeholder="Acme Sdn Bhd" value={employer} onChange={(e) => setEmployer(e.target.value)} />
        </label>
        <label className="block"><span className="section-label">Worker phone</span>
          <input className="input mt-1" inputMode="tel" placeholder="012-345 6789" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <label className="block"><span className="section-label">Amount (RM)</span>
          <input className="input mt-1" inputMode="decimal" placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value.replace(/[^\d.]/g, ''))} />
        </label>
        <button className="btn btn-primary btn-lg w-full" disabled={pending} onClick={() => run({ employerName: employer, lines: [{ phone, amount }] }, () => { setPhone(''); setAmount('') })}>
          {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send salary'}
        </button>
        {result?.ok && <Outcome result={result} />}
      </div>
    </div>
  )
}

function BatchUpload() {
  const { pending, result, run } = useRun()
  const [employer, setEmployer] = useState('')
  const [csv, setCsv] = useState('')

  function submit() {
    const lines = csv
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean)
      .map((l) => {
        const [phone, amount] = l.split(/[,\t]/).map((s) => s.trim())
        return { phone: phone ?? '', amount: amount ?? '' }
      })
    if (lines.length === 0) {
      toast.error('Paste at least one line')
      return
    }
    run({ employerName: employer, lines }, () => setCsv(''))
  }

  return (
    <div className="card">
      <h2 className="font-semibold text-gray-900 flex items-center gap-2 mb-3"><Upload className="w-5 h-5 text-primary-500" /> Batch upload</h2>
      <div className="space-y-3">
        <label className="block"><span className="section-label">Employer</span>
          <input className="input mt-1" placeholder="Acme Sdn Bhd" value={employer} onChange={(e) => setEmployer(e.target.value)} />
        </label>
        <label className="block"><span className="section-label">Lines (one per row: phone,amount)</span>
          <textarea className="input mt-1 font-mono text-xs h-36" placeholder={'0123456789,1500\n0198887766,2000'} value={csv} onChange={(e) => setCsv(e.target.value)} />
        </label>
        <button className="btn btn-primary btn-lg w-full" disabled={pending} onClick={submit}>
          {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Process batch'}
        </button>
        {result?.ok && <Outcome result={result} />}
      </div>
    </div>
  )
}

function Outcome({ result }: { result: Extract<SalaryResult, { ok: true }> }) {
  return (
    <div className="rounded-lg bg-gray-50 border border-gray-200 p-3 text-sm">
      <p className="font-medium text-gray-900">{result.reference} · {result.status}</p>
      <p className="text-gray-600">Credited {result.credited} · Unmatched {result.unmatched}</p>
    </div>
  )
}
