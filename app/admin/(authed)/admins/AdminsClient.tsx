'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import toast from 'react-hot-toast'
import { Loader2, Plus, Copy } from 'lucide-react'
import { DataTable, type Column } from '@/components/admin/DataTable'
import { StatusBadge } from '@/components/admin/StatusBadge'
import { Modal } from '@/components/admin/Modal'
import { tone } from '@/lib/admin/status-tone'
import { createAdmin, setAdminStatus, resetAdminPassword } from '@/lib/admin/admins'

export interface AdminRow {
  id: string
  email: string
  name: string
  role: string
  status: string
  lastLoginAt: string | null
  isSelf: boolean
}

const ROLES = ['SUPER_ADMIN', 'COMPLIANCE', 'OPERATOR', 'SUPPORT']

export function AdminsClient({ rows }: { rows: AdminRow[] }) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [addOpen, setAddOpen] = useState(false)
  const [issued, setIssued] = useState<{ email: string; password: string } | null>(null)
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [role, setRole] = useState('SUPPORT')

  function refresh() { router.refresh() }

  function add() {
    startTransition(async () => {
      const res = await createAdmin({ email, name, role })
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      setIssued({ email, password: res.password })
      setAddOpen(false)
      setEmail(''); setName(''); setRole('SUPPORT')
      refresh()
    })
  }

  function toggleStatus(r: AdminRow) {
    startTransition(async () => {
      const res = await setAdminStatus(r.id, r.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE')
      if (!res.ok) { toast.error(res.error); return }
      toast.success('Updated')
      refresh()
    })
  }

  function resetPwd(r: AdminRow) {
    startTransition(async () => {
      const res = await resetAdminPassword(r.id)
      if (!res.ok) { toast.error(res.error); return }
      setIssued({ email: r.email, password: res.password })
      refresh()
    })
  }

  const columns: Column<AdminRow>[] = [
    { key: 'name', header: 'Name' },
    { key: 'email', header: 'Email' },
    { key: 'role', header: 'Role', render: (r) => <StatusBadge label={r.role} tone={r.role === 'SUPER_ADMIN' ? 'info' : 'neutral'} /> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge label={r.status} tone={tone(r.status)} /> },
    { key: 'lastLoginAt', header: 'Last login', render: (r) => r.lastLoginAt ?? '—' },
    {
      key: 'actions', header: '', render: (r) => (
        <div className="flex gap-2">
          <button className="btn btn-sm btn-outline" disabled={pending} onClick={() => resetPwd(r)}>Reset pwd</button>
          {!r.isSelf && (
            <button className="btn btn-sm btn-outline" disabled={pending} onClick={() => toggleStatus(r)}>{r.status === 'ACTIVE' ? 'Disable' : 'Enable'}</button>
          )}
        </div>
      ),
    },
  ]

  return (
    <>
      <div className="flex justify-end mb-4">
        <button className="btn btn-primary btn-sm" onClick={() => setAddOpen(true)}><Plus className="w-4 h-4" /> Add admin</button>
      </div>

      <DataTable columns={columns} data={rows} emptyMessage="No admins" pageSize={20} />

      <Modal isOpen={addOpen} onClose={() => setAddOpen(false)} title="Add admin" size="sm">
        <div className="space-y-3">
          <label className="block"><span className="section-label">Name</span><input className="input mt-1" value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="block"><span className="section-label">Email</span><input className="input mt-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></label>
          <label className="block"><span className="section-label">Role</span>
            <select className="input mt-1" value={role} onChange={(e) => setRole(e.target.value)}>
              {ROLES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
          </label>
          <button className="btn btn-primary btn-lg w-full" disabled={pending} onClick={add}>
            {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create admin'}
          </button>
        </div>
      </Modal>

      <Modal isOpen={!!issued} onClose={() => setIssued(null)} title="One-time password" size="sm">
        {issued && (
          <div className="space-y-3">
            <p className="text-sm text-gray-500">Share this with <span className="font-medium text-gray-900">{issued.email}</span>. It won’t be shown again — they’ll set a new one on first login.</p>
            <div className="flex items-center gap-2 rounded-lg bg-gray-50 border border-gray-200 p-3">
              <code className="flex-1 font-mono text-sm">{issued.password}</code>
              <button className="btn btn-sm btn-outline" onClick={() => { navigator.clipboard.writeText(issued.password); toast.success('Copied') }}><Copy className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </Modal>
    </>
  )
}
