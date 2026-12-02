'use client'

import { createContext, useContext, useState, useCallback } from 'react'
import type { Admin } from '@/lib/admin/auth'
import { AdminSidebar } from './AdminSidebar'
import { AdminHeader } from './AdminHeader'

const AdminContext = createContext<Admin | null>(null)
export const useAdmin = () => useContext(AdminContext)

/** Server-driven shell: the (authed) layout resolves `admin` via getAdmin() and passes it in. */
export function AdminShell({ admin, children }: { admin: Admin; children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  const closeSidebar = useCallback(() => setSidebarOpen(false), [])
  const toggleSidebar = useCallback(() => setSidebarOpen((p) => !p), [])
  const toggleCollapse = useCallback(() => setSidebarCollapsed((p) => !p), [])

  return (
    <AdminContext.Provider value={admin}>
      <div className="flex h-screen overflow-hidden bg-gray-50">
        <AdminSidebar
          role={admin.role}
          isOpen={sidebarOpen}
          isCollapsed={sidebarCollapsed}
          onClose={closeSidebar}
          onToggleCollapse={toggleCollapse}
        />
        <div className="flex flex-1 flex-col overflow-hidden">
          <AdminHeader admin={admin} onToggleSidebar={toggleSidebar} />
          <main className="flex-1 overflow-y-auto">
            <div className="p-6 lg:p-8">{children}</div>
          </main>
        </div>
      </div>
    </AdminContext.Provider>
  )
}
