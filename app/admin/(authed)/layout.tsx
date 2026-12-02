import { redirect } from 'next/navigation'
import { getAdmin } from '@/lib/admin/auth'
import { AdminShell } from '@/components/admin/AdminShell'

export const dynamic = 'force-dynamic'

export default async function AdminAuthedLayout({ children }: { children: React.ReactNode }) {
  const admin = await getAdmin()
  if (!admin) redirect('/admin/login')
  return <AdminShell admin={admin}>{children}</AdminShell>
}
