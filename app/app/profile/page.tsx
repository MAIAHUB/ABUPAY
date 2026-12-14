import { redirect } from 'next/navigation'
import Link from 'next/link'
import { User, AtSign, Star, ShieldCheck, Lock, Smartphone, Gift, FileText, HelpCircle, ChevronRight, HandCoins, Repeat } from 'lucide-react'
import { getViewer } from '@/lib/auth/viewer'
import { AppTopBar } from '@/components/app/AppTopBar'
import { LogoutButton } from '@/components/app/LogoutButton'

export const dynamic = 'force-dynamic'

const menu = [
  { href: '/app/profile/edit', icon: User, label: 'My Profile', desc: 'Name, email, language' },
  { href: '/app/profile/duitnow', icon: AtSign, label: 'My DuitNow', desc: 'Registered DuitNow IDs' },
  { href: '/app/profile/favourites', icon: Star, label: 'DuitNow Favourites', desc: 'Saved recipients' },
  { href: '/app/profile/security', icon: ShieldCheck, label: 'Set Security', desc: 'Change PIN' },
  { href: '/app/profile/security', icon: Lock, label: 'PIN-less Payment', desc: 'Pay small amounts without a PIN' },
  { href: '/app/profile/devices', icon: Smartphone, label: 'Devices', desc: 'Trusted devices' },
  { href: '/app/requests', icon: HandCoins, label: 'Money Requests', desc: 'Requests to pay or sent' },
  { href: '/app/autodebit', icon: Repeat, label: 'Auto Debit', desc: 'Recurring payments' },
  { href: '/app/profile/points', icon: Gift, label: 'Points & Rebates', desc: 'Your rewards' },
  { href: '/app/terms', icon: FileText, label: 'Terms & Conditions', desc: '' },
  { href: '/app/help', icon: HelpCircle, label: 'Help Centre', desc: '' },
]

export default async function ProfileTab() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')
  const tier = viewer.wallet?.tier ?? 'BASIC'

  return (
    <div className="max-w-md mx-auto px-5 py-6 space-y-5">
      <AppTopBar />

      <div className="card flex items-center gap-4">
        <span className="grid place-items-center w-14 h-14 rounded-full bg-primary-500 text-white text-xl font-semibold">
          {(viewer.name ?? viewer.phoneE164).charAt(0).toUpperCase()}
        </span>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-gray-900 truncate">{viewer.name ?? 'MegaPay Member'}</div>
          <div className="text-sm text-gray-500">{viewer.phoneE164}</div>
        </div>
        <span className="badge badge-primary">{tier === 'STANDARD' ? 'Standard' : 'Basic'}</span>
      </div>

      <div className="card divide-y divide-gray-100 py-0">
        {menu.map((m) => (
          <Link key={m.label} href={m.href} className="flex items-center gap-3 py-3.5">
            <span className="grid place-items-center w-9 h-9 rounded-full bg-primary-50 text-primary-600"><m.icon className="w-4 h-4" /></span>
            <div className="flex-1 min-w-0">
              <div className="font-medium text-gray-900">{m.label}</div>
              {m.desc && <div className="text-xs text-gray-400">{m.desc}</div>}
            </div>
            <ChevronRight className="w-4 h-4 text-gray-300" />
          </Link>
        ))}
      </div>

      <LogoutButton />
    </div>
  )
}
