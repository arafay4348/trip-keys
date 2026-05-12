import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api/client'
import type { AdminStats } from '../../types'
import { btnPrimarySm, card, input, label, loadingHint, pageSubtitle, pageTitle } from '../../ui/styles'

export function AdminStatsPage() {
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [revFrom, setRevFrom] = useState('')
  const [revTo, setRevTo] = useState('')
  const [revSummary, setRevSummary] = useState<{ estimated_revenue_pkr: number; returned_rentals_count: number; note?: string } | null>(null)

  useEffect(() => {
    void (async () => {
      const { data } = await api.get<AdminStats>('/admin/stats')
      setStats(data)
    })()
  }, [])

  const loadRevenue = useCallback(async () => {
    const { data } = await api.get<{ estimated_revenue_pkr: number; returned_rentals_count: number; note?: string }>(
      '/admin/export/revenue-summary',
      { params: { ...(revFrom ? { from: revFrom } : {}), ...(revTo ? { to: revTo } : {}) } },
    )
    setRevSummary(data)
  }, [revFrom, revTo])

  useEffect(() => {
    void loadRevenue()
  }, [loadRevenue])

  async function downloadAllRentals() {
    const { data } = await api.get<Blob>('/admin/export/rentals', { responseType: 'blob' })
    const url = URL.createObjectURL(data)
    const a = document.createElement('a')
    a.href = url
    a.download = 'rentals-all.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  if (!stats) return <p className={loadingHint}>Loading statistics…</p>

  const items = [
    { label: 'Users', value: stats.total_users, hint: 'Registered accounts' },
    { label: 'Cars', value: stats.total_cars, hint: 'Fleet size' },
    { label: 'Active rentals', value: stats.active_rentals, hint: 'Currently out' },
    { label: 'Revenue (PKR)', value: stats.revenue, hint: 'All-time total' },
  ]

  return (
    <div>
      <h1 className={pageTitle}>Statistics</h1>
      <p className={pageSubtitle}>Snapshot of your platform usage and revenue.</p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((c) => (
          <div key={c.label} className={`${card} overflow-hidden p-0`}>
            <div className="border-b border-neutral-100 bg-neutral-50/80 px-5 py-4 dark:border-neutral-800 dark:bg-neutral-800/50">
              <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
                {c.label}
              </p>
              <p className="mt-1 text-3xl font-semibold tabular-nums tracking-tight text-neutral-900 dark:text-white">
                {c.value}
              </p>
            </div>
            <p className="px-5 py-3 text-xs text-neutral-500 dark:text-neutral-400">{c.hint}</p>
          </div>
        ))}
      </div>

      <div className={`${card} mt-8 space-y-4`}>
        <p className="text-sm font-semibold text-neutral-900 dark:text-white">Exports & revenue (returned trips)</p>
        <button type="button" className={btnPrimarySm} onClick={() => void downloadAllRentals()}>
          Download all rentals (CSV)
        </button>
        <div className="border-t border-neutral-100 pt-4 dark:border-neutral-800">
          <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500">Filter by return date</p>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <div>
              <label htmlFor="rf" className={label}>
                From
              </label>
              <input id="rf" type="date" className={`mt-1 ${input}`} value={revFrom} onChange={(e) => setRevFrom(e.target.value)} />
            </div>
            <div>
              <label htmlFor="rt" className={label}>
                To
              </label>
              <input id="rt" type="date" className={`mt-1 ${input}`} value={revTo} onChange={(e) => setRevTo(e.target.value)} />
            </div>
          </div>
          {revSummary && (
            <div className="mt-4 rounded-xl bg-neutral-50 px-4 py-3 text-sm dark:bg-neutral-800/50">
              <p>
                <span className="text-neutral-500">Estimated revenue (PKR):</span>{' '}
                <span className="font-semibold text-neutral-900 dark:text-white">
                  {revSummary.estimated_revenue_pkr.toLocaleString()}
                </span>
              </p>
              <p className="mt-1 text-neutral-600 dark:text-neutral-400">
                Returned rentals in range: {revSummary.returned_rentals_count}
              </p>
              {revSummary.note && <p className="mt-2 text-xs text-neutral-500">{revSummary.note}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
