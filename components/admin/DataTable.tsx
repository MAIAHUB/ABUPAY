'use client'

import { useState, useMemo } from 'react'
import { cn } from '@/lib/cn'

export interface Column<T> {
  key: string
  header: string
  render?: (item: T, index: number) => React.ReactNode
  className?: string
}

interface DataTableProps<T> {
  columns: Column<T>[]
  data: T[]
  pageSize?: number
  searchable?: boolean
  searchPlaceholder?: string
  emptyMessage?: string
  keyExtractor?: (item: T) => string
}

export function DataTable<T>({
  columns,
  data,
  pageSize = 12,
  searchable = false,
  searchPlaceholder = 'Search…',
  emptyMessage = 'No data',
  keyExtractor,
}: DataTableProps<T>) {
  const [page, setPage] = useState(1)
  const [query, setQuery] = useState('')

  // Client-side substring search across stringified row values.
  const filtered = useMemo(() => {
    if (!searchable || !query.trim()) return data
    const q = query.toLowerCase()
    return data.filter((row) => Object.values(row as Record<string, unknown>).some((v) => String(v ?? '').toLowerCase().includes(q)))
  }, [data, query, searchable])

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize))
  const current = Math.min(page, totalPages)
  const paginated = useMemo(() => filtered.slice((current - 1) * pageSize, current * pageSize), [filtered, current, pageSize])
  const startItem = filtered.length === 0 ? 0 : (current - 1) * pageSize + 1
  const endItem = Math.min(current * pageSize, filtered.length)

  return (
    <div className="w-full">
      {searchable && (
        <div className="mb-4">
          <input type="text" className="input" placeholder={searchPlaceholder} value={query} onChange={(e) => { setQuery(e.target.value); setPage(1) }} />
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="table">
          <thead>
            <tr>{columns.map((col) => <th key={col.key} className={col.className}>{col.header}</th>)}</tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr><td colSpan={columns.length} className="px-6 py-12 text-center text-gray-500">{emptyMessage}</td></tr>
            ) : (
              paginated.map((item, index) => {
                const rec = item as Record<string, unknown>
                const key = keyExtractor ? keyExtractor(item) : ((rec.id as string) ?? String(index))
                return (
                  <tr key={key}>
                    {columns.map((col) => (
                      <td key={col.key} className={col.className}>
                        {col.render ? col.render(item, (current - 1) * pageSize + index) : ((rec[col.key] as React.ReactNode) ?? '—')}
                      </td>
                    ))}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > pageSize && (
        <div className="mt-4 flex items-center justify-between">
          <p className="text-sm text-gray-500">Showing {startItem}–{endItem} of {filtered.length}</p>
          <div className="flex items-center gap-1">
            <button className={cn('btn btn-sm btn-outline', current === 1 && 'opacity-50 cursor-not-allowed')} onClick={() => setPage(current - 1)} disabled={current === 1}>Previous</button>
            <span className="px-3 text-sm text-gray-600">{current} / {totalPages}</span>
            <button className={cn('btn btn-sm btn-outline', current === totalPages && 'opacity-50 cursor-not-allowed')} onClick={() => setPage(current + 1)} disabled={current === totalPages}>Next</button>
          </div>
        </div>
      )}
    </div>
  )
}
