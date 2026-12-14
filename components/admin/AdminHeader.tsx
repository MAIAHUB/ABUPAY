'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Menu, LogOut, ChevronDown } from 'lucide-react'
import type { Admin } from '@/lib/admin/auth'

const ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  COMPLIANCE: 'Compliance',
  OPERATOR: 'Operator',
  SUPPORT: 'Support',
}
const ROLE_BADGE: Record<string, string> = {
  SUPER_ADMIN: 'bg-purple-100 text-purple-700',
  COMPLIANCE: 'bg-primary-100 text-primary-700',
  OPERATOR: 'bg-accent-100 text-accent-700',
  SUPPORT: 'bg-green-100 text-green-700',
}

function initials(name: string): string {
  return name.split(' ').filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?'
}

export function AdminHeader({ admin, onToggleSidebar }: { admin: Admin; onToggleSidebar: () => void }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  async function logout() {
    setLoggingOut(true)
    try {
      await fetch('/api/admin/logout', { method: 'POST' })
    } finally {
      router.push('/admin/login')
    }
  }

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-gray-200 bg-white px-4 lg:px-6">
      <div className="flex items-center gap-3">
        <button onClick={onToggleSidebar} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 lg:hidden" aria-label="Toggle sidebar">
          <Menu className="h-5 w-5" />
        </button>
        <span className="text-sm font-medium text-gray-700">MegaPay Admin</span>
      </div>

      <div className="relative">
        <button onClick={() => setOpen((p) => !p)} className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-gray-100" aria-haspopup="true" aria-expanded={open}>
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-100 text-primary-700">
            <span className="text-xs font-semibold">{initials(admin.name)}</span>
          </div>
          <div className="hidden text-left md:block">
            <p className="text-sm font-medium text-gray-700">{admin.name}</p>
            <span className={`inline-block rounded px-1.5 py-0.5 text-xs font-semibold ${ROLE_BADGE[admin.role] ?? 'bg-gray-100 text-gray-600'}`}>
              {ROLE_LABELS[admin.role] ?? admin.role}
            </span>
          </div>
          <ChevronDown className="hidden h-4 w-4 text-gray-400 md:block" />
        </button>

        {open && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} aria-hidden="true" />
            <div className="absolute right-0 z-20 mt-2 w-56 rounded-lg border border-gray-200 bg-white shadow-lg">
              <div className="border-b border-gray-100 px-4 py-3">
                <p className="truncate text-sm font-medium text-gray-900">{admin.name}</p>
                <p className="truncate text-xs text-gray-500">{admin.email}</p>
                <span className={`mt-1 inline-block rounded px-1.5 py-0.5 text-xs font-semibold ${ROLE_BADGE[admin.role] ?? 'bg-gray-100 text-gray-600'}`}>
                  {ROLE_LABELS[admin.role] ?? admin.role}
                </span>
              </div>
              <div className="py-1">
                <button onClick={logout} disabled={loggingOut} className="flex w-full items-center gap-2 px-4 py-2 text-sm text-red-600 hover:bg-red-50 disabled:opacity-60">
                  <LogOut className="h-4 w-4" />
                  {loggingOut ? 'Signing out…' : 'Sign out'}
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </header>
  )
}
