'use client'

import { useEffect, useState } from 'react'
import { Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { BackHeader } from '@/components/app/BackHeader'

const LANGS = [
  { v: 'en', l: 'English' }, { v: 'ms', l: 'Bahasa Melayu' }, { v: 'bn', l: 'বাংলা (Bengali)' },
  { v: 'id', l: 'Bahasa Indonesia' }, { v: 'ne', l: 'नेपाली (Nepali)' }, { v: 'my', l: 'မြန်မာ (Burmese)' },
]

export default function EditProfile() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [language, setLanguage] = useState('en')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch('/api/auth/me', { cache: 'no-store' }).then((r) => r.json()).then((d) => {
      setName(d.name ?? ''); setEmail(d.email ?? ''); setLanguage(d.preferredLanguage ?? 'en'); setPhone(d.phoneE164 ?? '')
    })
  }, [])

  async function save() {
    setBusy(true)
    try {
      const res = await fetch('/api/profile', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, email, preferredLanguage: language }) })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')
      toast.success('Profile saved')
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }

  return (
    <div className="max-w-md mx-auto px-5 py-6">
      <BackHeader title="My Profile" />
      <div className="card space-y-3">
        <label className="block text-xs text-gray-500">Phone (cannot change)
          <input className="input mt-1 bg-gray-50" value={phone} disabled />
        </label>
        <label className="block text-xs text-gray-500">Full name
          <input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" />
        </label>
        <label className="block text-xs text-gray-500">Email
          <input className="input mt-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </label>
        <label className="block text-xs text-gray-500">Language
          <select className="input mt-1" value={language} onChange={(e) => setLanguage(e.target.value)}>
            {LANGS.map((l) => <option key={l.v} value={l.v}>{l.l}</option>)}
          </select>
        </label>
        <button className="btn btn-primary btn-lg w-full" disabled={busy} onClick={save}>
          {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save'}
        </button>
      </div>
    </div>
  )
}
