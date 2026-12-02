import { redirect } from 'next/navigation'
import Link from 'next/link'
import { ShieldCheck, ArrowUpRight } from 'lucide-react'
import { prisma } from '@/lib/db'
import { getViewer } from '@/lib/auth/viewer'
import { getActivities } from '@/lib/wallet/operations'
import { getLimit } from '@/lib/wallet/limits'
import { AppTopBar } from '@/components/app/AppTopBar'
import { ActionBar } from '@/components/app/ActionBar'
import { ActivityList } from '@/components/app/ActivityList'
import { BalanceCard } from '@/components/app/BalanceCard'
import { HomeBanners } from '@/components/app/HomeBanners'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const viewer = await getViewer()
  if (!viewer) redirect('/login')
  // eKYC is mandatory — unverified users are sent to finish identity verification before
  // reaching the wallet. /app/kyc itself is not gated (it's where they complete it).
  if (viewer.kycStatus !== 'APPROVED') redirect('/app/kyc')

  const tier = viewer.wallet?.tier ?? 'BASIC'
  const [activities, maxBalance, primaryDuitNow] = await Promise.all([
    getActivities(viewer.id, 5),
    getLimit(tier, 'MAX_BALANCE'),
    prisma.duitNowId.findFirst({ where: { userId: viewer.id, isPrimary: true } }),
  ])

  return (
    <div className="max-w-md mx-auto px-5 py-6 space-y-5">
      <AppTopBar />

      {/* Balance */}
      <BalanceCard
        name={viewer.name ?? viewer.phoneE164}
        balanceSen={viewer.balance.toString()}
        tier={tier}
        maxBalanceSen={maxBalance !== null ? maxBalance.toString() : null}
        duitNowId={primaryDuitNow?.proxyValue ?? null}
        phoneE164={viewer.phoneE164}
      />

      {/* Quick actions */}
      <ActionBar />

      {/* Promo banners */}
      <HomeBanners />

      {/* Upgrade / KYC */}
      {tier !== 'STANDARD' && (
        <Link href="/app/kyc" className="card flex items-center gap-3 hover:shadow-md transition-all">
          <span className="grid place-items-center w-10 h-10 rounded-xl bg-primary-50 text-primary-600">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div className="flex-1">
            <div className="font-semibold text-gray-900">Upgrade to Standard</div>
            <div className="text-sm text-gray-500">
              Verify your identity to hold up to RM10,000 and send money home.
            </div>
          </div>
          <ArrowUpRight className="w-5 h-5 text-gray-400" />
        </Link>
      )}

      {/* Recent activity */}
      <section className="card">
        <div className="flex items-center justify-between mb-1">
          <h2 className="font-semibold text-gray-900">My Activities</h2>
          <Link href="/app/activity" className="text-sm text-primary-600 font-medium">See all</Link>
        </div>
        <ActivityList items={activities} />
      </section>
    </div>
  )
}
