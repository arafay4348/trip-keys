import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, rentalCarPhotoUrl } from '../../api/client'
import type { Rental } from '../../types'
import { card, linkAccent, loadingHint, pageSubtitle, pageTitle } from '../../ui/styles'

export function AdminUserHistoryPage() {
  const { id } = useParams()
  const [history, setHistory] = useState<Rental[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!id) return
    void (async () => {
      const { data } = await api.get<Rental[]>(`/users/${id}/history`)
      setHistory(data)
      setLoading(false)
    })()
  }, [id])

  if (loading) return <p className={loadingHint}>Loading history…</p>

  return (
    <div>
      <Link to="/admin/users" className={`text-sm ${linkAccent}`}>
        ← Back to users
      </Link>
      <h1 className={`mt-6 ${pageTitle}`}>Rental history</h1>
      <p className={pageSubtitle}>Bookings associated with this account.</p>
      <ul className="mt-8 space-y-3">
        {history.length === 0 && <p className={loadingHint}>No rentals for this user.</p>}
        {history.map((r) => (
          <li key={r.id} className={`${card} flex gap-4`}>
            <img
              src={rentalCarPhotoUrl(r)}
              alt=""
              className="h-16 w-24 shrink-0 rounded-xl object-cover ring-1 ring-neutral-900/5 dark:ring-white/10"
            />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-neutral-900 dark:text-white">
                {r.car?.car_name ?? `Car #${r.car_id}`}
              </p>
              <p className="text-sm text-neutral-600 dark:text-neutral-400">
                {r.rent_date} → {r.return_date}
              </p>
              <p
                className={`mt-1 text-xs font-semibold uppercase tracking-wide ${
                  r.status === 'returned'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : r.status === 'cancelled'
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {r.status}
              </p>
              <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                Payment:{' '}
                <span className="font-semibold text-neutral-800 dark:text-neutral-200">
                  {r.payment_method === 'card' ? 'Card' : r.payment_method === 'cash_on_delivery' ? 'Cash on delivery' : r.payment_method ?? '—'}
                </span>
                {' · '}
                <span
                  className={
                    r.payment_status === 'paid'
                      ? 'font-semibold text-emerald-700 dark:text-emerald-400'
                      : 'font-semibold text-amber-800 dark:text-amber-300'
                  }
                >
                  {r.payment_status === 'paid' ? 'Paid' : 'Not paid'}
                </span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
