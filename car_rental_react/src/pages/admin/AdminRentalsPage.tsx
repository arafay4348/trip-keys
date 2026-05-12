import { useCallback, useEffect, useState } from 'react'
import { api, fetchRentalsEnriched, rentalCarPhotoUrl } from '../../api/client'
import type { Rental } from '../../types'
import {
  btnDangerSm,
  btnGhostSm,
  btnPrimarySm,
  btnSuccessSm,
  card,
  filterPill,
  input,
  label,
  loadingHint,
  pageSubtitle,
  pageTitle,
} from '../../ui/styles'

type Filter = 'all' | 'rented' | 'returned' | 'cancelled'

export function AdminRentalsPage() {
  const [all, setAll] = useState<Rental[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [loading, setLoading] = useState(true)
  const [exportFrom, setExportFrom] = useState('')
  const [exportTo, setExportTo] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const data = await fetchRentalsEnriched()
      setAll(data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const rentals = filter === 'all' ? all : all.filter((r) => r.status === filter)

  async function markReturned(id: number) {
    await api.put(`/rentals/${id}/return`, {})
    void load()
  }

  async function cancelBooking(id: number) {
    await api.delete(`/rentals/${id}/cancel`)
    void load()
  }

  async function markCodPaid(id: number) {
    await api.put(`/rentals/${id}/mark-cod-paid`, {})
    void load()
  }

  async function downloadCsv() {
    try {
      const { data } = await api.get<Blob>('/admin/export/rentals', {
        params: {
          ...(exportFrom ? { from: exportFrom } : {}),
          ...(exportTo ? { to: exportTo } : {}),
        },
        responseType: 'blob',
      })
      const url = URL.createObjectURL(data)
      const a = document.createElement('a')
      a.href = url
      a.download = `rentals-${exportFrom || 'all'}-${exportTo || 'all'}.csv`
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      /* ignore */
    }
  }

  return (
    <div>
      <h1 className={pageTitle}>Rentals</h1>
      <p className={pageSubtitle}>Filter by status, export data, and mark cash-on-delivery as paid when you collect.</p>

      <div className={`${card} mt-6 space-y-4`}>
        <p className="text-sm font-semibold text-neutral-900 dark:text-white">Export rentals (CSV)</p>
        <div className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="ex-from" className={label}>
              From (optional)
            </label>
            <input id="ex-from" type="date" className={`mt-1 ${input}`} value={exportFrom} onChange={(e) => setExportFrom(e.target.value)} />
          </div>
          <div>
            <label htmlFor="ex-to" className={label}>
              To (optional)
            </label>
            <input id="ex-to" type="date" className={`mt-1 ${input}`} value={exportTo} onChange={(e) => setExportTo(e.target.value)} />
          </div>
          <button type="button" className={btnPrimarySm} onClick={() => void downloadCsv()}>
            Download CSV
          </button>
        </div>
        <p className="text-xs text-neutral-500">Filters apply to booking <strong>created</strong> date.</p>
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ['All', 'all'],
            ['Active', 'rented'],
            ['Returned', 'returned'],
            ['Cancelled', 'cancelled'],
          ] as const
        ).map(([label, value]) => (
          <button
            key={value}
            type="button"
            onClick={() => setFilter(value)}
            className={filterPill(filter === value)}
          >
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <p className={`mt-8 ${loadingHint}`}>Loading rentals…</p>
      ) : (
        <ul className="mt-8 space-y-3">
          {rentals.length === 0 && <p className={loadingHint}>No rentals match this filter.</p>}
          {rentals.map((r) => (
            <li key={r.id} className={`${card} flex flex-wrap items-center justify-between gap-4`}>
              <div className="flex min-w-0 flex-1 items-center gap-4">
                <img
                  src={rentalCarPhotoUrl(r)}
                  alt=""
                  className="h-16 w-24 shrink-0 rounded-xl object-cover ring-1 ring-neutral-900/5 dark:ring-white/10"
                />
                <div className="min-w-0">
                  <p className="font-semibold text-neutral-900 dark:text-white">
                    {r.user?.name ?? `User #${r.user_id}`} → {r.car?.car_name ?? `Car #${r.car_id}`}
                  </p>
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">
                    {r.rent_date} → {r.return_date}
                  </p>
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                    {r.status}
                  </p>
                  <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                    {r.payment_method === 'card' ? 'Card' : r.payment_method === 'cash_on_delivery' ? 'COD' : r.payment_method ?? '—'}
                    {' · '}
                    <span className={r.payment_status === 'paid' ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-800 dark:text-amber-300'}>
                      {r.payment_status === 'paid' ? 'Paid' : r.payment_status ?? '—'}
                    </span>
                    {r.total_amount != null && (
                      <span className="text-neutral-500"> · PKR {Number(r.total_amount).toLocaleString()}</span>
                    )}
                    {Number(r.discount_amount ?? 0) > 0 && (
                      <span className="text-emerald-700 dark:text-emerald-400">
                        {' '}
                        (−PKR {Number(r.discount_amount).toLocaleString()} {r.coupon_code ? r.coupon_code : ''})
                      </span>
                    )}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {r.status === 'rented' && (
                  <>
                    <button type="button" onClick={() => void markReturned(r.id)} className={btnSuccessSm}>
                      Return
                    </button>
                    <button type="button" onClick={() => void cancelBooking(r.id)} className={btnDangerSm}>
                      Cancel
                    </button>
                  </>
                )}
                {r.payment_method === 'cash_on_delivery' && r.payment_status !== 'paid' && (
                  <button type="button" onClick={() => void markCodPaid(r.id)} className={btnGhostSm}>
                    Mark COD paid
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
