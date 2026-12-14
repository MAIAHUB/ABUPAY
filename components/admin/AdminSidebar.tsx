'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  ShieldCheck,
  Globe,
  Users,
  ArrowLeftRight,
  ScrollText,
  Banknote,
  SlidersHorizontal,
  UserCog,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'
import type { AdminRole } from '@prisma/client'
import { Logo } from '@/components/app/Logo'
import { cn } from '@/lib/cn'

interface NavItem {
  label: string
  href: string
  icon: React.ElementType
  roles?: AdminRole[] // undefined = visible to all roles
}
interface NavSection {
  title: string
  items: NavItem[]
}

const NAV: NavSection[] = [
  {
    title: 'Overview',
    items: [{ label: 'Dashboard', href: '/admin', icon: LayoutDashboard }],
  },
  {
    title: 'Compliance',
    items: [
      { label: 'KYC review', href: '/admin/kyc', icon: ShieldCheck },
      { label: 'AML / Remittance', href: '/admin/aml', icon: Globe },
    ],
  },
  {
    title: 'Operations',
    items: [
      { label: 'Users', href: '/admin/users', icon: Users },
      { label: 'Transactions', href: '/admin/transactions', icon: ArrowLeftRight },
      { label: 'Salary', href: '/admin/salary', icon: Banknote },
      { label: 'Audit log', href: '/admin/audit', icon: ScrollText },
    ],
  },
  {
    title: 'Settings',
    items: [
      { label: 'Tier limits', href: '/admin/tier-limits', icon: SlidersHorizontal },
      { label: 'Admins', href: '/admin/admins', icon: UserCog, roles: ['SUPER_ADMIN'] },
    ],
  },
]

export function AdminSidebar({
  role,
  isOpen,
  isCollapsed,
  onClose,
  onToggleCollapse,
}: {
  role: AdminRole
  isOpen: boolean
  isCollapsed: boolean
  onClose: () => void
  onToggleCollapse: () => void
}) {
  const pathname = usePathname()

  const sections = NAV.map((s) => ({
    ...s,
    items: s.items.filter((i) => !i.roles || i.roles.includes(role)),
  })).filter((s) => s.items.length > 0)

  // Longest-matching href so a child route doesn't also light up its parent.
  const allHrefs = sections.flatMap((s) => s.items.map((i) => i.href))
  const activeHref = allHrefs
    .filter((h) => pathname === h || pathname.startsWith(h + '/'))
    .sort((a, b) => b.length - a.length)[0]

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black/50 transition-opacity lg:hidden" onClick={onClose} aria-hidden="true" />
      )}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex flex-col border-r border-gray-200 bg-white transition-all duration-300',
          isOpen ? 'translate-x-0' : '-translate-x-full',
          'lg:translate-x-0 lg:static lg:z-auto',
          isCollapsed ? 'lg:w-[72px]' : 'lg:w-64',
          'w-64',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-gray-200 px-4">
          <Logo markOnly={isCollapsed} className={isCollapsed ? 'h-6 w-auto mx-auto' : 'h-7 w-auto'} />
          <button onClick={onClose} className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 lg:hidden" aria-label="Close sidebar">
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {sections.map((section) => (
            <div key={section.title} className="mb-6">
              {!isCollapsed ? (
                <p className="mb-2 px-3 section-label">{section.title}</p>
              ) : (
                <div className="mb-2 border-b border-gray-100" />
              )}
              <ul className="space-y-1">
                {section.items.map((item) => {
                  const Icon = item.icon
                  const active = item.href === activeHref
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        title={isCollapsed ? item.label : undefined}
                        className={cn(
                          'group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                          active ? 'bg-primary-50 text-primary-700' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                          isCollapsed && 'justify-center px-2',
                        )}
                      >
                        <Icon className={cn('h-5 w-5 flex-shrink-0 transition-colors', active ? 'text-primary-500' : 'text-gray-400 group-hover:text-gray-600')} />
                        {!isCollapsed && <span>{item.label}</span>}
                        {active && !isCollapsed && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-primary-500" />}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-gray-200 p-3">
          <button
            onClick={onToggleCollapse}
            className="hidden w-full items-center justify-center gap-2 rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 lg:flex"
            aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? <ChevronRight className="h-4 w-4" /> : (<><ChevronLeft className="h-4 w-4" /><span className="text-xs">Collapse</span></>)}
          </button>
        </div>
      </aside>
    </>
  )
}
