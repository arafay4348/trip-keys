import { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, carPhotoUrl } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { BookingCalendar, selectionOverlapsBlocked, type BookedRange } from '../../components/BookingCalendar'
import { CarReviewsPanel } from '../../components/CarReviewsPanel'
import { StarRow } from '../../components/StarRating'
import type { Car } from '../../types'
import {
  btnGhostSm,
  btnPrimarySm,
  filterPill,
  input,
  label,
  loadingHint,
  pageSubtitle,
  pageTitle,
  userCarGridCard,
} from '../../ui/styles'
import { filterAndSortCars, type CarPriceSort } from '../../utils/carListFilter'

function defaultDates() {
  const start = new Date()
  const end = new Date(start)
  end.setDate(end.getDate() + 1)
  const fmt = (d: Date) => d.toISOString().slice(0, 10)
  return { rent: fmt(start), ret: fmt(end) }
}

export function UserCarsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [cars, setCars] = useState<Car[]>([])
  const [loading, setLoading] = useState(true)
  const [renting, setRenting] = useState<Car | null>(null)
  const [dates, setDates] = useState(defaultDates)
  const [blocked, setBlocked] = useState<BookedRange[]>([])
  const [rangeError, setRangeError] = useState('')
  const [search, setSearch] = useState('')
  const [priceSort, setPriceSort] = useState<CarPriceSort>('none')

  const visibleCars = useMemo(
    () => {
      const available = cars.filter((c) => !c.in_maintenance)
      return filterAndSortCars(available, { search, priceSort })
    },
    [cars, priceSort, search],
  )

  const load = useCallback(async () => {
    const { data } = await api.get<Car[]>('/cars')
    setCars(data)
    setLoading(false)
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!renting) {
      setBlocked([])
      return
    }
    void (async () => {
      try {
        const { data } = await api.get<{ ranges: BookedRange[] }>(`/cars/${renting.id}/booked-ranges`)
        setBlocked(data.ranges ?? [])
      } catch {
        setBlocked([])
      }
    })()
  }, [renting])

  useEffect(() => {
    if (!renting) return
    setRangeError('')
    if (dates.rent > dates.ret) {
      setRangeError('Return date must be on or after pick-up.')
      return
    }
    if (selectionOverlapsBlocked(dates.rent, dates.ret, blocked)) {
      setRangeError('Those dates overlap an existing booking. Choose another range.')
    }
  }, [blocked, dates.rent, dates.ret, renting])

  function openRentModal(c: Car) {
    setDates(defaultDates())
    setRangeError('')
    setRenting(c)
  }

  function goCheckout() {
    if (!user || !renting) return
    if (dates.rent > dates.ret) {
      setRangeError('Return date must be on or after pick-up.')
      return
    }
    if (selectionOverlapsBlocked(dates.rent, dates.ret, blocked)) {
      setRangeError('Those dates overlap an existing booking.')
      return
    }
    navigate('/app/checkout', {
      state: {
        car_id: renting.id,
        rent_date: dates.rent,
        return_date: dates.ret,
      },
    })
    setRenting(null)
  }

  if (loading) return <p className={loadingHint}>Loading cars…</p>

  return (
    <div>
      <h1 className={pageTitle}>Available cars</h1>
      <p className={pageSubtitle}>Browse the fleet and book dates that work for you.</p>

      <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div className="w-full max-w-md flex-1">
          <label htmlFor="user-car-search" className={label}>
            Search
          </label>
          <input
            id="user-car-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by car name or brand…"
            className={`mt-1.5 ${input}`}
            autoComplete="off"
          />
        </div>
        <div className="flex flex-col gap-2">
          <span className={label}>Sort by price</span>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={filterPill(priceSort === 'none')} onClick={() => setPriceSort('none')}>
              Default
            </button>
            <button type="button" className={filterPill(priceSort === 'asc')} onClick={() => setPriceSort('asc')}>
              Low → high
            </button>
            <button type="button" className={filterPill(priceSort === 'desc')} onClick={() => setPriceSort('desc')}>
              High → low
            </button>
          </div>
        </div>
      </div>

      <ul className="mt-8 grid gap-5 sm:grid-cols-2">
        {visibleCars.length === 0 && (
          <li className="col-span-full rounded-2xl border border-dashed border-neutral-200 bg-neutral-50/80 px-6 py-10 text-center text-sm text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900/40 dark:text-neutral-400">
            {cars.length === 0
              ? 'No cars in the fleet yet.'
              : 'No cars match your search. Try different keywords or clear the filters.'}
          </li>
        )}
        {visibleCars.map((c) => {
          const img = carPhotoUrl(c)
          return (
            <li
              key={c.id}
              className={userCarGridCard}
            >
              <div className="aspect-[16/9] overflow-hidden bg-neutral-100 dark:bg-neutral-800">
                <img
                  src={img}
                  alt={c.car_name}
                  className="h-full w-full object-cover transition-transform duration-500 ease-out will-change-transform group-hover:scale-[1.06]"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none'
                  }}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="font-semibold text-neutral-900 dark:text-white">{c.car_name}</p>
                  {c.brand && <p className="text-sm text-neutral-500 dark:text-neutral-400">{c.brand}</p>}
                  <p className="mt-1 text-sm font-semibold text-teal-700 dark:text-teal-400">
                    PKR {c.price_per_day} / day
                  </p>
                  {(c.reviews_count ?? 0) > 0 && c.average_rating != null && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-neutral-600 dark:text-neutral-400">
                      <StarRow rating={Math.round(Number(c.average_rating))} size="sm" />
                      <span className="font-medium text-neutral-800 dark:text-neutral-200">
                        {Number(c.average_rating).toFixed(1)}
                      </span>
                      <span>({c.reviews_count} review{(c.reviews_count ?? 0) === 1 ? '' : 's'})</span>
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openRentModal(c)}
                  className={`${btnPrimarySm} motion-safe:transition-transform motion-safe:duration-200 motion-safe:hover:scale-[1.03] motion-safe:active:scale-[0.98]`}
                >
                  Rent
                </button>
              </div>
            </li>
          )
        })}
      </ul>

      {renting && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-neutral-200/80 bg-white p-6 shadow-2xl dark:border-neutral-700 dark:bg-neutral-900">
            <div className="mb-4 overflow-hidden rounded-xl bg-neutral-100 ring-1 ring-neutral-900/5 dark:bg-neutral-800 dark:ring-white/10">
              <img src={carPhotoUrl(renting)} alt="" className="aspect-video w-full object-cover" />
            </div>
            <h2 className="text-lg font-semibold text-neutral-900 dark:text-white">Rent {renting.car_name}</h2>
            {renting.brand && <p className="text-sm text-neutral-500 dark:text-neutral-400">{renting.brand}</p>}
            <div className="mt-5">
              <BookingCalendar
                blocked={blocked}
                start={dates.rent}
                end={dates.ret}
                onChange={({ start, end }) => setDates({ rent: start, ret: end })}
              />
            </div>
            <div className="mt-5">
              <CarReviewsPanel carId={renting.id} />
            </div>
            {rangeError && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{rangeError}</p>}
            <div className="mt-6 flex justify-end gap-2 border-t border-neutral-100 pt-4 dark:border-neutral-800">
              <button type="button" onClick={() => setRenting(null)} className={btnGhostSm}>
                Cancel
              </button>
              <button
                type="button"
                disabled={!!rangeError}
                onClick={() => goCheckout()}
                className={btnPrimarySm}
              >
                Continue to checkout
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
