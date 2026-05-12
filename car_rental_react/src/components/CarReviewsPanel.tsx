import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { Review } from '../types'
import { StarRow } from './StarRating'
import { loadingHint } from '../ui/styles'

type Payload = {
  reviews: Review[]
  average_rating: number | null
  reviews_count: number
}

export function CarReviewsPanel({ carId }: { carId: number }) {
  const [data, setData] = useState<Payload | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    setData(null)
    setErr('')
    void (async () => {
      try {
        const { data: d } = await api.get<Payload>(`/cars/${carId}/reviews`)
        setData(d)
      } catch {
        setErr('Could not load reviews.')
      }
    })()
  }, [carId])

  if (err) return <p className="text-sm text-red-600 dark:text-red-400">{err}</p>
  if (!data) return <p className={`text-sm ${loadingHint}`}>Loading reviews…</p>

  const { reviews, average_rating, reviews_count } = data

  return (
    <div className="rounded-xl border border-neutral-200 bg-neutral-50/80 p-4 dark:border-neutral-700 dark:bg-neutral-800/40">
      <div className="flex flex-wrap items-center gap-2 border-b border-neutral-200 pb-3 dark:border-neutral-700">
        <p className="text-xs font-semibold uppercase tracking-wider text-neutral-500 dark:text-neutral-400">
          Reviews
        </p>
        {reviews_count > 0 && average_rating != null && (
          <div className="ml-auto flex items-center gap-2">
            <StarRow rating={Math.round(average_rating)} size="sm" />
            <span className="text-sm font-semibold text-neutral-900 dark:text-white">
              {average_rating.toFixed(1)}
            </span>
            <span className="text-xs text-neutral-500 dark:text-neutral-400">({reviews_count})</span>
          </div>
        )}
      </div>
      {reviews_count === 0 ? (
        <p className="pt-3 text-sm text-neutral-600 dark:text-neutral-400">No reviews yet for this car.</p>
      ) : (
        <ul className="mt-3 max-h-44 space-y-3 overflow-y-auto pr-1">
          {reviews.map((rev) => (
            <li key={rev.id} className="rounded-lg bg-white/80 px-3 py-2 text-sm dark:bg-neutral-900/60">
              <div className="flex flex-wrap items-center gap-2">
                <StarRow rating={rev.rating} size="sm" />
                <span className="font-medium text-neutral-900 dark:text-white">{rev.user?.name ?? 'Customer'}</span>
                <span className="text-xs text-neutral-400">
                  {new Date(rev.created_at).toLocaleDateString()}
                </span>
              </div>
              {rev.comment && <p className="mt-1 text-neutral-600 dark:text-neutral-300">{rev.comment}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
