'use client'

import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'

export function LogoutButton() {
  const router = useRouter()
  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }
  return (
    <button onClick={logout} className="btn btn-outline w-full text-red-600 border-red-200 hover:bg-red-50">
      <LogOut className="w-4 h-4" /> Log out
    </button>
  )
}
