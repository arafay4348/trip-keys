import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, fetchRentalsEnriched, rentalCarPhotoUrl } from '../../api/client'
import { useAuth } from '../../context/AuthContext'
import { ReviewRentalModal } from '../../components/ReviewRentalModal'
import type { Rental } from '../../types'
import { btnDangerSm, btnGhostSm, btnSuccessSm, card, loadingHint, pageSubtitle, pageTitle } from '../../ui/styles'

export function UserMyRentalsPage() {
  const { user } = useAuth()
  const [rentals, setRentals] = useState<Rental[]>([])
  const [loading, setLoading] = useState(true)
  const [reviewedIds, setReviewedIds] = useState<Set<number>>(new Set())
  const [reviewRental, setReviewRental] = useState<Rental | null>(null)

  const load = useCallback(async () => {
    if (!user) return
    setLoading(true)
    const all = await fetchRentalsEnriched()
    setRentals(all.filter((r) => r.user_id === user.id))
    setLoading(false)
  }, [user])

  useEffect(() => {
    void load()
  }, [load])

  useEffect(() => {
    if (!user) return
    void (async () => {
      try {
        const { data } = await api.get<{ rental_ids: number[] }>(`/users/${user.id}/reviewed-rental-ids`)
        setReviewedIds(new Set(data.rental_ids ?? []))
      } catch {
        setReviewedIds(new Set())
      }
    })()
  }, [user])

  async function markReturned(id: number) {
    await api.put(`/rentals/${id}/return`, {})
    try {
      const { data } = await api.get<Rental>(`/rentals/${id}`)
      setReviewRental(data)
    } catch {
      /* list still refreshes */
    }
    void load()
  }

  async function cancelBooking(id: number) {
    await api.delete(`/rentals/${id}/cancel`)
    void load()
  }

  if (!user) return null
  if (loading) return <p className={loadingHint}>Loading your rentals…</p>

  return (
    <div>
      <h1 className={pageTitle}>My rentals</h1>
      <p className={pageSubtitle}>Track active trips and completed bookings. Rate cars after you return them.</p>
      <ul className="mt-8 space-y-3">
        {rentals.length === 0 && <p className={loadingHint}>No rentals yet — browse cars to get started.</p>}
        {rentals.map((r) => (
          <li
            key={r.id}
            className={`group ${card} flex flex-wrap items-center justify-between gap-4 transition-all duration-300 ease-out motion-safe:hover:-translate-y-0.5 motion-safe:hover:shadow-lg motion-safe:hover:shadow-neutral-900/10 dark:motion-safe:hover:shadow-xl dark:motion-safe:hover:shadow-black/35`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <img
                src={rentalCarPhotoUrl(r)}
                alt=""
                className="h-16 w-24 shrink-0 rounded-xl object-cover ring-1 ring-neutral-900/5 transition-transform duration-300 ease-out will-change-transform group-hover:scale-105 dark:ring-white/10"
              />
              <div className="min-w-0">
                <p className="font-semibold text-neutral-900 dark:text-white">
                  {r.car?.car_name ?? `Car #${r.car_id}`}
                </p>
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {r.rent_date} → {r.return_date}
                </p>
                <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  {r.status}
                </p>
                <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                  {r.payment_status === 'paid' ? (
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">Paid</span>
                  ) : (
                    <span className="font-semibold text-amber-800 dark:text-amber-300">To be paid</span>
                  )}
                  {' · '}
                  <Link
                    to={`/app/receipts/${r.id}`}
                    className="font-medium text-teal-700 underline decoration-teal-700/30 underline-offset-2 transition-all duration-200 hover:decoration-teal-600 hover:underline-offset-4 dark:text-teal-400 dark:decoration-teal-400/30"
                  >
                    Receipt
                  </Link>
                </p>
                {r.status === 'returned' && reviewedIds.has(r.id) && (
                  <p className="mt-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">Review submitted</p>
                )}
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
              {r.status === 'returned' && !reviewedIds.has(r.id) && (
                <button type="button" onClick={() => setReviewRental(r)} className={btnGhostSm}>
                  Write review
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <ReviewRentalModal
        open={reviewRental != null}
        rental={reviewRental}
        user={user}
        onClose={() => setReviewRental(null)}
        onSubmitted={() => {
          if (reviewRental) {
            setReviewedIds((prev) => new Set(prev).add(reviewRental.id))
          }
          void load()
        }}
      />
    </div>
  )
}
