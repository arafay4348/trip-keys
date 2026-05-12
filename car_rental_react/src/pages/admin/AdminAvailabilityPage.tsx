import { useCallback, useEffect, useState } from 'react'
import { api } from '../../api/client'
import type { Car, Rental } from '../../types'
import { card, loadingHint, pageSubtitle, pageTitle } from '../../ui/styles'

type BookingRow = Pick<Rental, 'id' | 'user_id' | 'status' | 'rent_date' | 'return_date'> & {
  user?: { id: number; name: string }
}

type Row = {
  car: Car
  bookings: BookingRow[]
}

export function AdminAvailabilityPage() {
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const { data } = await api.get<Row[]>('/admin/availability')
      setRows(data)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  if (loading) return <p className={loadingHint}>Loading schedule…</p>

  return (
    <div>
      <h1 className={pageTitle}>Fleet availability</h1>
      <p className={pageSubtitle}>
        Active and past bookings per car. “Rented” blocks the calendar for new bookings until returned or cancelled.
      </p>
      <ul className="mt-8 space-y-4">
        {rows.map(({ car, bookings }) => (
          <li key={car.id} className={card}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="font-semibold text-neutral-900 dark:text-white">
                {car.car_name}
                {car.brand && <span className="font-normal text-neutral-500"> · {car.brand}</span>}
              </p>
              <div className="flex flex-wrap gap-2 text-xs">
                {car.in_maintenance && (
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-900 dark:bg-amber-950/60 dark:text-amber-200">
                    Maintenance
                  </span>
                )}
                <span className="text-neutral-500">PKR {car.price_per_day}/day</span>
              </div>
            </div>
            {bookings.length === 0 ? (
              <p className="mt-3 text-sm text-neutral-500">No booking history for this vehicle.</p>
            ) : (
              <ul className="mt-3 space-y-2 border-t border-neutral-100 pt-3 dark:border-neutral-800">
                {bookings.map((b) => (
                  <li key={b.id} className="flex flex-wrap justify-between gap-2 text-sm text-neutral-700 dark:text-neutral-300">
                    <span>
                      {b.rent_date} → {b.return_date}
                    </span>
                    <span className="text-neutral-500">
                      {b.user?.name ?? `User #${b.user_id}`} ·{' '}
                      <span className="font-medium capitalize">{b.status}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}
