'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Home, CreditCard, Globe, User, QrCode } from 'lucide-react'

const tabs = [
  { href: '/app', label: 'Home', icon: Home, exact: true },
  { href: '/app/card', label: 'Card', icon: CreditCard },
  { href: '/app/remittance', label: 'Send', icon: Globe },
  { href: '/app/profile', label: 'Profile', icon: User },
]

export function BottomTabBar() {
  const pathname = usePathname()
  const isActive = (href: string, exact?: boolean) => (exact ? pathname === href : pathname.startsWith(href))

  return (
    <nav className="fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur border-t border-gray-200 safe-bottom print:hidden">
      <div className="max-w-md mx-auto grid grid-cols-5 items-end px-2">
        {/* Left two tabs */}
        {tabs.slice(0, 2).map((t) => (
          <TabLink key={t.href} {...t} active={isActive(t.href, t.exact)} />
        ))}

        {/* Center Scan */}
        <Link href="/app/scan" className="flex flex-col items-center justify-end gap-1 pb-1 -mt-5" aria-label="Scan">
          <span className="w-14 h-14 rounded-full bg-primary-500 text-white shadow-lg grid place-items-center border-4 border-white">
            <QrCode className="w-6 h-6" />
          </span>
          <span className="text-[10px] font-medium text-primary-600">Scan</span>
        </Link>

        {/* Right two tabs */}
        {tabs.slice(2).map((t) => (
          <TabLink key={t.href} {...t} active={isActive(t.href, t.exact)} />
        ))}
      </div>
    </nav>
  )
}

function TabLink({ href, label, icon: Icon, active }: { href: string; label: string; icon: typeof Home; active: boolean }) {
  return (
    <Link href={href} className={`flex flex-col items-center justify-center gap-0.5 py-2.5 text-xs ${active ? 'text-primary-600' : 'text-gray-500'}`}>
      <Icon className="w-5 h-5" />
      <span className="font-medium">{label}</span>
    </Link>
  )
}
