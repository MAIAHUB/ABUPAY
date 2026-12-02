import { redirect } from 'next/navigation'
import { getAdmin } from '@/lib/admin/auth'
import { prisma } from '@/lib/db'
import { PageHeader } from '@/components/admin/PageHeader'
import { AdminsClient, type AdminRow } from './AdminsClient'

export const dynamic = 'force-dynamic'

export default async function AdminsPage() {
  const me = await getAdmin()
  if (!me) redirect('/admin/login')
  // Defense-in-depth: only SUPER_ADMIN manages admins (sidebar already hides this).
  if (me.role !== 'SUPER_ADMIN') {
    return (
      <div>
        <PageHeader eyebrow="Settings" title="Admins" />
        <p className="text-sm text-gray-500">You don’t have permission to manage admins.</p>
      </div>
    )
  }

  const admins = await prisma.adminUser.findMany({ orderBy: { createdAt: 'asc' } })
  const rows: AdminRow[] = admins.map((a) => ({
    id: a.id,
    email: a.email,
    name: a.name,
    role: a.role,
    status: a.status,
    lastLoginAt: a.lastLoginAt ? a.lastLoginAt.toISOString().slice(0, 16).replace('T', ' ') : null,
    isSelf: a.id === me.id,
  }))

  return (
    <div>
      <PageHeader eyebrow="Settings" title="Admins" description="Manage back-office operator accounts." />
      <AdminsClient rows={rows} />
    </div>
  )
}
