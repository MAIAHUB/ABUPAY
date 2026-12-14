'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Bell, LogOut } from 'lucide-react'
import { useNotifications } from './NotificationProvider'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'

export function AppTopBar() {
  const router = useRouter()
  const { unread } = useNotifications()

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
  }

  return (
    <header className="flex items-center justify-between">
      <Logo className="h-10 w-auto" />
      <div className="flex items-center gap-1">
        <ThemeToggle />
        <Link href="/app/notifications" className="relative p-2 rounded-lg hover:bg-gray-100" aria-label="Notifications">
          <Bell className="w-5 h-5 text-gray-600" />
          {unread > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-accent-500 text-white text-[10px] font-semibold grid place-items-center">
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </Link>
        <button onClick={logout} className="p-2 rounded-lg hover:bg-gray-100" aria-label="Log out">
          <LogOut className="w-5 h-5 text-gray-600" />
        </button>
      </div>
    </header>
  )
}
