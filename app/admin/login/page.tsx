'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Mail, Lock, LogIn, Loader2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Logo } from '@/components/app/Logo'

export default function AdminLogin() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Login failed')
      router.push('/admin')
      router.refresh()
    } catch (err) {
      toast.error((err as Error).message)
      setBusy(false)
    }
  }

  return (
    <main className="min-h-screen bg-brand-bg flex flex-col">
      <div className="w-full max-w-sm mx-auto px-5 py-10 flex-1 flex flex-col justify-center">
        <div className="flex flex-col items-center gap-2 mb-6">
          <Logo className="h-12 w-auto" />
          <p className="text-sm text-gray-500">Back-office</p>
        </div>

        <form onSubmit={submit} className="card space-y-4 animate-slide-up">
          <div>
            <h1 className="text-xl font-semibold text-gray-900">Admin sign in</h1>
            <p className="text-sm text-gray-500 mt-1">Authorized operators only.</p>
          </div>
          <label className="block">
            <span className="section-label">Email</span>
            <div className="relative mt-1">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input className="input pl-9" type="email" autoComplete="username" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus required />
            </div>
          </label>
          <label className="block">
            <span className="section-label">Password</span>
            <div className="relative mt-1">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input className="input pl-9" type="password" autoComplete="current-password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
          </label>
          <button type="submit" className="btn btn-primary btn-lg w-full" disabled={busy}>
            {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><LogIn className="w-4 h-4" /> Sign in</>}
          </button>
        </form>
      </div>
    </main>
  )
}
